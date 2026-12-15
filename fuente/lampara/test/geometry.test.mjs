// Prueba de robustez de la geometría, sin navegador: `npm test`.
// Genera los diseños de arranque y cientos de combinaciones al azar, y verifica que la pantalla,
// la base y la corona salgan como sólidos cerrados (manifold), dentro de la cama de la A1.
import { initManifold, verifyMesh } from '../src/geometry/manifoldKernel.js';
import { generateShade, shadeExportMesh, generateBase, generateAdapter } from '../src/geometry/lampGenerator.js';
import { sanitize, DEFAULTS, fromPreset, encode, decode, RANGES } from '../src/core/params.js';
import { resolve } from '../src/core/constraints.js';
import { analyze } from '../src/analysis/printAnalysis.js';
import { PRESETS, SILHOUETTES, RELIEFS, BASE_STYLES } from '../src/config/presets.js';
import { KITS, WALLS, MATERIALS, FIT } from '../src/config/hardwareSpecs.js';
import { hardwareCore } from '../src/core/constraints.js';

await initManifold();

let seed = Number(process.env.SEED || 7);
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const inR = (r) => r.min + rnd() * (r.max - r.min);

let fails = 0;
const fail = (msg, p) => { fails++; console.error('FALLA:', msg, JSON.stringify(p)); };

function check(raw, label) {
  const { p } = resolve(sanitize(raw));
  // idempotencia: corregir dos veces da lo mismo
  const again = resolve(p);
  if (again.notes.length) fail(`${label}: resolve no es idempotente (${again.notes.map((n) => n.text).join(' | ')})`, p);
  const t0 = performance.now();
  const sd = generateShade(p);
  const t1 = performance.now();
  for (const up of [false, true]) {
    const ex = shadeExportMesh(sd, { upsideDown: up });
    const v = verifyMesh(ex.pos, ex.index);
    if (!v.ok) { fail(`${label}: pantalla no es sólido cerrado (${v.status}, vaso=${sd.vase}, boca abajo=${up})`, p); break; }
    let zmin = Infinity; for (let k = 2; k < ex.pos.length; k += 3) zmin = Math.min(zmin, ex.pos[k]);
    if (Math.abs(zmin) > 1e-3) fail(`${label}: la pantalla no apoya en z=0 (${zmin})`, p);
  }
  if (!(sd.volume > 0)) fail(`${label}: volumen de pantalla inválido`, p);
  if (sd.outerMax * 2 > 250.01) fail(`${label}: la pantalla no entra en la cama (${sd.outerMax * 2})`, p);
  let part;
  if (p.mount === 'base') part = generateBase(p, sd); else part = generateAdapter(p, sd);
  if (!part.ok) fail(`${label}: ${p.mount === 'base' ? 'base' : 'corona'} no es sólido (${part.status})`, p);
  // el labio de encastre tiene que existir: la pieza sube FIT.lipH por encima de su cuerpo
  let zmax = -Infinity; for (let k = 2; k < part.pos.length; k += 3) zmax = Math.max(zmax, part.pos[k]);
  const expected = p.mount === 'base' ? p.baseHeight + FIT.lipH : Math.max(FIT.flange + FIT.lipH, KITS[p.kit].type === 'puck' ? FIT.flange + KITS[p.kit].body.h + 0.4 : 0);
  if (Math.abs(zmax - expected) > 0.1) fail(`${label}: falta el labio de encastre (alto ${zmax.toFixed(2)}, esperado ${expected.toFixed(2)})`, p);
  // el labio no puede tocar el hardware: su radio interior queda afuera del portalámparas o del disco
  const lipIn = (p.mount === 'base' ? sd.rimRadii.bottomInnerMin : sd.rimRadii.topInnerMin) - 0.3 - FIT.lipWall;
  const core = hardwareCore(KITS[p.kit], p.mount);
  const needIn = p.mount === 'base' ? core.pocketR : core.hubR;
  if (lipIn < needIn - 0.05) fail(`${label}: el labio (${lipIn.toFixed(1)}) pisa el hardware (${needIn.toFixed(1)})`, p);
  const t2 = performance.now();
  const a = analyze(p, sd, part);
  if (!a || !Number.isFinite(a.total.grams)) fail(`${label}: análisis inválido`, p);
  return { ms: t1 - t0, csg: t2 - t1, grams: a.total.grams, checks: a.checks.filter((c) => c.level !== 'ok').map((c) => c.id) };
}

// 1 · diseños de arranque
for (const pr of PRESETS) {
  const r = check(fromPreset(pr.id), `preset ${pr.id}`);
  console.log(`preset ${pr.id.padEnd(9)} malla ${r.ms.toFixed(0).padStart(3)} ms · CSG ${r.csg.toFixed(0).padStart(4)} ms · ${r.grams.toFixed(0)} g · avisos: ${r.checks.join(', ') || '—'}`);
}

// 2 · combinaciones al azar
const N = Number(process.env.N || 150);
let worst = 0, worstCsg = 0;
for (let i = 0; i < N; i++) {
  const kit = pick(Object.keys(KITS));
  const raw = {
    ...DEFAULTS,
    kit, mount: pick(KITS[kit].mounts), bulb: pick(KITS[kit].bulbs),
    silhouette: pick(Object.keys(SILHOUETTES)),
    profile: Array.from({ length: 7 }, () => inR(RANGES.profile)),
    smooth: rnd() > 0.3,
    section: rnd() > 0.6 ? 'poligono' : 'circulo', sides: Math.round(inR(RANGES.sides)), twist: inR(RANGES.twist),
    relief: pick(Object.keys(RELIEFS)), reliefCount: Math.round(inR(RANGES.reliefCount)), reliefDepth: inR(RANGES.reliefDepth), reliefTurns: inR(RANGES.reliefTurns),
    height: inR(RANGES.height), diameter: inR(RANGES.diameter), wall: pick(Object.keys(WALLS)),
    baseStyle: pick(Object.keys(BASE_STYLES)), baseHeight: inR(RANGES.baseHeight), baseDiameter: inR(RANGES.baseDiameter),
    material: pick(Object.keys(MATERIALS)),
  };
  if (raw.silhouette !== 'libre') raw.profile = undefined;
  const r = check(raw, `azar #${i}`);
  worst = Math.max(worst, r.ms); worstCsg = Math.max(worstCsg, r.csg);
}
console.log(`${N} combinaciones al azar · peor malla ${worst.toFixed(0)} ms · peor CSG ${worstCsg.toFixed(0)} ms`);

// 3 · entradas basura y link compartido
const junk = [null, 42, 'x', { kit: 'e99', height: 'NaN', diameter: Infinity, profile: [1, 2], shadeColor: 'red', name: '<script>' }, { relief: '__proto__', wall: 'constructor' }];
for (const j of junk) {
  const p = sanitize(j);
  if (p.kit !== 'e27' || !Number.isFinite(p.height) || p.name.includes('<')) fail('sanitize dejó pasar basura', p);
}
const sample = resolve(fromPreset('panal')).p;
const back = decode(encode(sample));
if (JSON.stringify(back) !== JSON.stringify(sample)) fail('el link compartido no reconstruye el mismo diseño', { a: sample, b: back });
if (decode('%%%') !== null || decode('e30') !== null) fail('decode aceptó un link roto', {});

if (fails) { console.error(`\n${fails} fallas`); process.exit(1); }
console.log('\nTodo bien: todas las piezas son sólidos cerrados y entran en la impresora.');
