// El esquema de una lámpara: qué se puede tocar, entre qué valores y con qué valor de arranque.
// sanitize() es la única puerta de entrada: todo lo que llega (UI, link compartido, localStorage,
// receta JSON) pasa por acá, así ningún valor raro llega al generador.
import { KITS, BULBS, MATERIALS, WALLS, COLORS, LIGHT_TEMPS } from '../config/hardwareSpecs.js';
import { SILHOUETTES, SECTIONS, RELIEFS, BASE_STYLES, PRESETS } from '../config/presets.js';

export const SCHEMA_VERSION = 1;

export const RANGES = Object.freeze({
  height:       { min: 80,  max: 250, step: 1,   unit: 'mm' },
  diameter:     { min: 70,  max: 250, step: 1,   unit: 'mm' },
  sides:        { min: 3,   max: 12,  step: 1,   unit: '' },
  twist:        { min: -180, max: 180, step: 5,  unit: '°' },
  reliefCount:  { min: 3,   max: 72,  step: 1,   unit: '' },
  reliefDepth:  { min: 0.4, max: 8,   step: 0.1, unit: 'mm' },
  reliefTurns:  { min: -1.5, max: 1.5, step: 0.05, unit: '' },
  baseHeight:   { min: 12,  max: 80,  step: 1,   unit: 'mm' },
  baseDiameter: { min: 60,  max: 250, step: 1,   unit: 'mm' },
  lightPower:   { min: 0,   max: 100, step: 1,   unit: '%' },
  profile:      { min: 0.15, max: 1,  step: 0.01, unit: '' },
});

export const DEFAULTS = Object.freeze({
  v: SCHEMA_VERSION,
  name: '',
  kit: 'e27', bulb: 'a60', mount: 'base',
  silhouette: 'gota', profile: [...SILHOUETTES.gota.pts], smooth: true,
  section: 'circulo', sides: 6, twist: 0,
  relief: 'acanalado', reliefCount: 24, reliefDepth: 2.4, reliefTurns: 0.5,
  height: 190, diameter: 170, wall: '1.6',
  baseStyle: 'templo', baseHeight: 36, baseDiameter: 160,
  material: 'pla-mate', shadeColor: '#F2F0EA', baseColor: '#26252B',
  lightTemp: 2700, lightPower: 75, lightOn: true,
});

const num = (v, r, fallback) => {
  const n = typeof v === 'number' ? v : parseFloat(v);
  if (!Number.isFinite(n)) return fallback;
  const c = Math.min(r.max, Math.max(r.min, n));
  return r.step >= 1 ? Math.round(c) : Math.round(c / r.step) * r.step;
};
const pick = (v, table, fallback) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(table, v) ? v : fallback);
const hex = (v, fallback) => (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : fallback);

/** Devuelve una copia completa y válida de los parámetros, venga de donde venga. */
export function sanitize(input) {
  const src = input && typeof input === 'object' ? input : {};
  const d = DEFAULTS;
  const p = {};
  p.v = SCHEMA_VERSION;
  p.name = typeof src.name === 'string' ? src.name.replace(/[\u0000-\u001f<>]/g, '').slice(0, 40) : '';
  p.kit = pick(src.kit, KITS, d.kit);
  const kit = KITS[p.kit];
  p.bulb = kit.bulbs.includes(src.bulb) ? src.bulb : kit.defaultBulb;
  p.mount = kit.mounts.includes(src.mount) ? src.mount : kit.mounts[0];
  p.silhouette = pick(src.silhouette, SILHOUETTES, d.silhouette);
  const sil = SILHOUETTES[p.silhouette];
  let prof = Array.isArray(src.profile) && src.profile.length === 7 ? src.profile : (sil.pts || d.profile);
  if (sil.pts && !(Array.isArray(src.profile) && src.profile.length === 7)) prof = sil.pts;
  p.profile = prof.map((x, i) => num(x, RANGES.profile, d.profile[i]));
  p.smooth = typeof src.smooth === 'boolean' ? src.smooth : (sil.pts ? sil.smooth : true);
  p.section = pick(src.section, SECTIONS, d.section);
  p.sides = num(src.sides, RANGES.sides, d.sides);
  p.twist = num(src.twist, RANGES.twist, d.twist);
  p.relief = pick(src.relief, RELIEFS, d.relief);
  p.reliefCount = num(src.reliefCount, RANGES.reliefCount, d.reliefCount);
  p.reliefDepth = num(src.reliefDepth, RANGES.reliefDepth, d.reliefDepth);
  p.reliefTurns = num(src.reliefTurns, RANGES.reliefTurns, d.reliefTurns);
  p.height = num(src.height, RANGES.height, d.height);
  p.diameter = num(src.diameter, RANGES.diameter, d.diameter);
  p.wall = pick(src.wall, WALLS, d.wall);
  p.baseStyle = pick(src.baseStyle, BASE_STYLES, d.baseStyle);
  p.baseHeight = num(src.baseHeight, RANGES.baseHeight, d.baseHeight);
  p.baseDiameter = num(src.baseDiameter, RANGES.baseDiameter, d.baseDiameter);
  p.material = pick(src.material, MATERIALS, d.material);
  const palette = COLORS[p.material];
  p.shadeColor = hex(src.shadeColor, palette[0][1]);
  p.baseColor = hex(src.baseColor, d.baseColor);
  p.lightTemp = LIGHT_TEMPS.some((t) => t.k === Number(src.lightTemp)) ? Number(src.lightTemp) : d.lightTemp;
  p.lightPower = num(src.lightPower, RANGES.lightPower, d.lightPower);
  p.lightOn = typeof src.lightOn === 'boolean' ? src.lightOn : d.lightOn;
  return p;
}

export function fromPreset(id) {
  const pr = PRESETS.find((x) => x.id === id) || PRESETS[0];
  const sil = SILHOUETTES[pr.p.silhouette];
  return sanitize({ ...DEFAULTS, ...pr.p, profile: sil.pts ? [...sil.pts] : DEFAULTS.profile, smooth: sil.smooth, name: '' });
}

// ---------------------------------------------------------------- link compartible
// Formato: #d=<base64url de un JSON compacto>. Solo guarda lo que difiere de DEFAULTS.
const toB64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
};

export function encode(p) {
  const out = { v: SCHEMA_VERSION };
  for (const [k, v] of Object.entries(p)) {
    if (k === 'v') continue;
    if (JSON.stringify(v) !== JSON.stringify(DEFAULTS[k])) out[k] = v;
  }
  return toB64(JSON.stringify(out));
}

export function decode(str) {
  if (typeof str !== 'string' || str.length > 4000) return null;
  try {
    const obj = JSON.parse(fromB64(str));
    if (!obj || typeof obj !== 'object' || obj.v !== SCHEMA_VERSION) return null;
    return sanitize({ ...DEFAULTS, ...obj });
  } catch {
    return null;
  }
}
