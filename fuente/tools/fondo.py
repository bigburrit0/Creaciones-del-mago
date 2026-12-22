"""Pone cada pieza sobre el mismo fondo claro. No redibuja la pieza: la recorta, la centra,
la escala y le agrega una sombra suave.

  fuente/fotos/originales/<id>.webp   la foto recortada, con su fondo de siempre
  fuente/fotos/mascaras/<id>.webp     qué parte es pieza (blanco) y qué parte es fondo (negro)

Escribe assets/p/<id>.webp, mini/<id>.webp y assets/p/<id>-px.png (32 px, fondo transparente).
Uso: python3 -I fuente/tools/fondo.py [ids...]     Necesita numpy, scipy, pillow y pymatting.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from pymatting import estimate_foreground_ml
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
ORIG, MASK = ROOT / 'fuente/fotos/originales', ROOT / 'fuente/fotos/mascaras'
OUT, MINI = ROOT / 'assets/p', ROOT / 'mini'
FONDO = np.array([240, 238, 243], np.float32) / 255   # --photo en tienda.css
SOMBRA = np.array([33, 21, 53], np.float32) / 255
# "min": tamaño mínimo de una parte suelta, contra la más grande. "sombra": False si la foto llena el cuadro.
OPCIONES = {'mc-ajedrez-3': {'min': .0005}, 'medieval-10': {'min': .01}, 'job-piezas': {'min': .002}, 'infinito': {'sombra': False}}


def limpiar(a, minimo):
    """Saca los restos sueltos y rellena lo translúcido que quedó adentro de la pieza."""
    a = np.clip((a - .12) / .76, 0, 1)
    lab, n = nd.label(a > .35)
    size = nd.sum(np.ones_like(a), lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    keep[1:] = size > max(size) * minimo
    a = a * nd.binary_dilation(keep[lab], iterations=3)
    return np.where(nd.binary_erosion(a > .3, iterations=3), 1, a)


def componer(ident):
    o = OPCIONES.get(ident, {})
    im = Image.open(ORIG / f'{ident}.webp').convert('RGB')
    W, H = im.size
    size = (720, 900) if ident.startswith('job-') else (600, 600)
    a = np.asarray(Image.open(MASK / f'{ident}.webp').convert('L').resize(im.size), np.float32) / 255
    a = limpiar(a, o.get('min', .02))
    # color de la pieza sin el reflejo del fondo viejo en los bordes
    fg = estimate_foreground_ml(np.asarray(im, np.float64) / 255, a.astype(np.float64)).astype(np.float32)
    ys, xs = np.where(a > .5)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    # si la foto original corta la pieza, el corte queda contra el borde
    izq, der = (a[:, :3] > .5).sum() > 12, (a[:, -3:] > .5).sum() > 12
    arr, aba = (a[:3] > .5).sum() > 12, (a[-3:] > .5).sum() > 12
    if izq: x0 = 0
    if der: x1 = W
    if arr: y0 = 0
    if aba: y1 = H
    OW, OH = size
    m = .09
    l, r = (0 if izq else m * OW), (0 if der else m * OW)
    t, b = (0 if arr else (m + .03) * OH), (0 if aba else m * OH)
    s = OW / (x1 - x0) if izq and der else min((OW - l - r) / (x1 - x0), (OH - t - b) / (y1 - y0), 1.45)
    if arr and aba: s = min(OH / (y1 - y0), OW / (x1 - x0))
    w, h = (x1 - x0) * s, (y1 - y0) * s
    X = 0 if izq else OW - w if der else (OW - w) / 2
    Y = 0 if arr and not aba else OH - h if aba else t + (OH - t - b - h) * .56
    pre = np.dstack([fg * a[..., None], a])
    M = (1 / s, 0, x0 - X / s, 0, 1 / s, y0 - Y / s)
    p = np.clip(np.dstack([np.asarray(Image.fromarray(pre[..., c].astype(np.float32)).transform(size, Image.AFFINE, M, Image.BICUBIC))
                           for c in range(4)]), 0, 1)
    A = p[..., 3:4]
    color = np.clip(p[..., :3] / np.maximum(A, 1e-3), 0, 1)
    k, pad = OW / 600, 80
    big = np.pad(p[..., 3], pad)
    capa = lambda blur, dy, f: nd.shift(nd.gaussian_filter(big, blur * k), (dy * k, 0), order=1)[pad:-pad, pad:-pad] * f
    sh = np.clip(capa(18, 16, .20) + capa(5, 6, .22), 0, .4)[..., None] * o.get('sombra', True)
    foto = Image.fromarray((np.clip(color * A + (FONDO * (1 - sh) + SOMBRA * sh) * (1 - A), 0, 1) * 255 + .5).astype('uint8'))
    if s > 1.05: foto = foto.filter(ImageFilter.UnsharpMask(1.2, 45, 2))
    pieza = Image.fromarray((np.dstack([p[..., :3], A]) * 255 + .5).astype('uint8'), 'RGBA')
    return foto, pieza


def hacer(ident):
    foto, pieza = componer(ident)
    foto.save(OUT / f'{ident}.webp', 'WEBP', quality=84, method=6)
    if (MINI / f'{ident}.webp').exists():
        foto.resize((320, 320), Image.LANCZOS).save(MINI / f'{ident}.webp', 'WEBP', quality=80, method=6)
    if (OUT / f'{ident}-px.png').exists():
        q = np.asarray(pieza.resize((32, 32), Image.BOX), np.float32)
        q = np.dstack([np.clip(q[..., :3] * 255 / np.maximum(q[..., 3:], 1), 0, 255), np.where(q[..., 3:] < 70, 0, 255)])
        Image.fromarray(q.astype('uint8'), 'RGBA').save(OUT / f'{ident}-px.png', optimize=True)


if __name__ == '__main__':
    ids = sys.argv[1:] or sorted(f.stem for f in MASK.glob('*.webp'))
    for i in ids:
        hacer(i)
    print('ok', len(ids))
