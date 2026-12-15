// La matemática de la forma, sin Three.js: radio de la silueta, sección, relieve y desvanecido
// en los bordes. Lo usan el generador de mallas, el control de impresión y el editor de silueta.
import { FIT } from '../config/hardwareSpecs.js';

const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/**
 * Interpolación cúbica monótona (Fritsch–Carlson): pasa por los puntos sin pasarse de largo,
 * así la silueta nunca sale más ancha que el punto más ancho que eligió la persona.
 */
export function makeProfileFn(pts, smooth) {
  const n = pts.length;
  const xs = pts.map((_, i) => i / (n - 1));
  if (!smooth) {
    return (t) => {
      const u = clamp(t, 0, 1) * (n - 1);
      const i = Math.min(n - 2, Math.floor(u));
      const f = u - i;
      return pts[i] * (1 - f) + pts[i + 1] * f;
    };
  }
  const h = 1 / (n - 1);
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1] - pts[i]) / h);
  const m = new Array(n);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i];
    const s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
  }
  return (t) => {
    const u = clamp(t, 0, 1);
    const i = Math.min(n - 2, Math.floor(u / h));
    const s = (u - xs[i]) / h;
    const s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * pts[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * pts[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}

/** Factor de la sección (1 = circunradio). Polígono regular de `sides` lados. */
export function makeSectionFn(section, sides) {
  if (section !== 'poligono') return () => 1;
  const a = TAU / sides;
  const c = Math.cos(Math.PI / sides);
  return (theta) => {
    let u = ((theta % a) + a) % a;
    return c / Math.cos(u - a / 2);
  };
}

/**
 * Relieve: devuelve w en [0, 1] (1 = superficie llena, 0 = fondo del canal).
 * La profundidad se aplica hacia adentro, así el diámetro máximo nunca crece.
 */
export function makeReliefFn(relief, count, turns) {
  const N = count;
  switch (relief) {
    case 'acanalado': return (t, th) => 0.5 + 0.5 * Math.cos(N * th);
    case 'espiral':   return (t, th) => 0.5 + 0.5 * Math.cos(N * (th + TAU * turns * t));
    case 'ondas':     return (t, th) => 0.5 + 0.5 * Math.cos(N * th + 1.6 * Math.PI * turns * Math.sin(TAU * 2 * t));
    case 'anillos':   return (t) => 0.5 + 0.5 * Math.cos(TAU * N * t);
    case 'rombos': {
      // dos hélices cruzadas. vmap(t) = ∫dy/r: con inclinación 0 los rombos quedan a 45° en todo el alto
      const k = Math.pow(2, turns);
      return (t, th, vm) => {
        const v = N * vm * k;
        return 0.5 + 0.5 * Math.cos(N * th + v) * Math.cos(N * th - v);
      };
    }
    case 'panal': {
      // tres ondas a 60°: celdas hexagonales parejas aunque la pantalla se angoste (mapeo conforme)
      const r3 = Math.sqrt(3) / 2;
      return (t, th, vm) => {
        const u = N * th;
        const v = N * vm / r3 * 0.5;
        const s = Math.cos(u) + Math.cos(0.5 * u + r3 * v) + Math.cos(0.5 * u - r3 * v);
        const w = clamp((s + 1.5) / 4.5, 0, 1);
        return 1 - smoothstep(0.1, 0.42, w); // la celda entera hundida, nervio fino en el borde
      };
    }
    default: return () => 1;
  }
}

/**
 * Construye la descripción completa de la pantalla a partir de parámetros ya corregidos.
 * outerRadius(t, θ) devuelve el radio exterior en mm (t de 0 abajo a 1 arriba, θ en radianes).
 */
export function makeShape(p) {
  const H = p.height;
  const R = p.diameter / 2;
  const raw = makeProfileFn(p.profile, p.smooth);
  // el punto más ancho de la curva queda exactamente en R
  let peak = 0;
  for (let i = 0; i <= 400; i++) peak = Math.max(peak, raw(i / 400));
  // cuello de encastre: en el borde que lleva labio (abajo en la de mesa, arriba en la colgante)
  // la pared no se cierra por 7,5 mm, así el labio entra derecho; después vuelve suave a la curva.
  const lipEnd = p.mount === 'colgante' ? 1 : 0;
  const rimVal = raw(lipEnd);
  const zoneT = (FIT.lipH + 1.5) / H, blendT = 6 / H;
  const collar = (t) => {
    const v = raw(t);
    const d = lipEnd ? 1 - t : t;
    if (d >= zoneT + blendT || v >= rimVal) return v;
    return v + (rimVal - v) * (1 - smoothstep(zoneT, zoneT + blendT, d));
  };
  const prof = (t) => (collar(t) / peak) * R;
  const sec = makeSectionFn(p.section, p.sides);
  const hasRelief = p.relief !== 'liso';
  const rel = makeReliefFn(p.relief, p.reliefCount, p.reliefTurns);
  const twist = (p.section === 'poligono' ? p.twist : 0) * Math.PI / 180;
  const fadeT = Math.min(0.2, FIT.rimFade / H);
  const fade = (t) => smoothstep(0, fadeT, t) * smoothstep(0, fadeT, 1 - t);
  const depth = hasRelief ? p.reliefDepth : 0;
  // vmap(t) = ∫ dy / r(y): coordenada vertical "en radianes", para patrones que no se deforman
  const VT = 256;
  const vtab = new Float64Array(VT + 1);
  for (let i = 1; i <= VT; i++) {
    const t0 = (i - 1) / VT, t1 = i / VT;
    vtab[i] = vtab[i - 1] + (H / VT) * 0.5 * (1 / Math.max(1, prof(t0)) + 1 / Math.max(1, prof(t1)));
  }
  const vmap = (t) => { const u = clamp(t, 0, 1) * VT; const i = Math.min(VT - 1, Math.floor(u)); const f = u - i; return vtab[i] * (1 - f) + vtab[i + 1] * f; };

  const outerRadius = (t, th) => {
    const base = prof(t);
    const s = sec(th - twist * t);
    let r = base * s;
    if (depth > 0) {
      const w = rel(t, th, vmap(t));
      r -= depth * (base / R) * (1 - w) * fade(t);
    }
    return r;
  };
  return { H, R, prof, sec, twist, outerRadius, depth, fade, fadeT, vmap };
}
