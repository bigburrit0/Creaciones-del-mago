"""Pixel-art scene for the lamp workshop card on the home page.

Four shades (one per kind of relief the creator offers) drawn on a grid,
each as an "off" and an "on" version. Output is one inline SVG; the page CSS
cycles through them with stepped animations. Pure stdlib, deterministic.
"""
import math

W, H = 48, 54
CX = 24            # lamp axis (pixel column centre is CX + 0.5)
TOP, BOT = 8, 33   # shade rows [TOP, BOT)

INK = "#2A1638"
# off: lamp is unlit, pale PLA; on: warm light comes through the wall
PAL = {
    "off": {"hi": "#E9E2F7", "mid": "#C9C0E6", "lo": "#9D93CC", "rib": "#B3A9DA", "rim": "#F6F1FF", "in": "#6F66A6"},
    "on":  {"hi": "#FFF1C4", "mid": "#FFD98A", "lo": "#F2A93B", "rib": "#FFC15C", "rim": "#FFFBE8", "in": "#FFE9A6"},
}
STAND = {"base": "#3A2F66", "base_hi": "#4D4183", "stem": "#6A5DB0"}


def _half(shape, t):
    """half width in pixels at t in [0, 1] from the top of the shade"""
    if shape == "gota":      # narrow neck, round belly
        return 5.5 + 8.2 * math.sin(min(1.0, t * 1.15) * math.pi * 0.92) ** 0.8 * (1 - 0.18 * t)
    if shape == "cono":
        return 6.5 + 8.0 * t
    if shape == "cilindro":
        return 8.5
    if shape == "globo":
        return 5.0 + 9.5 * math.sin(t * math.pi) ** 0.7 + 1.5 * t
    raise ValueError(shape)


def _relief(kind, x, y, hw):
    """True where the relief makes a darker line"""
    dx = x - CX
    if kind == "acanalado":
        return dx % 3 == 0
    if kind == "espiral":
        return (dx + y // 2) % 4 == 0
    if kind == "rombos":
        return (dx + y) % 6 == 0 or (dx - y) % 6 == 0
    if kind == "panal":
        row = y // 3
        off = 3 if row % 2 else 0
        return (dx + off) % 6 == 0 and y % 3 != 1 or (y % 3 == 1 and (dx + off) % 6 in (1, 5))
    return False


SHADES = [
    ("gota", "espiral", "Gota en espiral"),
    ("cono", "acanalado", "Cono acanalado"),
    ("globo", "rombos", "Globo de rombos"),
    ("cilindro", "panal", "Cilindro en panal"),
]


def _lamp(shape, relief, lit):
    pal = PAL["on" if lit else "off"]
    px = {}

    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H:
            px[(x, y)] = c

    # stand: stem + stepped temple base (same base as the "templo" preset)
    for y in range(BOT, 40):
        for x in (CX - 1, CX):
            put(x, y, STAND["stem"])
    for i, (hw, y) in enumerate([(5, 40), (8, 41), (11, 42), (11, 43)]):
        for x in range(CX - hw, CX + hw):
            put(x, y, STAND["base_hi"] if y == 40 or (i == 1) else STAND["base"])
    # shade body
    rows = BOT - TOP
    for y in range(TOP, BOT):
        t = (y - TOP) / (rows - 1)
        hw = _half(shape, t)
        x0, x1 = int(round(CX - hw)), int(round(CX + hw))
        for x in range(x0, x1):
            u = (x - x0) / max(1, (x1 - x0 - 1))          # 0 left .. 1 right
            c = pal["hi"] if u < 0.28 else pal["mid"] if u < 0.68 else pal["lo"]
            if _relief(relief, x, y, hw):
                c = pal["rib"] if u < 0.68 else pal["lo"]
                if lit is False:
                    c = pal["lo"] if u >= 0.28 else pal["rib"]
            put(x, y, c)
        if y == TOP:
            for x in range(x0, x1):
                put(x, y, pal["rim"])
    # outline (1 px of ink around the filled shape)
    filled = set(px)
    for (x, y) in list(filled):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in filled and 0 <= n[0] < W and 0 <= n[1] < H:
                px[n] = INK
    return px


def _glow():
    """stepped halo behind the lit shade: concentric pixel ellipses"""
    out = {}
    cx, cy = CX - 0.5, 21.0
    for (rx, ry, op) in [(23, 22, 0.07), (20, 19, 0.11), (17, 16, 0.16), (14, 13, 0.22)]:
        for y in range(H):
            for x in range(W):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and y < 40:
                    out.setdefault(op, []).append((x, y))
    return out


def _paths(px):
    by = {}
    for (x, y), c in px.items():
        by.setdefault(c, {}).setdefault(y, []).append(x)
    d = []
    for c in sorted(by):
        s = []
        for y, xs in sorted(by[c].items()):
            xs.sort()
            i = 0
            while i < len(xs):
                j = i
                while j + 1 < len(xs) and xs[j + 1] == xs[j] + 1:
                    j += 1
                s.append(f"M{xs[i]} {y}h{xs[j] - xs[i] + 1}v1h-{xs[j] - xs[i] + 1}z")
                i = j + 1
        d.append(f'<path fill="{c}" d="{"".join(s)}"/>')
    return "".join(d)


def _runs(cells):
    by = {}
    for x, y in cells:
        by.setdefault(y, []).append(x)
    s = []
    for y, xs in sorted(by.items()):
        xs.sort()
        i = 0
        while i < len(xs):
            j = i
            while j + 1 < len(xs) and xs[j + 1] == xs[j] + 1:
                j += 1
            s.append(f"M{xs[i]} {y}h{xs[j] - xs[i] + 1}v1h-{xs[j] - xs[i] + 1}z")
            i = j + 1
    return "".join(s)


def scene_svg():
    # night wall: a few stars, the shelf plank at the bottom
    stars = [(4, 5), (9, 12), (41, 7), (44, 17), (6, 26), (43, 29), (12, 3), (37, 3), (3, 18)]
    bg = [f'<path fill="#F3E9D2" opacity=".55" d="{"".join(f"M{x} {y}h1v1h-1z" for x, y in stars)}"/>']
    plank = (f'<path fill="#5E3B1B" d="M0 44h{W}v1H0z"/><path fill="#8A5A2B" d="M0 45h{W}v6H0z"/>'
             f'<path fill="#A06B33" d="M0 45h{W}v1H0z"/><path fill="#6F4620" d="M0 51h{W}v3H0z"/>'
             f'<path fill="#6F4620" d="M9 47h1v1H9zM31 49h1v1h-1zM21 47h5v1h-5z" opacity=".7"/>')
    lamps = []
    glow = _glow()
    for i, (shape, relief, _name) in enumerate(SHADES):
        off = _lamp(shape, relief, False)
        on = _lamp(shape, relief, True)
        halo = "".join(f'<path fill="#F2A93B" opacity="{op}" d="{_runs(cells)}"/>' for op, cells in sorted(glow.items()))
        lamps.append(f'<g class="lp" style="--i:{i}"><g class="lp__off">{_paths(off)}</g>'
                     f'<g class="lp__on">{halo}{_paths(on)}</g></g>')
    return (f'<svg class="lab__svg" viewBox="0 0 {W} {H}" shape-rendering="crispEdges" role="img" '
            f'aria-label="Cuatro lámparas con pantalla de relieve distinto que se van prendiendo, de a una, arriba de un estante">'
            f'<rect width="{W}" height="{H}" fill="#231D47"/>{"".join(bg)}{plank}{"".join(lamps)}</svg>')


def captions():
    return "".join(f'<span style="--i:{i}">{n}</span>' for i, (_s, _r, n) in enumerate(SHADES))


if __name__ == "__main__":
    print(len(scene_svg()))
