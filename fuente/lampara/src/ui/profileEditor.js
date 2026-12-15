// Editor de silueta: el corte de la pantalla a escala real (mismo mm en alto y en ancho), con
// siete puntos que se arrastran y, adentro, el hardware y su zona de calor. Si la pared toca
// una zona, la zona se pinta de rojo mientras arrastrás.
import { makeShape } from '../geometry/shapeMath.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};

export class ProfileEditor {
  /**
   * onDrag(profileMm[7], commit) recibe los radios en mm de los siete puntos.
   */
  constructor(host, { onDrag }) {
    this.onDrag = onDrag;
    this.W = 300; this.Hpx = 300;
    const svg = el('svg', { viewBox: `0 0 ${this.W} ${this.Hpx}`, class: 'prof', role: 'group', 'aria-label': 'Silueta de la pantalla. Arrastrá los puntos o usá las flechas.' });
    host.appendChild(svg);
    this.svg = svg;
    const defs = el('defs', {}, svg);
    const pat = el('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: 'currentColor', 'stroke-width': 2 }, pat);
    this.gGrid = el('g', { class: 'prof__grid' }, svg);
    this.gZones = el('g', { class: 'prof__zones' }, svg);
    this.fill = el('path', { class: 'prof__fill' }, svg);
    this.wall = el('path', { class: 'prof__wall' }, svg);
    this.axis = el('line', { class: 'prof__axis' }, svg);
    this.gHandles = el('g', { class: 'prof__handles' }, svg);
    this.label = el('text', { class: 'prof__scale', x: 8, y: this.Hpx - 8 }, svg);
    this.handles = [];
    for (let i = 0; i < 7; i++) {
      const g = el('g', { class: 'prof__h', tabindex: 0, role: 'slider', 'aria-label': `Punto ${i + 1} de la silueta, de abajo hacia arriba`, 'aria-valuemin': 0, 'aria-valuemax': 125 }, this.gHandles);
      el('circle', { r: 14, class: 'prof__hit' }, g);
      el('rect', { x: -5, y: -5, width: 10, height: 10, class: 'prof__dot' }, g);
      this.handles.push(g);
      g.addEventListener('pointerdown', (e) => this.start(e, i));
      g.addEventListener('keydown', (e) => this.key(e, i));
    }
    this.move = this.move.bind(this);
    this.end = this.end.bind(this);
  }

  update(p, layout, zoneStatus) {
    if (this.dragging) return;
    this.p = p;
    const shape = makeShape(p);
    const H = p.height, R = p.diameter / 2;
    const maxR = 125; // con el asiento, 250 mm de cama
    const pad = 18;
    // escala isotrópica: el centro a la izquierda, el radio hacia la derecha
    const s = Math.min((this.W - pad * 2 - 20) / Math.max(R, 60), (this.Hpx - pad * 2) / (H + (p.mount === 'base' ? 12 : 4)));
    this.s = s;
    this.cx = pad + 14;
    this.by = this.Hpx - pad;
    const X = (r) => this.cx + r * s;
    const Y = (y) => this.by - y * s;
    this.X = X; this.Y = Y;
    const peak = Math.max(...p.profile);
    this.mm = p.profile.map((v) => (v / peak) * R);
    this.maxMm = Math.min(maxR, (this.W - this.cx - 8) / s);

    // grilla cada 10 mm, más marcada cada 50
    this.gGrid.replaceChildren();
    for (let mm = 0; mm <= Math.max(R, H) + 10; mm += 10) {
      const major = mm % 50 === 0;
      if (X(mm) < this.W) el('line', { x1: X(mm), y1: 0, x2: X(mm), y2: this.Hpx, class: major ? 'major' : '' }, this.gGrid);
      if (Y(mm) > 0) el('line', { x1: 0, y1: Y(mm), x2: this.W, y2: Y(mm), class: major ? 'major' : '' }, this.gGrid);
    }
    this.label.textContent = 'Cuadros de 10 mm';
    this.axis.setAttribute('x1', X(0)); this.axis.setAttribute('x2', X(0));
    this.axis.setAttribute('y1', 4); this.axis.setAttribute('y2', this.Hpx - 4);

    // silueta real (con el cuello de encastre) y el espesor de pared
    const n = 90;
    let outer = '', inner = '';
    const t = p.wall === 'vaso' ? 0.8 : parseFloat(p.wall);
    for (let i = 0; i <= n; i++) {
      const tt = i / n;
      const r = shape.prof(tt);
      outer += `${i ? 'L' : 'M'}${X(r).toFixed(1)},${Y(tt * H).toFixed(1)}`;
      inner = `L${X(Math.max(0, r - t)).toFixed(1)},${Y(tt * H).toFixed(1)}` + inner;
    }
    this.wall.setAttribute('d', outer + inner + 'Z');
    this.fill.setAttribute('d', `${outer}L${X(0)},${Y(H)}L${X(0)},${Y(0)}Z`);

    // hardware y zonas de exclusión
    this.gZones.replaceChildren();
    for (const z of layout.zones) {
      const pts = [...z.pts].sort((a, b) => a[1] - b[1]);
      const bad = zoneStatus && zoneStatus[z.label] === 'bad';
      const cls = `zone zone--${z.kind}${bad ? ' is-bad' : ''}`;
      const body = `M${X(0)},${Y(pts[0][1])}` + pts.map(([r, y]) => `L${X(r).toFixed(1)},${Y(y).toFixed(1)}`).join('') + `L${X(0)},${Y(pts[pts.length - 1][1])}Z`;
      el('path', { d: body, class: `${cls} zone__body` }, this.gZones);
      const m = z.margin;
      const halo = `M${X(0)},${Y(pts[0][1] - m)}` + pts.map(([r, y]) => `L${X(r + m).toFixed(1)},${Y(y).toFixed(1)}`).join('') + `L${X(0)},${Y(pts[pts.length - 1][1] + m)}`;
      el('path', { d: halo, class: `${cls} zone__halo` }, this.gZones);
    }

    this.handles.forEach((g, i) => {
      g.setAttribute('transform', `translate(${X(this.mm[i]).toFixed(1)},${Y((i / 6) * H).toFixed(1)})`);
      g.setAttribute('aria-valuenow', Math.round(this.mm[i]));
      g.setAttribute('aria-valuetext', `${Math.round(this.mm[i] * 2)} mm de diámetro a ${Math.round((i / 6) * H)} mm de altura`);
    });
  }

  toMm(e) {
    const r = this.svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * this.W;
    return (x - this.cx) / this.s;
  }

  start(e, i) {
    e.preventDefault();
    this.dragging = { i, id: e.pointerId };
    this.handles[i].classList.add('is-drag');
    this.handles[i].setPointerCapture(e.pointerId);
    this.handles[i].addEventListener('pointermove', this.move);
    this.handles[i].addEventListener('pointerup', this.end);
    this.handles[i].addEventListener('pointercancel', this.end);
  }

  move(e) {
    if (!this.dragging) return;
    const i = this.dragging.i;
    const mm = Math.min(this.maxMm, Math.max(8, this.toMm(e)));
    this.mm[i] = mm;
    this.handles[i].setAttribute('transform', `translate(${this.X(mm).toFixed(1)},${this.Y((i / 6) * this.p.height).toFixed(1)})`);
    this.onDrag([...this.mm], false);
  }

  end() {
    if (!this.dragging) return;
    const { i, id } = this.dragging;
    const h = this.handles[i];
    h.classList.remove('is-drag');
    try { h.releasePointerCapture(id); } catch { /* ya liberado */ }
    h.removeEventListener('pointermove', this.move);
    h.removeEventListener('pointerup', this.end);
    h.removeEventListener('pointercancel', this.end);
    this.dragging = null;
    this.onDrag([...this.mm], true);
  }

  key(e, i) {
    const step = e.shiftKey ? 10 : 2;
    let d = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = step;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -step;
    if (!d) return;
    e.preventDefault();
    this.mm[i] = Math.min(this.maxMm, Math.max(8, this.mm[i] + d));
    this.onDrag([...this.mm], true);
  }
}

/** Mini ícono SVG de una silueta, para los botones de forma. */
export function silhouetteIcon(pts, smooth) {
  const W = 40, H = 44;
  const peak = Math.max(...pts);
  const f = (t) => {
    const u = t * 6, i = Math.min(5, Math.floor(u)), s = u - i;
    const a = pts[i], b = pts[i + 1];
    return smooth ? a + (b - a) * (s * s * (3 - 2 * s)) : a + (b - a) * s;
  };
  let right = '', left = '';
  for (let k = 0; k <= 24; k++) {
    const t = k / 24, r = (f(t) / peak) * (W / 2 - 3), y = H - 3 - t * (H - 6);
    right += `${k ? 'L' : 'M'}${(W / 2 + r).toFixed(1)},${y.toFixed(1)}`;
    left = `L${(W / 2 - r).toFixed(1)},${y.toFixed(1)}` + left;
  }
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${right}${left}Z"/></svg>`;
}
