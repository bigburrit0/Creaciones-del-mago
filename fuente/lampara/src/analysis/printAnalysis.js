// Telemetría de impresión y chequeos de seguridad. Todo sale de la malla real, no de fórmulas
// aproximadas de la forma: volumen exacto, voladizos por vértice, distancia real del vidrio a la pared.
import { KITS, BULBS, MATERIALS, PRINTER, WALLS } from '../config/hardwareSpecs.js';
import { layoutHardware } from '../geometry/hardwareMesh.js';

const FIL_AREA = Math.PI * 0.875 * 0.875; // filamento de 1,75 mm
const BASE_DENSITY = 1.24;                // la base va en PLA
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-UY');
const n0 = (x) => Math.round(x).toLocaleString('es-UY');

export const fmtTime = (s) => {
  const m = Math.max(1, Math.round(s / 60));
  const h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`;
};

/** Luminancia relativa de un color hex (0 oscuro, 1 claro). */
export function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Cuánta luz cruza la pared (0 a 1), para la vista y para el aviso de luz baja. */
export function transmittance(p) {
  const mat = MATERIALS[p.material];
  const t = WALLS[p.wall].t;
  const lum = luminance(p.shadeColor);
  return mat.translucency * (0.25 + 0.75 * Math.sqrt(lum)) * Math.exp(-(t - 0.8) * 0.55);
}

/** Distancia mínima (con signo) entre la pared interior y cada zona de exclusión. */
export function clearances(sd, zones) {
  const out = [];
  for (const z of zones) {
    const pts = [...z.pts].sort((a, b) => a[1] - b[1]);
    // densificar cada 1 mm de alto
    const samples = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const [r0, y0] = pts[k], [r1, y1] = pts[k + 1];
      const n = Math.max(1, Math.ceil(Math.abs(y1 - y0)));
      for (let s = 0; s < n; s++) samples.push([r0 + ((r1 - r0) * s) / n, y0 + ((y1 - y0) * s) / n]);
    }
    samples.push(pts[pts.length - 1]);
    let best = Infinity, atY = 0;
    for (let i = 0; i < sd.rows; i++) {
      const yi = sd.ys[i], ri = sd.innerMin[i];
      for (const [rs, ys] of samples) {
        const dy = yi - ys;
        let d;
        if (ri < rs && Math.abs(dy) <= 0.75) d = ri - rs; // la pared atraviesa la zona
        else d = Math.hypot(Math.max(0, ri - rs), dy);
        if (d < best) { best = d; atY = yi; }
      }
    }
    out.push({ ...z, dist: best, atY, ok: best >= z.margin - 0.05 });
  }
  return out;
}

function partMass(part) {
  if (!part) return { volume: 0, grams: 0, printed: 0 };
  const shell = Math.min(part.volume, part.area * 1.0);
  const printed = shell + (part.volume - shell) * 0.15;
  return { volume: part.volume, printed, grams: (printed / 1000) * BASE_DENSITY };
}

export function analyze(p, sd, part) {
  const kit = KITS[p.kit];
  const bulb = BULBS[p.bulb];
  const mat = MATERIALS[p.material];
  const wall = WALLS[p.wall];
  const layout = layoutHardware(p, sd.H);
  const checks = [];
  const add = (id, level, title, detail, fix) => checks.push({ id, level, title, detail, fix });

  // ---------------------------------------------------------------- peso y tiempo
  const shadeGrams = (sd.volume / 1000) * mat.density;
  const layers = sd.H / PRINTER.layer;
  const shadeTime = sd.volume / PRINTER.flow * (sd.vase ? 0.85 : 1) + layers * (sd.vase ? 0.3 : PRINTER.layerOverhead) + PRINTER.warmup;
  const pm = partMass(part);
  const partH = p.mount === 'base' ? (part?.bbox?.h || p.baseHeight) : 10;
  const partTime = part ? pm.printed / PRINTER.flow + (partH / PRINTER.layer) * PRINTER.layerOverhead + PRINTER.warmup : 0;
  const grams = shadeGrams + pm.grams;
  const meters = shadeGrams / (mat.density * FIL_AREA) + pm.grams / (BASE_DENSITY * FIL_AREA);

  // ---------------------------------------------------------------- orientación de impresión
  const upsideDown = sd.rimRadii.topOuterMax > sd.rimRadii.bottomOuterMax * 1.15;

  // ---------------------------------------------------------------- cama de la A1
  const shadeW = sd.outerMax * 2;
  const partW = part ? (p.mount === 'base' ? part.bbox.w : part.outerR * 2) : 0;
  const fits = shadeW <= PRINTER.usable + 0.01 && sd.H <= PRINTER.usable + 0.01 && partW <= PRINTER.usable + 0.01;
  add('cama', fits ? 'ok' : 'error', fits ? 'Entra en la impresora' : 'No entra en la impresora',
    `Pantalla ${n0(shadeW)} × ${n0(sd.H)} mm · ${p.mount === 'base' ? 'base' : 'corona'} ${n0(partW)} mm. La cama de la ${PRINTER.name} es de ${PRINTER.bed.x} mm.`);

  // ---------------------------------------------------------------- malla cerrada
  if (part && !part.ok) add('malla', 'error', 'La pieza de encastre no cerró', 'Probá con otra forma de base; si sigue, mandame el diseño igual y lo reviso.');

  // ---------------------------------------------------------------- calor y encastre
  const cl = clearances(sd, layout.zones);
  const heat = cl.filter((z) => z.kind === 'heat');
  const mech = cl.filter((z) => z.kind === 'mech');
  const zoneStatus = {};
  for (const z of cl) zoneStatus[z.label] = z.ok ? 'ok' : 'bad';
  for (const z of heat) {
    if (z.ok) add('calor', 'ok', 'Distancia al calor', `El vidrio queda a ${n0(z.dist)} mm de la pared (mínimo ${n0(z.margin)} mm).`);
    else add('calor', 'error', 'La pared queda muy cerca de la luz',
      `${z.dist < 0 ? 'La pared toca' : `Hay ${n1(z.dist)} mm entre la pared y`} la ${z.label}; necesita al menos ${n0(z.margin)} mm para no ablandar el plástico.`,
      { label: 'Agrandar la pantalla', action: 'grow-heat' });
  }
  for (const z of mech) {
    if (!z.ok) add('encastre', 'error', `No entra el ${z.label}`, `La pared pasa a ${n1(z.dist)} mm del ${z.label}.`, { label: 'Agrandar la pantalla', action: 'grow-heat' });
  }
  if (!mech.some((z) => !z.ok)) add('encastre', 'ok', 'Encastre del kit', p.mount === 'base'
    ? `La pantalla calza en un labio de ${n1(2.4)} mm con ${n1(PRINTER.fit)} mm de holgura.`
    : `Corona con agujero de ${n1(kit.type === 'socket' ? kit.shadeHole : kit.body.d + kit.pocketTol)} mm para ${kit.type === 'socket' ? 'la rosca del portalámparas' : 'el disco LED'}.`);

  // ---------------------------------------------------------------- voladizos
  const oh = sd.overhangStats;
  const warnAt = sd.vase ? PRINTER.overhangWarn - 5 : PRINTER.overhangWarn;
  if (oh.pctFail > 2) add('voladizo', 'error', 'Partes en el aire', `El ${n1(oh.pctFail)} % de la pantalla pasa los ${PRINTER.overhangFail}° y necesitaría soportes por dentro. Prendé «Voladizos» para ver dónde.`, { label: 'Suavizar la forma', action: 'soften' });
  else if (oh.max > warnAt && oh.pctWarn > 0.5) add('voladizo', 'warn', `Voladizo de ${n0(oh.max)}°`, `El ${n1(oh.pctWarn)} % pasa los ${warnAt}°. Se imprime, pero esa zona puede salir con rayas.`, { label: 'Suavizar la forma', action: 'soften' });
  else add('voladizo', 'ok', 'Sin soportes', `El ángulo más tumbado es de ${n0(oh.max)}°; hasta ${warnAt}° sale limpio.`);

  // ---------------------------------------------------------------- potencia y material
  if (kit.type === 'socket') {
    if (bulb.watts > mat.maxW) add('potencia', 'warn', `${bulb.watts} W es mucho para ${mat.base}`, `Con ${mat.base} usá una LED de hasta ${mat.maxW} W, o pasá a PETG translúcido.`, { label: 'Pasar a PETG', action: 'petg' });
    else add('potencia', 'ok', 'Lámpara LED', `${bulb.name} de ${bulb.watts} W: calienta poco. Nunca incandescente ni halógena.`);
  }

  // ---------------------------------------------------------------- la lámpara asoma
  if (p.mount === 'base' && kit.type === 'socket') {
    const heatZone = layout.zones.find((z) => z.kind === 'heat');
    const top = Math.max(...heatZone.pts.map(([, y]) => y));
    if (top > sd.H - 4) add('asoma', 'warn', 'La lámpara asoma por arriba', `El vidrio llega a ${n0(top)} mm y la pantalla mide ${n0(sd.H)} mm.`, { label: 'Subir la pantalla', action: 'taller' });
  }

  // ---------------------------------------------------------------- cambiar la lámpara (colgante)
  if (p.mount === 'colgante' && kit.type === 'socket') {
    const openR = sd.rimRadii.bottomOuterMax - wall.t;
    if (openR < bulb.d / 2 + 3) add('cambio', 'info', 'Para cambiar la lámpara', 'La boca de abajo es más chica que la lámpara: se cambia aflojando el anillo y bajando la pantalla.');
  }

  // ---------------------------------------------------------------- estabilidad (de mesa)
  let tipAngle = null;
  if (p.mount === 'base' && part) {
    const mb = pm.grams, ms = shadeGrams, mh = kit.type === 'socket' ? 70 : 25;
    const yc = (mb * p.baseHeight * 0.45 + ms * (p.baseHeight + sd.H * 0.5) + mh * (p.baseHeight + 45)) / (mb + ms + mh);
    tipAngle = (Math.atan2(part.footprintR, yc) * 180) / Math.PI;
    if (tipAngle < 16) add('estabilidad', 'warn', 'Se puede caer', `Se vuelca si se inclina ${n0(tipAngle)}°. Una base más ancha o más baja la hace firme.`, { label: 'Ensanchar la base', action: 'wide-base' });
    else add('estabilidad', 'ok', 'Firme en la mesa', `Aguanta ${n0(tipAngle)}° de inclinación antes de volcar.`);
  }

  // ---------------------------------------------------------------- luz que pasa
  const tr = transmittance(p);
  const lightLevel = tr > 0.55 ? 'alta' : tr > 0.28 ? 'media' : 'baja';
  if (lightLevel === 'baja') add('luz', 'info', 'Luz de ambiente', 'Con este color y material la pantalla deja pasar poca luz: ilumina para arriba y para abajo, no para los costados.');

  const order = { error: 0, warn: 1, info: 2, ok: 3 };
  checks.sort((a, b) => order[a.level] - order[b.level]);

  return {
    shade: { volume: sd.volume, grams: shadeGrams, seconds: shadeTime, upsideDown },
    part: { volume: pm.volume, grams: pm.grams, seconds: partTime },
    total: { grams, seconds: shadeTime + partTime, meters },
    clearances: cl, zoneStatus, layout,
    overhang: oh, tipAngle, transmittance: tr, lightLevel,
    totalHeight: p.mount === 'base' ? p.baseHeight + sd.H : sd.H + 3,
    checks,
    worst: checks[0]?.level || 'ok',
  };
}
