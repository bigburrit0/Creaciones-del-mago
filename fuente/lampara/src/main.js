// Orquesta el creador: estado (con deshacer), restricciones, geometría, análisis, escena y panel.
// Regla de oro: todo cambio pasa por sanitize() + resolve(), y si algo falla se vuelve al último
// diseño que sí funcionaba, sin romper la página.
import './styles/app.css';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { sanitize, fromPreset, encode, decode, DEFAULTS, RANGES } from './core/params.js';
import { resolve } from './core/constraints.js';
import { initManifold, manifoldReady, verifyMesh } from './geometry/manifoldKernel.js';
import { generateShade, generateBase, generateAdapter, shadeExportMesh } from './geometry/lampGenerator.js';
import { layoutHardware } from './geometry/hardwareMesh.js';
import { analyze, fmtTime } from './analysis/printAnalysis.js';
import { StudioScene } from './scene/studioScene.js';
import { ControlsPanel } from './ui/controlsPanel.js';
import { stlBlob, download, slug, shareLink, orderMessage, whatsappUrl, recipe } from './export/exporters.js';
import { KITS, MATERIALS, COLORS, PRINTER } from './config/hardwareSpecs.js';
import { SILHOUETTES, RELIEFS, PRESETS, BASE_STYLES } from './config/presets.js';

const STORE_KEY = 'mago-lampara-v1';
const $ = (s) => document.querySelector(s);
const n0 = (x) => Math.round(x).toLocaleString('es-UY');
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-UY');

// ---------------------------------------------------------------- avisos
function toast(text, kind = 'info', ms = 4200) {
  const host = $('[data-toasts]');
  const el = document.createElement('p');
  el.className = `toast toast--${kind}`;
  el.textContent = text;
  host.appendChild(el);
  while (host.children.length > 3) host.firstChild.remove();
  setTimeout(() => { el.classList.add('is-out'); setTimeout(() => el.remove(), 400); }, ms);
}

function webglOk() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

// ---------------------------------------------------------------- estado inicial
function initialParams() {
  const m = location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/);
  if (m) {
    const p = decode(m[1]);
    if (p) return { p, from: 'link' };
    toast('El link del diseño vino cortado. Te dejo uno para arrancar.', 'warn');
  }
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return { p: sanitize(JSON.parse(raw)), from: 'local' };
  } catch { /* almacenamiento no disponible */ }
  return { p: fromPreset('luna'), from: 'preset', preset: 'luna' };
}

const state = {
  p: null, limits: null, history: [], future: [],
  sd: null, part: null, partKey: '', analysis: null, layout: null,
  lastGood: null, quality: 'full', pending: false, lastPartAt: 0,
  frameKey: '',
};

let scene = null;
let panel = null;

function commitHistory(prev) {
  if (!prev) return;
  const last = state.history[state.history.length - 1];
  if (last && JSON.stringify(last) === JSON.stringify(prev)) return;
  state.history.push(prev);
  if (state.history.length > 80) state.history.shift();
  state.future = [];
}

/** Aplica un cambio: valida, corrige, guarda y regenera. */
function set(patch, commit, { quiet = false, history = true } = {}) {
  const before = state.p;
  const merged = sanitize({ ...state.p, ...patch });
  // al cambiar de kit, la lámpara y el montaje vuelven a los del kit si no son compatibles
  const { p, notes, limits } = resolve(merged);
  state.limits = limits;
  if (commit && history && JSON.stringify(before) !== JSON.stringify(p)) {
    commitHistory(state.commitBase || before);
    state.commitBase = null;
  } else if (!commit && !state.commitBase) {
    state.commitBase = before;
  }
  state.p = p;
  if (commit) {
    for (const n of notes) toast(n.text, 'adjust');
    persist();
  }
  if (quiet && !commit) { updatePanel(); return; }
  schedule(commit ? 'full' : 'draft');
}

function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state.p)); } catch { /* lleno o bloqueado */ }
  const code = encode(state.p);
  history.replaceState(null, '', `#d=${code}`);
}

function schedule(quality) {
  if (quality === 'full') state.quality = 'full';
  else if (!state.pending) state.quality = 'draft';
  if (state.pending) return;
  state.pending = true;
  requestAnimationFrame(() => { state.pending = false; regenerate(state.quality); });
}

function partKey(p, sd) {
  const rims = p.mount === 'base' ? sd.rims.bottomInner : sd.rims.topInner;
  const outer = p.mount === 'base' ? sd.rims.bottomOuter : sd.rims.topOuter;
  let h = 0;
  for (let i = 0; i < rims.length; i += 9) h = (h * 31 + Math.round(rims[i][0] * 20) + Math.round(rims[i][1] * 7) + Math.round(outer[i][0] * 3)) | 0;
  return [p.mount, p.kit, p.baseStyle, p.baseHeight, p.baseDiameter, p.wall, h].join('|');
}

function regenerate(quality) {
  const p = state.p;
  try {
    const sd = generateShade(p, { quality });
    let part = state.part;
    if (manifoldReady()) {
      const key = partKey(p, sd);
      const now = performance.now();
      if (key !== state.partKey && (quality === 'full' || now - state.lastPartAt > 140)) {
        part = p.mount === 'base' ? generateBase(p, sd) : generateAdapter(p, sd);
        state.partKey = key;
        state.lastPartAt = now;
        if (!part.ok) throw new Error(`pieza ${part.status}`);
      } else if (key !== state.partKey && quality !== 'full') {
        schedule('draft');
      }
    } else part = null;
    const analysis = analyze(p, sd, part);
    const layout = analysis.layout;
    state.sd = sd; state.part = part; state.analysis = analysis; state.layout = layout;
    if (scene) {
      scene.setShade(sd, p);
      scene.setPart(part, p);
      scene.setHardware(layout, p, analysis);
      scene.setLook(p, analysis);
      scene.setDims(p, sd, analysis);
      if (scene.view.bed && quality === 'full') scene.setBed(p, sd, part, shadeExportMesh(sd, { upsideDown: analysis.shade.upsideDown }));
      const fk = [p.mount, Math.round(p.height / 25), Math.round(p.diameter / 25), Math.round(p.baseHeight / 25)].join();
      if (fk !== state.frameKey) { scene.frame(p, sd, { force: !state.frameKey }); state.frameKey = fk; }
    }
    state.lastGood = p;
    updatePanel();
    updateHud();
  } catch (err) {
    console.error(err);
    if (state.lastGood && state.lastGood !== p) {
      state.p = state.lastGood;
      toast('Esa combinación no la pude armar. Volví al último diseño que andaba.', 'warn');
      schedule('full');
    }
  }
}

// ---------------------------------------------------------------- panel y HUD
function orderUrl() {
  if (!state.analysis) return whatsappUrl('Hola, quiero una lámpara impresa en 3D.');
  return whatsappUrl(orderMessage(state.p, state.analysis, shareLink(encode(state.p))));
}

function updatePanel() {
  if (!panel) return;
  panel.update(state.p, {
    limits: state.limits, analysis: state.analysis, layout: state.layout,
    canUndo: state.history.length > 0, canRedo: state.future.length > 0,
    orderUrl: orderUrl(),
  });
}

const ICON = { ok: '✓', warn: '!', error: '×', info: 'i' };
function updateHud() {
  const a = state.analysis;
  if (!a) return;
  const p = state.p;
  $('[data-h="grams"]').textContent = n0(a.total.grams);
  $('[data-h="cm3"]').textContent = n0((a.shade.volume + a.part.volume) / 1000);
  $('[data-h="meters"]').textContent = n1(a.total.meters);
  const bad = a.checks.filter((c) => c.level === 'error').length;
  const warn = a.checks.filter((c) => c.level === 'warn').length;
  const st = $('[data-hud-status]');
  st.dataset.level = bad ? 'error' : warn ? 'warn' : 'ok';
  st.textContent = bad ? `${bad} para corregir` : warn ? `${warn} para mirar` : 'Lista para imprimir';
  $('[data-checks]').innerHTML = a.checks.map((c, i) => `
    <li class="check check--${c.level}">
      <span class="check__ic" aria-hidden="true">${ICON[c.level]}</span>
      <div><b>${c.title}</b><p>${c.detail}</p>
      ${c.fix ? `<button type="button" class="check__fix" data-fix="${c.fix.action}" data-i="${i}">${c.fix.label}</button>` : ''}</div>
    </li>`).join('');
  const rows = [
    ['Pantalla', `${n0(a.shade.grams)} g · ${fmtTime(a.shade.seconds)}`],
    [p.mount === 'base' ? 'Base' : 'Corona', state.part ? `${n0(a.part.grams)} g · ${fmtTime(a.part.seconds)}` : 'calculando…'],
    ['Filamento', `${n1(a.total.meters)} m de 1,75 mm`],
    ['Volumen', `${n1(a.shade.volume / 1000)} cm³ la pantalla`],
    ['Densidad', `${MATERIALS[p.material].density.toLocaleString('es-UY')} g/cm³ (${MATERIALS[p.material].base})`],
    ['Voladizo máximo', `${n0(a.overhang.max)}°`],
    ['Se imprime', a.shade.upsideDown ? 'boca abajo, sin soportes' : 'parada, sin soportes'],
    ['Impresora', `${PRINTER.name}, boquilla ${n1(PRINTER.nozzle)} mm`],
  ];
  $('[data-telemetry]').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// ---------------------------------------------------------------- arreglos con un toque
function quickShade(p) {
  const sd = generateShade(p, { quality: 'draft' });
  return { sd, a: analyze(p, sd, null) };
}

function fix(action) {
  let p = structuredClone(state.p);
  if (action === 'grow-heat') {
    let ok = false;
    for (let i = 0; i < 40 && !ok; i++) {
      const { a } = quickShade(p);
      ok = a.clearances.every((z) => z.ok);
      if (ok) break;
      const before = p.diameter;
      p.diameter = Math.min(RANGES.diameter.max, p.diameter + 6);
      // si ya no crece, se abren las bocas de la silueta
      if (p.diameter === before) p.profile = p.profile.map((v) => Math.min(1, v + 0.05));
      p = resolve(sanitize(p)).p;
    }
    if (!ok) {
      const kit = KITS[p.kit];
      const small = kit.bulbs.find((b) => b === 'g45' || b === 'g45e14' || b === 'c37');
      if (small && small !== p.bulb) { p.bulb = small; toast('También cambié a una lámpara más chica.', 'adjust'); }
    }
    set(p, true);
    toast(ok ? `Listo: la agrandé a ${p.diameter} mm.` : 'La agrandé todo lo que entra en la impresora.', ok ? 'ok' : 'warn');
  } else if (action === 'soften') {
    let a0 = quickShade(p).a.overhang;
    for (let it = 0; it < 8; it++) {
      if (a0.pctFail <= 2 && !(a0.max > 50 && a0.pctWarn > 0.5)) break;
      if (p.relief !== 'liso') p.reliefDepth = Math.max(0.4, p.reliefDepth * 0.75);
      const q = p.profile;
      p.profile = q.map((v, i) => (i === 0 || i === 6 ? v : v * 0.6 + ((q[i - 1] + q[i + 1]) / 2) * 0.4));
      p.silhouette = 'libre';
      p = resolve(sanitize(p)).p;
      a0 = quickShade(p).a.overhang;
    }
    set(p, true);
    toast(`Suavicé la forma: el ángulo más tumbado quedó en ${n0(a0.max)}°.`, 'ok');
  } else if (action === 'petg') {
    set({ material: 'petg-trans', shadeColor: COLORS['petg-trans'][0][1] }, true);
  } else if (action === 'wide-base') {
    set({ baseDiameter: Math.min(250, p.baseDiameter + 30), baseStyle: p.baseStyle === 'cilindro' ? 'disco' : p.baseStyle }, true);
  } else if (action === 'taller') {
    const top = Math.max(...state.layout.zones.filter((z) => z.kind === 'heat').flatMap((z) => z.pts.map(([, y]) => y)));
    set({ height: Math.min(250, Math.ceil(top + 15)) }, true);
  }
}

// ---------------------------------------------------------------- sorprendeme: siempre imprimible
function surprise() {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  for (let tries = 0; tries < 14; tries++) {
    const kit = pick(['e27', 'e27', 'e14', 'puck', 'vela']);
    const sil = pick(Object.values(SILHOUETTES).filter((s) => s.pts));
    const mat = pick(Object.keys(MATERIALS));
    const raw = {
      ...state.p, name: state.p.name,
      kit, mount: pick(KITS[kit].mounts), bulb: pick(KITS[kit].bulbs),
      silhouette: sil.id, profile: sil.pts.map((v) => Math.min(1, Math.max(0.2, v + rnd(-0.08, 0.08)))), smooth: sil.smooth,
      section: Math.random() < 0.35 ? 'poligono' : 'circulo', sides: Math.round(rnd(5, 10)), twist: Math.round(rnd(-90, 90) / 5) * 5,
      relief: pick(Object.keys(RELIEFS)), reliefCount: Math.round(rnd(8, 40)), reliefDepth: rnd(1.2, 3.5), reliefTurns: Math.round(rnd(-1.2, 1.2) * 20) / 20,
      height: Math.round(rnd(130, 230)), diameter: Math.round(rnd(120, 230)), wall: pick(['vaso', '1.6', '1.6', '2.4']),
      baseStyle: pick(Object.keys(BASE_STYLES)), baseHeight: Math.round(rnd(24, 48)), baseDiameter: Math.round(rnd(140, 220)),
      material: mat, shadeColor: pick(COLORS[mat])[1], baseColor: pick(COLORS['pla-mate'])[1],
    };
    if (raw.section === 'poligono' && Math.random() < 0.5) raw.relief = 'liso';
    const { p } = resolve(sanitize(raw));
    const { a } = quickShade(p);
    if (a.checks.some((c) => c.level === 'error')) continue;
    set(p, true);
    panel.setPresetActive(null);
    toast('Uno al azar, y se puede imprimir.', 'ok');
    return;
  }
  toast('No me salió uno bueno al azar. Probá otra vez.', 'warn');
}

// ---------------------------------------------------------------- archivos
function act(name, el) {
  const p = state.p;
  if (name === 'undo' || name === 'redo') return undoRedo(name);
  if (name === 'surprise') return surprise();
  if (name === 'stl-shade') {
    const ex = shadeExportMesh(generateShade(p, { quality: 'full' }), { upsideDown: state.analysis.shade.upsideDown });
    const v = verifyMesh(ex.pos, ex.index);
    const mesh = v.ok ? v : ex;
    if (!v.ok) toast('La malla no pasó la verificación de sólido; la bajo igual para revisarla.', 'warn');
    download(stlBlob(mesh.pos, mesh.index), `${slug(p)}-pantalla.stl`);
    toast(v.ok ? `pantalla.stl listo: sólido cerrado, ${n1(v.volume / 1000)} cm³.` : 'pantalla.stl descargado.', 'ok');
    return;
  }
  if (name === 'stl-part') {
    if (!state.part) return toast('La base todavía se está calculando.', 'warn');
    download(stlBlob(state.part.pos, state.part.index), `${slug(p)}-${p.mount === 'base' ? 'base' : 'corona'}.stl`);
    return;
  }
  if (name === 'json') {
    const r = recipe(p, state.sd, state.analysis, shareLink(encode(p)));
    download(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }), `${slug(p)}-receta.json`);
    return;
  }
  if (name === 'photo') {
    const url = scene.snapshot();
    fetch(url).then((r) => r.blob()).then((b) => download(b, `${slug(p)}.png`));
    return;
  }
  if (name === 'copy-link') {
    const link = shareLink(encode(p));
    const done = () => toast('Link copiado. Quien lo abra ve esta misma lámpara.', 'ok');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(link).then(done, () => prompt('Copiá este link:', link));
    else prompt('Copiá este link:', link);
    return;
  }
  if (name === 'open-json') {
    const file = el.files?.[0];
    if (!file) return;
    if (file.size > 200000) { toast('Ese archivo es muy grande para ser una receta.', 'warn'); return; }
    file.text().then((txt) => {
      const obj = JSON.parse(txt);
      const params = obj?.parametros && typeof obj.parametros === 'object' ? obj.parametros : obj;
      set({ ...DEFAULTS, ...sanitize(params) }, true);
      toast('Receta abierta.', 'ok');
    }).catch(() => toast('No pude leer esa receta.', 'warn')).finally(() => { el.value = ''; });
  }
}

function undoRedo(dir) {
  const from = dir === 'undo' ? state.history : state.future;
  const to = dir === 'undo' ? state.future : state.history;
  if (!from.length) return;
  to.push(state.p);
  state.p = from.pop();
  state.limits = resolve(state.p).limits;
  persist();
  schedule('full');
}

// ---------------------------------------------------------------- arranque
async function boot() {
  const init = initialParams();
  const r = resolve(init.p);
  state.p = r.p;
  state.limits = r.limits;

  panel = new ControlsPanel($('[data-panel]'), {
    set,
    act,
    preset: (id) => { set(fromPreset(id), true); panel.setPresetActive(id); },
    silhouette: (id) => {
      const s = SILHOUETTES[id];
      if (s.pts) set({ silhouette: id, profile: [...s.pts], smooth: s.smooth }, true);
      else set({ silhouette: id }, true);
    },
    dragProfile: (mm, commit) => {
      const R = Math.min(125, Math.max(...mm));
      set({ silhouette: 'libre', diameter: Math.round(R * 2), profile: mm.map((v) => Math.max(0.15, v / R)) }, commit);
    },
    order: (e, a) => {
      a.href = orderUrl();
      if (state.analysis?.worst === 'error') toast('Te lo mando igual: lo que marcó el chequeo lo revisamos por WhatsApp.', 'warn');
    },
  });
  if (init.preset) panel.setPresetActive(init.preset);
  if (init.from === 'link') toast('Abriste un diseño compartido.', 'ok');

  if (!webglOk()) {
    $('[data-loader]').innerHTML = '<p>Tu navegador no puede mostrar 3D. Igual podés armar la lámpara con los controles y pedirla por WhatsApp.</p>';
    regenerateNoScene();
  } else {
    const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || matchMedia('(max-width: 760px)').matches;
    scene = new StudioScene($('[data-stage]'), { lowPower });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && init.from !== 'local') {
      scene.setView({ spin: false });
    }
    regenerate('full');
  }

  try {
    await initManifold(() => wasmUrl);
    state.partKey = '';
    regenerate('full');
  } catch (err) {
    console.error(err);
    toast('No cargó el motor de la base. La pantalla se puede diseñar igual.', 'warn', 8000);
  }
  $('[data-loader]').classList.add('is-done');

  // vistas
  for (const b of document.querySelectorAll('[data-view]')) {
    b.addEventListener('click', () => {
      const key = b.dataset.view;
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on);
      const patch = { [key]: on };
      if (key === 'xray' && on) { patch.overhang = false; document.querySelector('[data-view="overhang"]').setAttribute('aria-pressed', 'false'); }
      if (key === 'overhang' && on) { patch.xray = false; document.querySelector('[data-view="xray"]').setAttribute('aria-pressed', 'false'); }
      scene.setView(patch);
      $('[data-legend]').hidden = !scene.view.overhang;
      if (key === 'bed') {
        if (on) scene.setBed(state.p, state.sd, state.part, shadeExportMesh(state.sd, { upsideDown: state.analysis.shade.upsideDown }));
        scene.frame(state.p, state.sd, { force: true });
      }
      if (key === 'night') scene.updateLight(state.p, state.analysis);
    });
  }
  for (const b of document.querySelectorAll('[data-cam]')) b.addEventListener('click', () => scene.setCamera(b.dataset.cam));
  const hudT = $('[data-hud-toggle]');
  hudT.addEventListener('click', () => {
    const open = hudT.getAttribute('aria-expanded') !== 'true';
    hudT.setAttribute('aria-expanded', open);
    $('[data-hud-body]').hidden = !open;
  });
  $('[data-checks]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fix]');
    if (b) fix(b.dataset.fix);
  });
  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input[type=text], input[type=number]')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); undoRedo(e.shiftKey ? 'redo' : 'undo'); }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); undoRedo('redo'); }
  });
  window.addEventListener('hashchange', () => {
    const m = location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/);
    const p = m && decode(m[1]);
    if (p && JSON.stringify(p) !== JSON.stringify(state.p)) { set(p, true); toast('Abriste un diseño compartido.', 'ok'); }
  });
  // para las pruebas automáticas: /lampara/?debug expone el estado
  if (new URLSearchParams(location.search).has('debug')) window.__taller = { state, scene, set, fix };
  // si la pestaña se cierra o se recarga, se libera la memoria de la GPU
  window.addEventListener('pagehide', () => scene?.dispose());
}

function regenerateNoScene() {
  const sd = generateShade(state.p);
  state.sd = sd;
  state.analysis = analyze(state.p, sd, null);
  state.layout = state.analysis.layout;
  updatePanel();
  updateHud();
}

boot();
