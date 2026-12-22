"""Teatro de papel: separa la ilustración de cada guía en capas para la tarjeta animada.

    python3 -I fuente/tools/teatro.py MODELO.onnx [imagen.webp ...]

Lee assets/guias/ y escribe en assets/teatro/:
    <id>.webp        la ilustración, a 1040 px
    <id>-fondo.webp  lo mismo con lo de adelante rellenado, para lo que asoma detrás
    <id>-capas.webp  R profundidad, G luces cálidas, B estrellas y puntitos

La profundidad la calcula Depth Anything V2 Small (Apache 2.0), que no se guarda acá:
https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx
Necesita numpy, scipy, pillow y onnxruntime. La publicación diaria no lo usa: si una guía
no tiene sus capas, la tarjeta muestra la ilustración quieta.
"""
import glob, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, OUT = os.path.join(ROOT, "assets/guias"), os.path.join(ROOT, "assets/teatro")
W = 1040
# Un objeto grande visto de costado se partiría en varias capas: de acá para adelante va entero.
TOPE = {'perilla-hero': .5}

def names():
    found = []
    for f in sorted(glob.glob(os.path.join(ROOT, "fuente/guias/*.md"))):
        m = re.search(r"(?m)^imagen: *(\S+)", open(f, encoding="utf8").read())
        if m and os.path.exists(os.path.join(SRC, m[1])): found.append(m[1])
    return found

def depth(model, image):
    x = np.asarray(image.resize((518, 518), Image.BICUBIC), "f4") / 255
    x = ((x - [.485, .456, .406]) / [.229, .224, .225]).astype("f4").transpose(2, 0, 1)[None]
    return model.run(None, {model.get_inputs()[0].name: x})[0].squeeze()

def cuts(d, n=6):
    """Elige por dónde cortar las capas: por los saltos entre objetos y no por el medio de uno.
    Devuelve la profundidad acomodada para que los cortes queden en 1/n, 2/n..."""
    d = nd.median_filter(d, 7)
    jump = nd.maximum_filter(d, 7) - nd.minimum_filter(d, 7)
    smooth = jump < .05
    levels = np.linspace(.02, .98, 97)
    cost = np.array([(smooth & (abs(d - t) < .008)).mean() for t in levels])
    gain = np.array([(~smooth & (nd.minimum_filter(d, 7) < t) & (nd.maximum_filter(d, 7) > t)).mean() for t in levels[::4]])
    gain = np.interp(levels, levels[::4], gain)
    score = 1.6 * gain - 3 * cost
    area = np.array([(d > t).mean() for t in levels])
    score[(area < .012) | (area > .985)] = -9
    best = {}                                   # programación dinámica, con aire entre cortes
    for k in range(n - 1):
        for a in range(len(levels)):
            prev = [best[k - 1, b] for b in range(max(0, a - 6)) if (k - 1, b) in best] if k else [(0, ())]
            if prev:
                s, way = max(prev); best[k, a] = (s + score[a], way + (a,))
    way = max(v for (k, a), v in best.items() if k == n - 2)[1]
    d = np.interp(d, [0, *levels[list(way)], 1], np.arange(n + 1) / n)
    # Bordes netos: lo que quedó a mitad de camino se va con el objeto o con el fondo.
    for size in (13, 9, 5):
        hi, lo = nd.maximum_filter(d, size), nd.minimum_filter(d, size)
        d = np.where(hi - lo > .1, np.where(d - lo > (hi - lo) * .5, hi, lo), d)
        d = nd.median_filter(d, 5)
    return d

def fill(rgb, d):
    """Tapa lo que está más cerca que su entorno con los colores de alrededor."""
    far = nd.gaussian_filter(nd.minimum_filter(d, (61, 91)), 12)
    near = nd.binary_dilation(d - far > .10, iterations=4)
    weight, color = (~near).astype("f4"), rgb * (~near)[..., None]
    out, done = np.where(near[..., None], 0, rgb), ~near
    for s in (4, 9, 20, 45, 100, 240):
        w = nd.gaussian_filter(weight, s)
        ok = ~done & (w > .02)
        if ok.any():
            c = np.stack([nd.gaussian_filter(color[..., k], s) for k in range(3)], -1)
            out[ok] = (c / np.maximum(w, 1e-4)[..., None])[ok]; done |= ok
    return out

def make(model, name):
    key = os.path.splitext(name)[0]
    big = Image.open(os.path.join(SRC, name)).convert("RGB")
    im = big.resize((W, round(W * big.height / big.width)), Image.LANCZOS)
    d = depth(model, big)
    d = nd.zoom(d, (im.height / d.shape[0], W / d.shape[1]), order=1)
    d = cuts(np.minimum((d - d.min()) / (d.max() - d.min()), TOPE.get(key, 1)))
    rgb = np.asarray(im, "f4") / 255
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = rgb @ [.3, .59, .11]
    warm = np.clip((lum - .5) * 2.4, 0, 1) * np.clip((r - b) * 2.5, 0, 1)
    light = np.clip(nd.gaussian_filter(warm, 5) * 1.25, 0, 1)
    top = lum - nd.median_filter(lum, 15)
    dark = nd.gaussian_filter(lum, 14) < .3
    dots = (top > .28) & dark
    lab, n = nd.label(dots)
    if n:
        size = nd.sum(dots, lab, range(n + 1)); dots &= (size[lab] < 45) & (d < .45)
    dots = nd.gaussian_filter(dots.astype("f4"), 1) * 2
    data = np.stack([d, light, np.clip(dots, 0, 1)], -1)
    save = lambda a, end, **o: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1")).save(os.path.join(OUT, key + end), method=6, **o)
    im.save(os.path.join(OUT, key + ".webp"), quality=84, method=6)
    save(fill(rgb, d), "-fondo.webp", quality=62)
    half = data[::2, ::2].copy(); half[..., 0] = np.round(half[..., 0] * 48) / 48   # menos niveles, menos peso
    save(half, "-capas.webp", lossless=True)

if __name__ == "__main__":
    import onnxruntime
    opt = onnxruntime.SessionOptions(); opt.intra_op_num_threads = 2
    model = onnxruntime.InferenceSession(sys.argv[1], opt)
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[2:] or names(): make(model, name); print(name, flush=True)
