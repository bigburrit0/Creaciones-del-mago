"""Hace los dibujos a crayón de la tarjeta «De tu imaginación a la vida real».

Las formas están trazadas a mano sobre la foto de cada pieza (cuadro de 600 × 600), así el
dibujo cae justo encima. Son dibujos de ejemplo: la tarjeta lo dice.
Escribe en assets/idea/:
  papel.webp          la hoja vacía
  <id>-dibujo.webp    el dibujo terminado, sobre la hoja
  <id>-pieza.webp     la pieza real recortada, con fondo transparente
  <id>-datos.webp     para la animación: rojo = en qué momento se dibuja cada punto,
                      verde = cuánto sobresale al inflarse, azul = qué parte sale de la hoja
Uso: python3 -I fuente/tools/dibujo.py     Necesita lo mismo que fondo.py.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from fondo import ROOT, componer

OUT = ROOT / 'assets/idea'
N, K = 900, 1.5
PAPEL = np.array([252, 249, 240], np.float32)
TINTA = np.array([38, 32, 58], np.float32)
ROSA, AMARILLO, VERDE, NEGRO, LILA, BLANCO = (232, 52, 140), (250, 200, 30), (18, 138, 118), (40, 36, 58), (186, 158, 236), None
PIEL, MARRON, GRIS, AZUL, ROJO = (226, 176, 116), (146, 86, 44), (132, 134, 148), (52, 98, 200), (226, 48, 44)


def curva(p, cerrada=True):
    """Pasa una línea suave por los puntos (Catmull-Rom)."""
    p = np.array(p, float); n = len(p); out = []
    at = (lambda i: p[i % n]) if cerrada else (lambda i: p[min(max(i, 0), n - 1)])
    for i in range(n if cerrada else n - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for t in np.linspace(0, 1, 14, endpoint=False):
            out.append(.5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    return [tuple(q) for q in out] + ([] if cerrada else [tuple(p[-1])])


def ovalo(x, y, rx, ry, g=0):
    t = np.linspace(0, 2*np.pi, 40, endpoint=False); g = np.radians(g)
    return [(x + rx*np.cos(i)*np.cos(g) - ry*np.sin(i)*np.sin(g), y + rx*np.cos(i)*np.sin(g) + ry*np.sin(i)*np.cos(g)) for i in t]


def estrella(x, y, r, g=0):
    return [(x + (r if i % 2 == 0 else r*.48) * np.sin(np.radians(g + i*36)), y - (r if i % 2 == 0 else r*.48) * np.cos(np.radians(g + i*36))) for i in range(10)]


# (color, contorno) de atrás para adelante. ('linea', puntos) es un trazo suelto.
DIBUJOS = {
 'ovni': [
  (LILA, ovalo(152, 222, 26, 13, -24)), (LILA, ovalo(416, 200, 28, 13, 20)), (AMARILLO, estrella(208, 197, 15)),
  (ROSA, curva([(56, 330), (72, 280), (120, 234), (200, 202), (300, 192), (400, 200), (475, 232), (528, 280), (544, 330), (532, 392), (480, 446), (400, 480), (300, 490), (200, 478), (120, 445), (72, 395)])),
  (AMARILLO, ovalo(300, 268, 122, 66)),
  (VERDE, ovalo(264, 160, 16, 16)), (VERDE, ovalo(341, 157, 17, 17)),
  (VERDE, curva([(206, 250), (212, 200), (226, 168), (246, 170), (264, 184), (300, 166), (340, 182), (362, 162), (382, 172), (390, 210), (402, 252), (392, 300), (350, 326), (300, 330), (250, 324), (214, 300)])),
  (NEGRO, ovalo(265, 254, 32, 17, -8)), (NEGRO, ovalo(353, 250, 31, 18, 10)),
  ('linea', curva([(284, 274), (292, 284), (304, 276), (311, 270), (320, 278), (332, 284), (340, 272)], False)),
  *[(c, ovalo(x, y, a*r, b*r, g)) for x, y, a, b, g in [(95, 305, 27, 25, -40), (161, 390, 33, 31, 0), (321, 417, 34, 33, 0), (467, 365, 31, 32, 20), (500, 271, 25, 23, 40)] for c, r in [(LILA, 1), (BLANCO, .5)]],
  *[(AMARILLO, estrella(x, y, r, g)) for x, y, r, g in [(110, 258, 17, 5), (113, 350, 19, -8), (235, 412, 21, 8), (403, 397, 21, -6), (498, 318, 19, 10), (470, 229, 16, 0)]],
  *[(AMARILLO, ovalo(x, y, 7, 7)) for x, y in [(173, 313), (233, 342), (313, 348), (389, 328), (436, 291)]],
  ('linea', estrella(70, 130, 17, 10) + [estrella(70, 130, 17, 10)[0]]), ('linea', estrella(520, 95, 22, -12) + [estrella(520, 95, 22, -12)[0]]), ('linea', estrella(420, 60, 12, 5) + [estrella(420, 60, 12, 5)[0]]),
 ],
 'hamster': [
  (GRIS, curva([(110, 340), (122, 285), (150, 256), (190, 262), (300, 250), (400, 262), (440, 270), (476, 280), (490, 340), (484, 405), (450, 470), (390, 522), (300, 545), (215, 525), (150, 470), (116, 405)])),
  (NEGRO, ovalo(300, 352, 150, 74)), (AZUL, ovalo(302, 356, 137, 66)),
  (MARRON, ovalo(198, 154, 20, 28, 12)),
  (PIEL, curva([(206, 185), (212, 130), (245, 90), (300, 73), (360, 78), (408, 108), (428, 160), (416, 215), (398, 250), (404, 310), (384, 368), (330, 392), (262, 388), (212, 350), (186, 300), (190, 250), (214, 226)])),
  (MARRON, curva([(330, 110), (365, 86), (402, 98), (426, 140), (424, 185), (396, 210), (352, 200), (326, 165)])),
  (NEGRO, ovalo(260, 175, 20, 27)), (BLANCO, ovalo(255, 165, 6, 8)), (NEGRO, ovalo(241, 117, 7, 8)),
  (ROSA, ovalo(277, 231, 17, 19)),
  ('linea', curva([(370, 122), (384, 142), (394, 160), (408, 172)], False)),
  (PIEL, curva([(268, 310), (300, 292), (340, 284), (354, 304), (336, 330), (292, 336)])),
  (PIEL, curva([(256, 372), (300, 362), (338, 352), (346, 384), (322, 416), (292, 404)])),
  (GRIS, curva([(110, 345), (130, 335), (158, 392), (184, 384), (216, 424), (272, 448), (310, 418), (352, 432), (396, 412), (430, 388), (450, 340), (490, 345), (484, 405), (450, 470), (390, 522), (300, 545), (215, 525), (150, 470), (116, 405)])),
 ],
 'calavera': [
  ('linea', curva([(170, 340), (120, 342), (70, 358), (58, 380), (74, 402), (130, 420), (205, 424)], False)),
  ('linea', curva([(170, 352), (124, 355), (84, 368), (74, 382), (90, 396), (134, 408), (205, 412)], False)),
  (BLANCO, curva([(168, 205), (200, 172), (260, 160), (350, 152), (440, 158), (500, 172), (540, 200), (545, 260), (528, 330), (534, 370), (516, 412), (486, 430), (476, 490), (430, 522), (350, 532), (270, 522), (226, 490), (212, 430), (180, 400), (172, 345), (176, 300), (158, 260)])),
  (NEGRO, ovalo(352, 205, 148, 38)),
  (ROJO, curva([(214, 200), (222, 150), (250, 112), (300, 90), (348, 98), (400, 90), (446, 112), (474, 155), (480, 196), (440, 226), (350, 240), (262, 230)])),
  ('linea', curva([(349, 100), (344, 150), (352, 195), (350, 238)], False)),
  *[('linea', curva(p, False)) for p in [[(250, 130), (280, 126), (290, 146), (320, 140)], [(230, 170), (262, 160), (276, 184), (318, 176)], [(262, 208), (290, 200), (316, 214)], [(446, 130), (418, 126), (408, 146), (378, 140)], [(466, 172), (436, 162), (422, 186), (380, 176)], [(438, 208), (410, 202), (384, 214)]]],
  (NEGRO, ovalo(260, 342, 44, 45)), (NEGRO, ovalo(441, 342, 42, 45)),
  (NEGRO, curva([(352, 374), (370, 382), (362, 402), (350, 392), (338, 402), (332, 384)])),
  ('linea', curva([(236, 436), (262, 462), (350, 472), (440, 462), (464, 434)], False)),
  *[('linea', curva([(x, 456), (x + 2, 486)], False)) for x in (280, 312, 346, 380, 414)],
 ]}
# Bultos y huecos al inflarse: (cuánto, contornos). None es la silueta entera.
RELIEVE = {
 'ovni': [(.62, None), (.42, [DIBUJOS['ovni'][7][1]])],
 'hamster': [(.62, None), (.34, [DIBUJOS['hamster'][4][1]]), (.1, [ovalo(312, 150, 105, 80)]), (.06, [DIBUJOS['hamster'][11][1], DIBUJOS['hamster'][12][1]])],
 'calavera': [(.86, None), (.16, [DIBUJOS['calavera'][4][1]]), (-.13, [ovalo(260, 342, 44, 45), ovalo(441, 342, 42, 45)])],
}


def ruido(rng, escala):
    r = nd.gaussian_filter(rng.standard_normal((N, N)).astype(np.float32), escala)
    return r / r.std()


def inflar(m):
    """De una silueta plana a un globo: 0 en el borde, 1 en el centro."""
    d = nd.distance_transform_edt(m)
    d = np.minimum(d / (d.max() * .92), 1)
    return np.sqrt(1 - (1 - d) ** 2)


def plano(pts):
    im = Image.new('L', (N, N)); ImageDraw.Draw(im).polygon([(x * K, y * K) for x, y in pts], fill=255)
    return np.asarray(im) > 127


def papel(rng):
    Y, X = np.mgrid[:N, :N].astype(np.float32)
    out = PAPEL[None, None] + ruido(rng, 1.1)[..., None] * 1.6
    out = np.where((np.abs((Y - 26) % 45) < 1.1)[..., None], out * .5 + np.array([150, 184, 226]) * .5, out)
    return np.where((np.abs(X - 42) < 1.3)[..., None], np.array([238, 142, 150]), out)


def dibujar(ident):
    rng = np.random.default_rng(11)
    pieza = np.asarray(componer(ident)[1], np.float32)
    real = np.asarray(Image.fromarray(pieza[..., 3].astype('uint8')).resize((N, N))) > 127
    color = np.clip(pieza[..., :3] * 255 / np.maximum(pieza[..., 3:], 1), 0, 255)
    Image.fromarray(np.dstack([color, pieza[..., 3]]).astype('uint8'), 'RGBA').save(OUT / f'{ident}-pieza.webp', 'WEBP', quality=86, method=6)
    Y, X = np.mgrid[:N, :N].astype(np.float32)
    # pulso de chico: el trazo se corre unos píxeles
    dy, dx = ruido(rng, 30) * 3.2 + ruido(rng, 9) * 1.1, ruido(rng, 30) * 3.2 + ruido(rng, 9) * 1.1
    mover = lambda c: nd.map_coordinates(c, [Y + dy, X + dx], order=1, mode='nearest')
    grano = ruido(rng, .8)
    out = papel(np.random.default_rng(5)).astype(np.float32)
    formas = DIBUJOS[ident]
    largo = [np.hypot(*np.diff(np.array(f[1]), axis=0).T).sum() for f in formas]
    area = [plano(f[1]).sum() ** .55 if f[0] and not isinstance(f[0], str) else 0 for f in formas]
    acumular = lambda v, a, b: a + (b - a) * np.concatenate([[0], np.cumsum(v)]) / np.sum(v)
    lin, col = acumular(np.sqrt(largo), 0, .45), acumular(area, .45, 1)
    en = lambda tabla, i, q: tabla[i] + q * (tabla[i + 1] - tabla[i])
    tiempo, sale = np.ones((N, N), np.float32), np.zeros((N, N), bool)
    # primero todas las líneas y después el color, cada una empezando por donde quedó la anterior
    giro = lambda x, y: (np.arctan2(Y - y, X - x) / (2 * np.pi) + .75) % 1
    limpio = out.copy()
    raya = np.zeros((N, N), np.float32)
    for i, (color, pts) in enumerate(DIBUJOS[ident]):
        pts = [(x * K, y * K) for x, y in pts]
        im = Image.new('L', (N, N)); d = ImageDraw.Draw(im)
        if isinstance(color, str):
            d.line(pts, fill=255, width=6, joint='curve')
            m = mover(np.asarray(im, np.float32) / 255)
            raya = np.maximum(raya, m)
            zona = nd.binary_dilation(m > .1, iterations=3)
            c = np.array(pts); lejos = np.argmin(((c[:, None, 0] - X[zona]) ** 2 + (c[:, None, 1] - Y[zona]) ** 2), 0) / len(c)
            tiempo[zona] = en(lin, i, lejos)
            if (zona & nd.binary_dilation(real, iterations=14)).any(): sale |= m > .4
            continue
        d.polygon(pts, fill=255)
        m = mover(np.asarray(im, np.float32) / 255) > .5
        out[m] = limpio[m]; raya[m] = 0; sale |= nd.binary_dilation(m, iterations=2)
        cx, cy = np.mean(pts, 0)
        if color:
            ang = rng.uniform(.45, 1.05) * rng.choice([-1, 1])
            u = X * np.cos(ang) + Y * np.sin(ang) + ruido(rng, 28) * 5
            v = -X * np.sin(ang) + Y * np.cos(ang)
            trazo = np.abs(((u + 4 * np.sin(v / 37 + i)) % 15) / 15 - .5) * 2
            fuerza = np.clip(1.16 - trazo * .7 + grano * .2 + ruido(rng, 14) * .1, 0, 1)
            # el color se pasa un poco de la línea
            dens = (nd.gaussian_filter(nd.binary_dilation(m, iterations=2).astype(np.float32), 1.6) * fuerza * .93)[..., None]
            out = out * (1 - dens) + np.array(color, np.float32) * dens
            zona = nd.binary_dilation(m, iterations=4); vueltas = u[zona]; vueltas = (vueltas - vueltas.min()) / max(1, np.ptp(vueltas))
            tiempo[zona] = en(col, i, vueltas)
        b = nd.binary_dilation(m, iterations=2) & ~nd.binary_erosion(m, iterations=3)
        raya = np.maximum(raya, b.astype(np.float32))
        zona = nd.binary_dilation(b, iterations=2); tiempo[zona] = en(lin, i, giro(cx, cy)[zona])
    tinta = np.clip(nd.gaussian_filter(raya, 1.2) * (1.15 + grano * .24), 0, 1)[..., None]
    out = out * (1 - tinta) + TINTA * tinta
    Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(OUT / f'{ident}-dibujo.webp', 'WEBP', quality=74, method=6)

    alto = np.zeros((N, N), np.float32)
    todo = nd.binary_closing(real | sale, iterations=3)
    for cuanto, formas in RELIEVE[ident]:
        alto += cuanto * inflar(todo if formas is None else np.any([plano(f) for f in formas], 0))
    alto = nd.gaussian_filter(np.clip(alto, 0, 1), 5)
    datos = np.dstack([tiempo * 250, alto * 255, nd.gaussian_filter(sale.astype(np.float32), .8) * 255]).clip(0, 255).astype('uint8')
    Image.fromarray(datos).resize((512, 512), Image.BILINEAR).save(OUT / f'{ident}-datos.webp', 'WEBP', lossless=True, method=6)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    Image.fromarray(np.clip(papel(np.random.default_rng(5)), 0, 255).astype('uint8')).save(OUT / 'papel.webp', 'WEBP', quality=72, method=6)
    for ident in DIBUJOS:
        dibujar(ident)
        print(ident)
