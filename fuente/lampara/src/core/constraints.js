// Reglas de impresión y de hardware que se aplican solas. Si algo de lo que pidió la persona no
// se puede imprimir o no encastra, se corrige acá y se explica en una nota corta.
// Lo que sí se puede imprimir pero conviene revisar (voladizos, calor) lo mide printAnalysis.js.
import { KITS, PRINTER, WALLS, FIT } from '../config/hardwareSpecs.js';
import { makeProfileFn, clamp } from '../geometry/shapeMath.js';

const TAU = Math.PI * 2;
const f1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-UY');

/** Radio de la pieza central que tiene que quedar adentro del labio, según kit y montaje. */
export function hardwareCore(kit, mount) {
  if (mount === 'colgante') {
    if (kit.type === 'socket') return { hubR: kit.ring.d / 2 + 4, hole: kit.shadeHole / 2 };
    return { hubR: (kit.body.d + kit.pocketTol) / 2 + 2.4, hole: kit.cable / 2 + 0.4 };
  }
  if (kit.type === 'socket') return { pocketR: kit.body.d / 2 + 1 };
  return { pocketR: (kit.body.d + kit.pocketTol) / 2 + 2 };
}

/** Radio exterior mínimo del borde de la pantalla para que entren labio y hardware. */
export function minRimRadius(kit, mount, wallT) {
  const core = hardwareCore(kit, mount);
  const lipInner = mount === 'colgante' ? core.hubR + 7 : core.pocketR + 1;
  return lipInner + FIT.lipWall + PRINTER.fit + wallT * 1.4 + 0.5;
}

export function resolve(input) {
  const p = structuredClone(input);
  const notes = [];
  const note = (text) => notes.push({ level: 'ajuste', text });
  const kit = KITS[p.kit];
  const wall = WALLS[p.wall];
  const tEff = wall.t;

  // 1 · bordes de la pantalla: tienen que dejar lugar al labio, al portalámparas y al aire caliente.
  const needBottom = p.mount === 'base' ? minRimRadius(kit, 'base', tEff) : (kit.type === 'socket' ? 30 : 22);
  const needTop = p.mount === 'colgante' ? minRimRadius(kit, 'colgante', tEff) : (kit.type === 'socket' ? 22 : 15);

  const R0 = p.diameter / 2;
  const needR = Math.max(needBottom, needTop) / (p.section === 'poligono' ? Math.cos(Math.PI / p.sides) : 1);
  if (R0 < needR) {
    p.diameter = Math.ceil(needR * 2);
    note(`Subí el diámetro a ${p.diameter} mm: es lo mínimo para que entre el ${kit.name.toLowerCase()} con su encastre.`);
  }

  // en un polígono lo que encastra es el radio inscrito (el centro de cada cara)
  const secIn = p.section === 'poligono' ? Math.cos(Math.PI / p.sides) : 1;
  const fixEnd = (idx, need0, what) => {
    const need = need0 / secIn;
    const fn = makeProfileFn(p.profile, p.smooth);
    let peak = 0;
    for (let i = 0; i <= 200; i++) peak = Math.max(peak, fn(i / 200));
    let R = p.diameter / 2;
    if (R < need) {
      p.diameter = Math.min(250, Math.ceil(need * 2));
      R = p.diameter / 2;
      note(`Subí el diámetro a ${p.diameter} mm para que entre el encastre.`);
    }
    const have = (p.profile[idx] / peak) * R;
    if (have + 0.05 < need) {
      p.profile[idx] = clamp(Math.ceil((need / R) * peak * 100) / 100, 0.15, 1);
      note(`Abrí la boca de ${what} a ${Math.round(need * 2)} mm de diámetro para que ${idx === 0 && p.mount === 'base' ? 'encastre en la base' : idx === 6 && p.mount === 'colgante' ? 'entre la corona del portalámparas' : 'salga el calor'}.`);
    }
  };
  fixEnd(0, needBottom, 'abajo');
  fixEnd(6, needTop, 'arriba');

  // el borde que apoya en la base (o que lleva la corona) más su asiento tiene que entrar en la cama
  const lipIdx = p.mount === 'base' ? 0 : 6;
  const maxRim = (PRINTER.usable / 2 - FIT.seat) / (p.mount === 'base' && p.baseStyle === 'templo' ? 1.02 : 1) - 0.5;
  for (let it = 0; it < 4; it++) {
    const fn0 = makeProfileFn(p.profile, p.smooth);
    let pk = 0;
    for (let i = 0; i <= 200; i++) pk = Math.max(pk, fn0(i / 200));
    const R = p.diameter / 2;
    const rim = (p.profile[lipIdx] / pk) * R;
    if (rim <= maxRim + 1e-6) break;
    if (p.profile[lipIdx] >= pk - 1e-9) p.diameter = Math.floor(2 * maxRim);
    else p.profile[lipIdx] = clamp(Math.floor((maxRim / R) * pk * 100) / 100, 0.15, 1);
    if (it === 0) note(`Achiqué la boca de ${lipIdx === 0 ? 'abajo' : 'arriba'}: con su ${p.mount === 'base' ? 'base' : 'corona'} no entraba en la cama de ${PRINTER.bed.x} mm.`);
  }

  // 2 · relieve imprimible con boquilla de 0,4: ni más fino que 4 mm ni tan hondo que la pared se pliegue.
  const fn = makeProfileFn(p.profile, p.smooth);
  let peak = 0, minFrac = Infinity;
  for (let i = 0; i <= 200; i++) { const v = fn(i / 200); peak = Math.max(peak, v); minFrac = Math.min(minFrac, v); }
  const R = p.diameter / 2;
  const secMin = p.section === 'poligono' ? Math.cos(Math.PI / p.sides) : 1;
  const rMin = (minFrac / peak) * R * secMin;
  const limits = { reliefCountMax: 72, reliefDepthMax: 8, baseHeightMin: 12, baseDiameterMin: 60, diameterMin: Math.ceil(needR * 2) };

  if (p.relief !== 'liso') {
    // cuánto más fino es el patrón que unos canales rectos con la misma cantidad
    const factor = p.relief === 'rombos' ? Math.sqrt(1 + Math.pow(2, 2 * p.reliefTurns)) : ({ acanalado: 1, espiral: 1.1, ondas: 1.25, panal: 1.7, anillos: 1 }[p.relief] || 1);
    let nMax;
    if (p.relief === 'anillos') nMax = Math.floor(p.height / 6);
    else nMax = Math.floor((TAU * rMin) / (PRINTER.minFeature * factor));
    nMax = clamp(nMax, 3, 72);
    limits.reliefCountMax = nMax;
    if (p.reliefCount > nMax) {
      note(`Bajé ${p.relief === 'anillos' ? 'los anillos' : 'la cantidad'} a ${nMax}: más juntos que eso la boquilla de 0,4 mm no los marca.`);
      p.reliefCount = nMax;
    }
    const N = p.reliefCount;
    const tc = tEff + PRINTER.nozzle;
    let dMax;
    if (p.relief === 'anillos') {
      const k = TAU * N / p.height;
      dMax = Math.min(2 / (k * k * tc) * 0.85, 0.3 * p.height / N);
    } else {
      const Nf = N * factor;
      dMax = Math.min((2 * R * rMin) / (Nf * Nf * tc) * 0.85, (0.3 * TAU * R) / Nf);
    }
    dMax = Math.min(dMax, 0.22 * rMin, 8);
    dMax = Math.max(0.4, Math.floor(dMax * 10) / 10);
    limits.reliefDepthMax = dMax;
    if (p.reliefDepth > dMax + 1e-9) {
      note(`Bajé la profundidad del relieve a ${f1(dMax)} mm: más honda, la pared de ${wall.label} se pliega por dentro.`);
      p.reliefDepth = dMax;
    }
  }

  // 3 · la base: alto mínimo para el hardware y ancho mínimo para que la pantalla apoye.
  if (p.mount === 'base') {
    limits.baseHeightMin = kit.minBaseH;
    if (p.baseHeight < kit.minBaseH) {
      p.baseHeight = kit.minBaseH;
      note(`La base necesita ${kit.minBaseH} mm de alto para esconder ${kit.type === 'socket' ? 'la tuerca y el cable' : kit.type === 'puck' ? 'el disco y su cable' : 'la vela'}.`);
    }
    const rimR = (p.profile[0] / peak) * R;
    const seatR = rimR + FIT.seat;
    const minD = Math.ceil(seatR * 2);
    limits.baseDiameterMin = Math.min(250, minD);
    if (p.baseStyle !== 'cilindro' && p.baseDiameter < minD) {
      p.baseDiameter = Math.min(250, minD);
      note(`Agrandé la base a ${p.baseDiameter} mm para que la pantalla apoye entera.`);
    }
    if (p.baseDiameter > PRINTER.usable) p.baseDiameter = PRINTER.usable;
  }

  return { p, notes, limits };
}
