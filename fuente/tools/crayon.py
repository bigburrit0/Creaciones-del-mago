"""Convierte las fotos del catálogo en dibujos a crayón, para el efecto «sale de la hoja» de la ficha.

Parte del mismo recorte que fondo.py: el dibujo cae justo encima de la pieza. Escribe en assets/crayon/:
  <id>-dibujo.webp   el dibujo sobre la hoja
  <id>-pieza.webp    la pieza sola, con fondo transparente
  <id>-datos.webp    rojo = cuándo se dibuja, verde = cuánto sobresale, azul = qué parte sale de la hoja
'infinito' queda afuera: la foto llena el cuadro y no hay recorte.
Las que ya están trazadas a mano (dibujo.py) no se tocan: la ficha usa esas.
Uso: python3 -I fuente/tools/crayon.py [ids...]     Necesita lo mismo que fondo.py.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
from fondo import ROOT, MASK, componer
from dibujo import DIBUJOS, PAPEL, TINTA

OUT = ROOT / 'assets/crayon'
N = 640
# Tableros, estantes y maquetas: casi no se inflan, porque en la realidad son chatos.
PLANAS = ('tablero', 'medieval', 'minimal', 'vikingos', 'elfico', 'escultorico', 'espiral', 'mc-ajedrez', 'perros-gatos', 'domino', 'nacional', 'penarol', 'garaje', 'rack',
          'repisa', 'ascensor', 'cassette', 'infinito', 'diorama', 'abejas', 'panal', 'tres-en-uno')


def ruido(rng, s):
    r = nd.gaussian_filter(rng.standard_normal((N, N)).astype(np.float32), s)
    return r / r.std()


def a_lab(rgb):
    c = np.where(rgb > .04045, ((rgb + .055) / 1.055) ** 2.4, rgb / 12.92) @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]])
    f = np.cbrt(np.maximum(c / [.9505, 1, 1.089], 1e-6))
    return np.dstack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])]).astype(np.float32)


def a_rgb(lab):
    y = (lab[0] + 16) / 116
    c = np.array([y + lab[1] / 500, y, y - lab[2] / 200]) ** 3 * [.9505, 1, 1.089] @ np.array([[3.2406, -.9689, .0557], [-1.5372, 1.8758, -.204], [-.4986, .0415, 1.057]])
    c = np.clip(c, 0, 1)
    return np.where(c > .0031308, 1.055 * c ** (1 / 2.4) - .055, 12.92 * c) * 255


def suavizar(im, vueltas=5, r=3, s=9.):
    """Filtro bilateral: borra texturas y capas, deja los bordes."""
    for _ in range(vueltas):
        suma, peso = im.copy(), np.ones(im.shape[:2], np.float32)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if dx or dy:
                    o = np.roll(im, (dy, dx), (0, 1)); w = np.exp(-((im - o) ** 2).sum(2) / (2 * s * s))
                    suma += o * w[..., None]; peso += w
        im = suma / peso[..., None]
    return im


def dibujar(ident):
    rng = np.random.default_rng(11)
    pieza = componer(ident)[1]
    q = np.asarray(pieza, np.float32); al = q[..., 3:]
    Image.fromarray(np.dstack([np.clip(q[..., :3] * 255 / np.maximum(al, 1), 0, 255), al]).astype('uint8'), 'RGBA').save(OUT / f'{ident}-pieza.webp', 'WEBP', quality=84, method=6)
    q = np.asarray(pieza.resize((N, N), Image.LANCZOS), np.float32)
    a = q[..., 3] / 255; dentro = a > .5
    lab = a_lab(np.clip(q[..., :3] / np.maximum(q[..., 3:], 1), 0, 1))
    i = nd.distance_transform_edt(~nd.binary_erosion(dentro, iterations=2), return_distances=False, return_indices=True)
    lab = lab[i[0], i[1]]
    # piezas de un solo color y poco contraste: hay que mirar los pliegues de más cerca
    liso = np.percentile(np.abs(lab[dentro] - np.median(lab[dentro], 0)).sum(1), 80) < 26
    lab = suavizar(lab, s=3.2 if liso else 9.)
    # zonas de color: el tono pesa más que la luz, así las sombras no cortan la pieza en pedazos
    v = lab * [.5, 1.25, 1.25]; m = v[dentro]
    k, mejor = 7, None
    c, z = kmeans2(m[::5].astype(np.float64), k, seed=4, minit='++', iter=25)
    c = [x for j, x in enumerate(c) if (z == j).sum() > .004 * len(z)]
    # junta colores parecidos
    while len(c) > (1 if liso else 2):
        d = np.array([[np.linalg.norm(x - y) if a_ < b_ else 1e9 for b_, y in enumerate(c)] for a_, x in enumerate(c)])
        x, y = np.unravel_index(d.argmin(), d.shape)
        if d[x, y] > (26 if liso else 13): break
        c[x] = (c[x] + c[y]) / 2; del c[y]
    c = np.array(c)
    zona = ((v[..., None, :] - c) ** 2).sum(-1)
    votos = np.stack([nd.gaussian_filter(((zona.argmin(2) == j) & dentro).astype(np.float32), 2.6) for j in range(len(c))])
    zona = np.where(dentro, votos.argmax(0), -1)
    # las manchitas toman el color de al lado
    chico = np.zeros((N, N), bool)
    for j in range(len(c)):
        l, n = nd.label(zona == j)
        if n: chico |= np.concatenate([[False], nd.sum(l > 0, l, range(1, n + 1)) < 110])[l]
    if chico.any() and (~chico & dentro).any():
        ii = nd.distance_transform_edt(chico | ~dentro, return_distances=False, return_indices=True)
        zona = np.where(chico, zona[ii[0], ii[1]], zona)

    Y, X = np.mgrid[:N, :N].astype(np.float32)
    dy, dx = ruido(rng, 24) * 1.7 + ruido(rng, 7) * .7, ruido(rng, 24) * 1.7 + ruido(rng, 7) * .7
    mover = lambda c_, o=1: nd.map_coordinates(c_, [Y + dy, X + dx], order=o, mode='nearest')
    zona = mover(zona.astype(np.int16), 0); dentro = zona >= 0

    # líneas: silueta gruesa, cambios de color y pliegues marcados
    L = nd.gaussian_filter(lab[..., 0], 1.1)
    pliegue = nd.gaussian_filter(L, 3.2) - L * 1.0
    pliegue = mover(np.where(nd.binary_erosion(a > .5, iterations=5), pliegue, 0))
    limite = np.zeros((N, N), bool)
    for d in ((0, 1), (1, 0)):
        o = np.roll(zona, d, (0, 1)); limite |= (zona != o) & (zona >= 0) & (o >= 0)
    corte = np.clip(np.percentile(pliegue[dentro], 92), .55, 3.1) if liso else 3.1
    fino = (pliegue > corte) | limite
    l, n = nd.label(fino, np.ones((3, 3)))
    if n: fino = np.concatenate([[False], nd.sum(fino, l, range(1, n + 1)) > 42])[l]
    grueso = nd.binary_dilation(dentro, iterations=2) & ~nd.binary_erosion(dentro, iterations=2)
    grano = ruido(rng, .7)
    fuerte = nd.gaussian_filter(nd.binary_dilation(fino, iterations=1).astype(np.float32), .9) * .82
    tinta = np.clip(np.maximum(fuerte, nd.gaussian_filter(grueso.astype(np.float32), .9) * 1.05) * (1.12 + grano * .22), 0, 1)

    papel = np.asarray(Image.open(ROOT / 'assets/idea/papel.webp').convert('RGB').resize((N, N), Image.LANCZOS), np.float32)
    out, tiempo = papel.copy(), np.ones((N, N), np.float32)
    out[dentro] = PAPEL
    orden = sorted(range(len(c)), key=lambda j: -(zona == j).sum())
    peso = np.array([max(1, (zona == j).sum()) ** .5 for j in orden]); t = .4 + .6 * np.concatenate([[0], np.cumsum(peso) / peso.sum()])
    for i, j in enumerate(orden):
        m = zona == j
        if not m.any(): continue
        col = np.array([np.median(lab[..., b][m]) for b in range(3)]); croma = np.hypot(col[1], col[2])
        if croma > 9: col[1:] *= max(1.18, min(1.7, 42 / croma)); col[0] = np.clip(col[0] * .9 + 12, 34, 86)
        else: col[1:] *= .6
        col = a_rgb(col); ang = [.62, -.8, .95, -.5, .75, -1., .4][i % 7]
        u = X * np.cos(ang) + Y * np.sin(ang) + ruido(rng, 22) * 3.4; w = -X * np.sin(ang) + Y * np.cos(ang)
        trazo = np.abs(((u + 3 * np.sin(w / 27 + i)) % 10.5) / 10.5 - .5) * 2
        # el crayón aprieta más donde la pieza está en sombra
        sombra = np.clip((np.median(lab[..., 0][m]) - nd.gaussian_filter(lab[..., 0], 5)) / 40, -.22, .32)
        fuerza = np.clip(1.1 - trazo * .68 + grano * .2 + ruido(rng, 10) * .09 + sombra, 0, 1)
        if col.min() > 205: fuerza = np.clip(sombra * 2.2 - trazo * .12, 0, .5); col = np.array([150, 146, 168.])
        dens = (nd.gaussian_filter(nd.binary_dilation(m, iterations=1).astype(np.float32), 1.2) * fuerza * .94)[..., None]
        out = out * (1 - dens) + col.astype(np.float32) * dens
        g = nd.binary_dilation(m, iterations=2); s = u[g]; tiempo[g] = t[i] + (t[i + 1] - t[i]) * (s - s.min()) / max(1, np.ptp(s))
    out = out * (1 - tinta[..., None]) + TINTA * tinta[..., None]

    # la silueta se traza primero, después los detalles
    vuelta = lambda m: (np.arctan2(Y - Y[m].mean(), X - X[m].mean()) / (2 * np.pi) + .75) % 1
    fg = nd.binary_dilation(fino, iterations=4); gg = nd.binary_dilation(grueso, iterations=3)
    if fino.any(): tiempo[fg] = (.2 + .2 * vuelta(fino))[fg]
    tiempo[gg] = (.2 * vuelta(grueso))[gg]

    todo = dentro | (a > .5)
    d = nd.distance_transform_edt(np.pad(todo, 1))[1:-1, 1:-1]; tope = min(d.max() * .95, 105)
    alto = np.sqrt(1 - (1 - np.minimum(d / tope, 1)) ** 2) * np.clip(tope / 105, .25, 1) * .8
    if ident.startswith(PLANAS): alto *= .3
    alto = np.clip(nd.gaussian_filter(alto + np.clip(nd.gaussian_filter(lab[..., 0], 6) - nd.gaussian_filter(lab[..., 0], 26), -14, 14) / 180 * todo, 4), 0, 1)
    sale = nd.gaussian_filter(nd.binary_dilation(todo, iterations=2).astype(np.float32), .8)
    Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(OUT / f'{ident}-dibujo.webp', 'WEBP', quality=68, method=6)
    datos = np.dstack([tiempo * 250, alto * 255, sale * 255]).clip(0, 255).astype('uint8')
    Image.fromarray(datos).resize((320, 320), Image.BILINEAR).save(OUT / f'{ident}-datos.webp', 'WEBP', quality=88, method=6)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    ids = sys.argv[1:] or sorted(f.stem for f in MASK.glob('*.webp') if f.stem not in DIBUJOS and f.stem != 'infinito' and not f.stem.startswith('job-'))
    for i in ids: dibujar(i)
    print('ok', len(ids))
