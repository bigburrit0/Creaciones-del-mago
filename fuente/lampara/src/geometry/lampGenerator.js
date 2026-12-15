// Genera las dos piezas imprimibles:
// · la pantalla (shade): superficie paramétrica con pared de espesor real, en tiempo real;
// · la base de mesa o la corona colgante (adaptador): sólido CSG con manifold-3d, con el
//   alojamiento exacto del kit eléctrico, el canal del cable y el labio que centra la pantalla.
// Coordenadas: Y arriba en Three.js, 1 unidad = 1 mm. Los STL salen con Z arriba.
import { makeShape } from './shapeMath.js';
import { WALLS, KITS, FIT, PRINTER } from '../config/hardwareSpecs.js';
import { hardwareCore } from '../core/constraints.js';
import { withScope, readMesh } from './manifoldKernel.js';

const TAU = Math.PI * 2;

function resolution(p, quality, shape) {
  const q = quality === 'draft' ? 0.55 : 1;
  const N = p.reliefCount;
  let segs = 200, rings = Math.max(90, p.height / 1.6);
  switch (p.relief) {
    case 'acanalado': segs = Math.max(segs, N * 12); break;
    case 'espiral': segs = Math.max(segs, N * 12); rings = Math.max(rings, Math.abs(p.reliefTurns) * N * 10); break;
    case 'ondas': segs = Math.max(segs, N * 14); rings = Math.max(rings, 160); break;
    case 'anillos': rings = Math.max(rings, N * 14); break;
    case 'rombos': segs = Math.max(segs, N * 16); rings = Math.max(rings, (N * shape.vmap(1) * Math.pow(2, p.reliefTurns)) / Math.PI * 12); break;
    case 'panal': segs = Math.max(segs, N * 14); rings = Math.max(rings, (N * shape.vmap(1)) / Math.PI * 14); break;
    default: break;
  }
  if (p.section === 'poligono') rings = Math.max(rings, Math.abs(p.twist) / 2);
  segs = Math.min(540, Math.max(48, Math.round(segs * q)));
  rings = Math.min(340, Math.max(40, Math.round(rings * q)));
  if (p.section === 'poligono') segs = Math.ceil(segs / p.sides) * p.sides; // las esquinas caen justo en un vértice
  return { segs, rings };
}

/** Radio en el ángulo phi de un contorno estrellado (puntos ordenados por ángulo). */
function polarSampler(xs, zs, n) {
  const ang = new Float64Array(n), rad = new Float64Array(n);
  for (let j = 0; j < n; j++) { ang[j] = Math.atan2(zs[j], xs[j]); rad[j] = Math.hypot(xs[j], zs[j]); }
  return (phi) => {
    // búsqueda lineal acotada: los contornos son densos y casi uniformes
    let best = 0, bestD = Infinity;
    const guess = Math.floor((((phi - ang[0]) % TAU + TAU) % TAU) / TAU * n);
    for (let k = -4; k <= 4; k++) {
      const j = (guess + k + n) % n;
      let d = phi - ang[j]; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
      if (d >= 0 && d < bestD) { bestD = d; best = j; }
    }
    if (bestD === Infinity) { for (let j = 0; j < n; j++) { let d = phi - ang[j]; d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI; if (d >= 0 && d < bestD) { bestD = d; best = j; } } }
    const j2 = (best + 1) % n;
    let span = ang[j2] - ang[best]; span = ((span % TAU) + TAU) % TAU || 1e-9;
    const f = Math.min(1, bestD / span);
    return rad[best] * (1 - f) + rad[j2] * f;
  };
}

/**
 * Pantalla. Devuelve arrays puros (sin Three.js) para poder testear en Node y reusar en la exportación.
 */
export function generateShade(p, { quality = 'full' } = {}) {
  const shape = makeShape(p);
  const { H } = shape;
  const wall = WALLS[p.wall];
  const t = wall.t;
  const { segs, rings } = resolution(p, quality, shape);
  const rows = rings + 1;
  const nGrid = rows * segs;
  const outer = new Float32Array(nGrid * 3);
  const inner = new Float32Array(nGrid * 3);
  const ys = new Float32Array(rows);

  // 1 · superficie exterior
  for (let i = 0; i < rows; i++) {
    const tt = i / rings;
    const y = tt * H;
    ys[i] = y;
    const rot = shape.twist * tt;
    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * TAU + rot;
      const r = shape.outerRadius(tt, th);
      const k = (i * segs + j) * 3;
      outer[k] = r * Math.cos(th);
      outer[k + 1] = y;
      outer[k + 2] = r * Math.sin(th);
    }
  }

  // 2 · pared interior: offset en inglete por anillo, corregido por la inclinación de la pared,
  //     así el espesor medido perpendicular a la superficie es el que se eligió.
  const nx = new Float64Array(segs), nz = new Float64Array(segs);
  for (let i = 0; i < rows; i++) {
    const base = i * segs * 3;
    for (let j = 0; j < segs; j++) {
      const a = base + ((j - 1 + segs) % segs) * 3, b = base + j * 3, c = base + ((j + 1) % segs) * 3;
      // normales de los dos tramos (contorno antihorario visto desde abajo: normal = (dz, -dx))
      let d1x = outer[b] - outer[a], d1z = outer[b + 2] - outer[a + 2];
      let d2x = outer[c] - outer[b], d2z = outer[c + 2] - outer[b + 2];
      let l1 = Math.hypot(d1x, d1z) || 1, l2 = Math.hypot(d2x, d2z) || 1;
      const n1x = d1z / l1, n1z = -d1x / l1, n2x = d2z / l2, n2z = -d2x / l2;
      let mx = n1x + n2x, mz = n1z + n2z;
      const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
      const miter = 1 / Math.max(0.35, mx * n1x + mz * n1z);
      nx[j] = mx * miter; nz[j] = mz * miter;
    }
    // la normal tiene que apuntar hacia afuera (el contorno puede venir en cualquier sentido)
    const k0 = base;
    if (nx[0] * outer[k0] + nz[0] * outer[k0 + 2] < 0) for (let j = 0; j < segs; j++) { nx[j] = -nx[j]; nz[j] = -nz[j]; }
    const iu = Math.min(rings, i + 1), id = Math.max(0, i - 1);
    const dy = ys[iu] - ys[id] || 1;
    for (let j = 0; j < segs; j++) {
      const k = base + j * 3;
      const ku = (iu * segs + j) * 3, kd = (id * segs + j) * 3;
      const mlen = Math.hypot(nx[j], nz[j]) || 1;
      let slope = ((outer[ku] - outer[kd]) * nx[j] + (outer[ku + 2] - outer[kd + 2]) * nz[j]) / (mlen * dy);
      slope = Math.max(-2.5, Math.min(2.5, slope));
      const th = t * Math.sqrt(1 + slope * slope);
      inner[k] = outer[k] - nx[j] * th;
      inner[k + 1] = outer[k + 1];
      inner[k + 2] = outer[k + 2] - nz[j] * th;
    }
  }

  // 3 · triángulos de la malla cerrada (para exportar): exterior, interior y los dos bordes
  const quads = rings * segs;
  const tri = new Uint32Array(quads * 12 + segs * 12);
  let q = 0;
  const O = (i, j) => i * segs + (j % segs);
  const I = (i, j) => nGrid + i * segs + (j % segs);
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = O(i, j), b = O(i, j + 1), c = O(i + 1, j + 1), d = O(i + 1, j);
      tri[q++] = a; tri[q++] = c; tri[q++] = b; tri[q++] = a; tri[q++] = d; tri[q++] = c;
      const e = I(i, j), f = I(i, j + 1), g = I(i + 1, j + 1), h = I(i + 1, j);
      tri[q++] = e; tri[q++] = f; tri[q++] = g; tri[q++] = e; tri[q++] = g; tri[q++] = h;
    }
  }
  for (let j = 0; j < segs; j++) {
    // borde de abajo
    const a = O(0, j), b = O(0, j + 1), e = I(0, j), f = I(0, j + 1);
    tri[q++] = a; tri[q++] = b; tri[q++] = f; tri[q++] = a; tri[q++] = f; tri[q++] = e;
    // borde de arriba
    const c = O(rings, j), d = O(rings, j + 1), g = I(rings, j), h = I(rings, j + 1);
    tri[q++] = c; tri[q++] = h; tri[q++] = d; tri[q++] = c; tri[q++] = g; tri[q++] = h;
  }
  const pos = new Float32Array(nGrid * 6);
  pos.set(outer, 0); pos.set(inner, nGrid * 3);

  // volumen firmado: si da negativo, la orientación está al revés y se da vuelta
  let vol = signedVolume(pos, tri);
  if (vol < 0) { flip(tri); vol = -vol; }

  // 4 · medidas: área exterior, voladizos por vértice, radio interior mínimo por altura
  const overhang = new Float32Array(nGrid);
  let area = 0, areaWarn = 0, areaFail = 0, maxOver = 0;
  const innerMin = new Float32Array(rows);
  let outerMax = 0;
  for (let i = 0; i < rows; i++) {
    const iu = Math.min(rings, i + 1), id = Math.max(0, i - 1);
    let rmin = Infinity;
    for (let j = 0; j < segs; j++) {
      const k = (i * segs + j) * 3;
      const kr = (i * segs + ((j + 1) % segs)) * 3, kl = (i * segs + ((j - 1 + segs) % segs)) * 3;
      const ku = (iu * segs + j) * 3, kd = (id * segs + j) * 3;
      const tx = outer[kr] - outer[kl], ty = outer[kr + 1] - outer[kl + 1], tz = outer[kr + 2] - outer[kl + 2];
      const ux = outer[ku] - outer[kd], uy = outer[ku + 1] - outer[kd + 1], uz = outer[ku + 2] - outer[kd + 2];
      let cx = ty * uz - tz * uy, cy = tz * ux - tx * uz, cz = tx * uy - ty * ux;
      const cl = Math.hypot(cx, cy, cz) || 1;
      const ny = Math.abs(cy / cl);
      // pared fina: se cae igual si se inclina hacia afuera o hacia adentro
      const ang = (Math.asin(Math.min(1, ny)) * 180) / Math.PI;
      const isRim = i === 0 || i === rings;
      overhang[i * segs + j] = isRim ? 0 : ang;
      const w = (Math.hypot(tx, ty, tz) * Math.hypot(ux, uy, uz)) / 4;
      area += w;
      if (!isRim) {
        if (ang > PRINTER.overhangWarn) areaWarn += w;
        if (ang > PRINTER.overhangFail) areaFail += w;
        if (ang > maxOver) maxOver = ang;
      }
      const ri = Math.hypot(inner[k], inner[k + 2]);
      if (ri < rmin) rmin = ri;
      const ro = Math.hypot(outer[k], outer[k + 2]);
      if (ro > outerMax) outerMax = ro;
    }
    innerMin[i] = rmin;
  }

  // 5 · contornos de los bordes para el labio de encastre y el asiento
  const rimContour = (fromY, toY, which, mode) => {
    const K = 360;
    const out = new Float64Array(K).fill(mode === 'min' ? Infinity : 0);
    const src = which === 'inner' ? inner : outer;
    const xs = new Float64Array(segs), zs = new Float64Array(segs);
    for (let i = 0; i < rows; i++) {
      if (ys[i] < fromY - 1e-6 || ys[i] > toY + 1e-6) continue;
      for (let j = 0; j < segs; j++) { const k = (i * segs + j) * 3; xs[j] = src[k]; zs[j] = src[k + 2]; }
      const at = polarSampler(xs, zs, segs);
      for (let k = 0; k < K; k++) {
        const r = at((k / K) * TAU - Math.PI);
        out[k] = mode === 'min' ? Math.min(out[k], r) : Math.max(out[k], r);
      }
    }
    // Z de Three.js pasa a -Y en el mundo Z-arriba de manifold; el contorno se devuelve en (x, -z)
    const pts = [];
    for (let k = 0; k < K; k++) { const a = (k / K) * TAU - Math.PI; pts.push([out[k] * Math.cos(a), -out[k] * Math.sin(a)]); }
    // (x, −z) invierte el sentido: se da vuelta para que quede antihorario, como pide manifold
    return pts.reverse();
  };

  const lipZone = FIT.lipH + 0.6;
  const rims = {
    bottomInner: rimContour(0, lipZone, 'inner', 'min'),
    bottomOuter: rimContour(0, lipZone, 'outer', 'max'),
    topInner: rimContour(H - lipZone, H, 'inner', 'min'),
    topOuter: rimContour(H - lipZone, H, 'outer', 'max'),
  };
  const rimR = (pts, f) => pts.reduce((m, [x, y]) => f(m, Math.hypot(x, y)), f === Math.min ? Infinity : 0);

  return {
    H, segs, rings, rows, nGrid, outer, inner, ys, pos, tri,
    wall, vase: wall.vase,
    volume: vol, area, outerMax, innerMin, overhang,
    overhangStats: { max: maxOver, pctWarn: (areaWarn / area) * 100, pctFail: (areaFail / area) * 100 },
    rims,
    rimRadii: {
      bottomOuterMax: rimR(rims.bottomOuter, Math.max), topOuterMax: rimR(rims.topOuter, Math.max),
      bottomInnerMin: rimR(rims.bottomInner, Math.min), topInnerMin: rimR(rims.topInner, Math.min),
    },
  };
}

function signedVolume(pos, tri) {
  let v = 0;
  for (let k = 0; k < tri.length; k += 3) {
    const a = tri[k] * 3, b = tri[k + 1] * 3, c = tri[k + 2] * 3;
    v += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1])
       - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c])
       + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
  }
  return v / 6;
}
function flip(tri) { for (let k = 0; k < tri.length; k += 3) { const t = tri[k + 1]; tri[k + 1] = tri[k + 2]; tri[k + 2] = t; } }

/**
 * Malla de exportación de la pantalla en coordenadas Z-arriba, apoyada en z = 0.
 * Modo vaso: sólido lleno (exterior + tapas) para que el slicer lo haga en espiral.
 * Si upsideDown, se imprime boca abajo (con el borde ancho en la cama).
 */
export function shadeExportMesh(sd, { upsideDown = false } = {}) {
  let pos, tri;
  if (sd.vase) {
    const n = sd.nGrid;
    pos = new Float32Array((n + 2) * 3);
    pos.set(sd.outer, 0);
    const cb = n, ct = n + 1;
    pos[cb * 3 + 1] = 0; pos[ct * 3 + 1] = sd.H;
    const segs = sd.segs, rings = sd.rings;
    const out = [];
    for (let k = 0; k < sd.tri.length; k += 3) {
      // solo la cara exterior de la malla con pared (índices < nGrid en los tres vértices)
      if (sd.tri[k] < n && sd.tri[k + 1] < n && sd.tri[k + 2] < n) out.push(sd.tri[k], sd.tri[k + 1], sd.tri[k + 2]);
    }
    for (let j = 0; j < segs; j++) {
      out.push(cb, j, (j + 1) % segs);
      out.push(ct, rings * segs + ((j + 1) % segs), rings * segs + j);
    }
    tri = new Uint32Array(out);
    // las tapas en abanico ya miran hacia afuera (abajo −Y, arriba +Y), igual que el exterior
    if (signedVolume(pos, tri) < 0) flip(tri);
  } else {
    pos = sd.pos.slice();
    tri = sd.tri.slice();
  }
  // Y-arriba → Z-arriba: (x, y, z) → (x, -z, y); boca abajo: rotación de 180° sobre X
  const out = new Float32Array(pos.length);
  for (let k = 0; k < pos.length; k += 3) {
    const x = pos[k], y = pos[k + 1], z = pos[k + 2];
    if (upsideDown) { out[k] = x; out[k + 1] = z; out[k + 2] = sd.H - y; }
    else { out[k] = x; out[k + 1] = -z; out[k + 2] = y; }
  }
  return { pos: out, index: tri };
}

// ---------------------------------------------------------------- base y corona (CSG)

/** Radio exterior de la base a la altura z, por estilo. Para el templo es el semiancho del escalón. */
function baseOuter(style, Rb, Rt, Hb) {
  switch (style) {
    case 'disco': return () => Math.max(Rb, Rt);
    case 'cilindro': return () => Rt;
    case 'cono': return (z) => Rb + (Rt - Rb) * (z / Hb);
    case 'cupula': return (z) => Rt + (Rb - Rt) * Math.sqrt(Math.max(0, 1 - (z / Hb) ** 2));
    case 'templo': {
      const n = Hb > 46 ? 4 : 3;
      return (z) => { const k = Math.min(n - 1, Math.floor((z / Hb) * n)); return Rb + (Rt - Rb) * (k / (n - 1)); };
    }
    default: return () => Rb;
  }
}

/** Base de mesa: cuerpo + labio − hueco del cableado − alojamiento del kit − canal del cable. */
export function generateBase(p, sd) {
  const kit = KITS[p.kit];
  const Hb = p.baseHeight;
  const seatR = sd.rimRadii.bottomOuterMax + FIT.seat;
  const style = p.baseStyle;
  const Rt = style === 'templo' ? seatR * 1.02 : seatR;
  const Rb = style === 'cilindro' ? Rt : Math.max(p.baseDiameter / 2, Rt);
  const Rout = baseOuter(style, Rb, Rt, Hb);

  return withScope((T, { Manifold, CrossSection }) => {
    let body;
    if (style === 'templo') {
      const n = Hb > 46 ? 4 : 3;
      const hs = Hb / n;
      const steps = [];
      for (let k = 0; k < n; k++) {
        const hw = Rb + (Rt - Rb) * (k / (n - 1));
        steps.push(T(Manifold.cube([hw * 2, hw * 2, hs + (k < n - 1 ? 0.01 : 0)], true).translate([0, 0, k * hs + hs / 2])));
      }
      body = T(Manifold.union(steps));
    } else {
      const ch = 0.6, ct = Math.min(1.5, Hb / 8);
      const prof = [[0, 0], [Rout(0) - ch, 0], [Rout(0), ch]];
      const steps = 48;
      for (let s = 1; s < steps; s++) { const z = ch + (Hb - ct - ch) * (s / steps); prof.push([Rout(z), z]); }
      prof.push([Rout(Hb - ct), Hb - ct], [Math.max(1, Rout(Hb) - ct), Hb], [0, Hb]);
      body = T(Manifold.revolve(T(new CrossSection([prof.map(([r, z]) => [Math.max(0, r), z])])), 144));
    }

    // labio que entra en la pantalla, siguiendo su contorno real (relieve, polígono y giro incluidos)
    const lipOut = T(T(new CrossSection([sd.rims.bottomInner])).offset(-PRINTER.fit, 'Round'));
    const lipIn = T(lipOut.offset(-FIT.lipWall, 'Round'));
    const lipTop = T(lipOut.offset(-0.6, 'Round'));
    const ring = T(lipOut.subtract(lipIn));
    const ringTop = T(lipTop.subtract(lipIn));
    const lip = T(T(Manifold.extrude(ring, FIT.lipH - 1)).translate([0, 0, Hb - 0.01]));
    const lipCh = T(T(Manifold.extrude(ringTop, 1)).translate([0, 0, Hb + FIT.lipH - 1 - 0.02]));
    let solid = T(Manifold.union([body, lip, lipCh]));

    // hueco inferior para el cableado, con techo a 45° (se imprime sin soportes)
    const cuts = [];
    if (kit.type !== 'vela') {
      const zc = kit.type === 'socket' ? Hb - FIT.basePlate : Hb - kit.body.h - 0.2 - 4.2;
      const wall = FIT.baseWall;
      const Rbc = Math.max(FIT.minHole + 2, Rout(0) - wall - 2);
      const rc = (z) => Math.min(Rout(Math.min(Hb, z)) - wall, Math.max(FIT.minHole, Math.min(Rbc - z, 15 + (zc - z))));
      const prof = [[0, -1], [rc(0), -1]];
      const n = 40;
      for (let s = 0; s <= n; s++) { const z = (zc * s) / n; prof.push([Math.max(FIT.minHole * 0.9, rc(z)), z]); }
      prof.push([0, zc]);
      cuts.push(T(Manifold.revolve(T(new CrossSection([prof])), 96)));
      // canal del cable, a ras del piso, saliendo por un costado
      const w = kit.cable + 1;
      cuts.push(T(Manifold.cube([Rout(0) + 20, w, 7 + 1], false).translate([0, -w / 2, -1])));
      if (kit.type === 'socket') {
        cuts.push(T(Manifold.cylinder(FIT.basePlate + 2, kit.nipple.hole / 2, kit.nipple.hole / 2, 32).translate([0, 0, zc - 1])));
      }
    }
    if (kit.type === 'puck') {
      const r = (kit.body.d + kit.pocketTol) / 2;
      const depth = kit.body.h + 0.2;
      cuts.push(T(Manifold.cylinder(depth + 1, r, r, 128).translate([0, 0, Hb - depth])));
      cuts.push(T(Manifold.cylinder(1.2, r, r + 1, 128).translate([0, 0, Hb - 0.8])));
      // cable: por el centro hacia abajo, o por una ranura en el piso del alojamiento si sale de costado
      const zc = Hb - depth - 4.2;
      cuts.push(T(Manifold.cylinder(4.2 + 2, kit.cable / 2 + 0.5, kit.cable / 2 + 0.5, 24).translate([0, 0, zc - 1])));
      cuts.push(T(Manifold.cube([r + 0.5, kit.cable + 0.5, 2.6], false).translate([0, -(kit.cable + 0.5) / 2, Hb - depth - 2.5])));
    }
    if (kit.type === 'vela') {
      const r = (kit.body.d + kit.pocketTol) / 2;
      cuts.push(T(Manifold.cylinder(7, r, r, 96).translate([0, 0, Hb - 6])));
      cuts.push(T(Manifold.cylinder(1.2, r, r + 1, 96).translate([0, 0, Hb - 0.8])));
    }
    if (cuts.length) solid = T(solid.subtract(T(Manifold.union(cuts))));

    const status = solid.status();
    const res = readMesh(solid);
    return {
      ...res, status, ok: status === 'NoError' && !solid.isEmpty(),
      volume: solid.volume(), area: solid.surfaceArea(),
      Rb, Rt, Hb, footprintR: style === 'templo' ? Rb : Rout(0), seatR,
      bbox: { w: (style === 'templo' ? Rb : Math.max(Rb, Rt)) * 2, h: Hb + FIT.lipH },
    };
  });
}

/** Corona colgante: se imprime plana (corona en la cama, labio para arriba). */
export function generateAdapter(p, sd) {
  const kit = KITS[p.kit];
  const core = hardwareCore(kit, 'colgante');
  return withScope((T, { Manifold, CrossSection }) => {
    const outer = T(T(new CrossSection([sd.rims.topOuter])).offset(FIT.seat, 'Round'));
    const lipOut = T(T(new CrossSection([sd.rims.topInner])).offset(-PRINTER.fit, 'Round'));
    const lipIn = T(lipOut.offset(-FIT.lipWall, 'Round'));
    const lipTop = T(lipOut.offset(-0.6, 'Round'));
    const parts = [T(outer.subtract(lipIn)), T(CrossSection.circle(core.hubR, 96))];
    const spokes = kit.spokes;
    const reach = sd.rimRadii.topInnerMin;
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * 360 + 45;
      parts.push(T(T(CrossSection.square([reach, 8], false)).translate([0, -4]).rotate(a)));
    }
    let flange = T(CrossSection.union(parts));
    flange = T(flange.subtract(T(CrossSection.circle(core.hole, 64))));
    const flangeM = T(Manifold.extrude(flange, FIT.flange));
    const lip = T(T(Manifold.extrude(T(lipOut.subtract(lipIn)), FIT.lipH - 1)).translate([0, 0, FIT.flange - 0.01]));
    const lipCh = T(T(Manifold.extrude(T(lipTop.subtract(lipIn)), 1)).translate([0, 0, FIT.flange + FIT.lipH - 1 - 0.02]));
    const pieces = [flangeM, lip, lipCh];
    if (kit.type === 'puck') {
      const r = (kit.body.d + kit.pocketTol) / 2;
      const cup = T(T(Manifold.cylinder(kit.body.h + 0.4, r + 2.4, r + 2.4, 128)).subtract(T(Manifold.cylinder(kit.body.h + 2, r, r, 128).translate([0, 0, -0.5])))).translate([0, 0, FIT.flange - 0.01]);
      pieces.push(T(cup));
    }
    const solid = T(Manifold.union(pieces));
    const status = solid.status();
    const res = readMesh(solid);
    return { ...res, status, ok: status === 'NoError' && !solid.isEmpty(), volume: solid.volume(), area: solid.surfaceArea(), outerR: sd.rimRadii.topOuterMax + FIT.seat };
  });
}
