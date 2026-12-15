// Panel lateral: todos los controles, la telemetría de impresión y el pedido.
// Se arma una sola vez; update() solo cambia valores, límites y lo que se ve según el diseño.
import { KITS, BULBS, MATERIALS, WALLS, COLORS, LIGHT_TEMPS, PRINTER } from '../config/hardwareSpecs.js';
import { SILHOUETTES, RELIEFS, BASE_STYLES, PRESETS } from '../config/presets.js';
import { RANGES } from '../core/params.js';
import { makeReliefFn } from '../geometry/shapeMath.js';
import { fmtTime } from '../analysis/printAnalysis.js';
import { ProfileEditor, silhouetteIcon } from './profileEditor.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = (x) => Math.round(x).toLocaleString('es-UY');
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-UY');
const fmt = (key, v) => (RANGES[key]?.step < 1 ? n1(v) : n0(v));

/** Mini ícono pixelado del relieve, dibujado con la misma función que la malla. */
function reliefIcon(id) {
  const c = document.createElement('canvas');
  const S = 20;
  c.width = c.height = S;
  const g = c.getContext('2d');
  const counts = { acanalado: 5, espiral: 5, ondas: 5, anillos: 4, rombos: 3, panal: 4, liso: 1 };
  const fn = makeReliefFn(id, counts[id], id === 'ondas' ? 0.8 : 0.35);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const w = fn(1 - y / S, (x / S) * Math.PI * 2, ((1 - y / S) * Math.PI * 2) / counts[id] * 1.2);
      const v = Math.round(70 + 150 * w);
      g.fillStyle = `rgb(${v + 30},${v + 10},${Math.round(v * 0.55)})`;
      g.fillRect(x, y, 1, 1);
    }
  }
  return c.toDataURL();
}

function slider(key, label, { hint = null, unit } = {}) {
  const r = RANGES[key];
  return `<div class="field" data-range="${key}">
    <div class="field__row"><label for="in-${key}">${label}</label>
      <span class="num"><input type="number" id="num-${key}" inputmode="decimal" min="${r.min}" max="${r.max}" step="${r.step}" aria-label="${label} en ${unit ?? r.unit}"><i>${unit ?? r.unit}</i></span></div>
    <input type="range" id="in-${key}" min="${r.min}" max="${r.max}" step="${r.step}">
    ${hint !== null ? `<p class="hint" data-hint="${key}">${hint}</p>` : ''}
  </div>`;
}

const seg = (key, label, items, cls = '') => `<div class="field" data-seg-wrap="${key}">
  <p class="field__label" id="lb-${key}">${label}</p>
  <div class="seg ${cls}" role="radiogroup" aria-labelledby="lb-${key}" data-seg="${key}">
    ${items.map(([v, t, sub]) => `<button type="button" role="radio" data-val="${esc(v)}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}
  </div></div>`;

export class ControlsPanel {
  constructor(root, actions) {
    this.root = root;
    this.a = actions;
    this.lists = {};
    root.innerHTML = this.template();
    this.$ = (s) => root.querySelector(s);
    this.$$ = (s) => [...root.querySelectorAll(s)];
    this.bind();
    this.editor = new ProfileEditor(this.$('[data-profile]'), {
      onDrag: (mm, commit) => this.a.dragProfile(mm, commit),
    });
  }

  template() {
    const kits = Object.values(KITS);
    return `
    <div class="panel__head">
      <div class="presets" role="list" aria-label="Diseños para arrancar">
        ${PRESETS.map((pr) => `<button type="button" role="listitem" class="preset" data-preset="${pr.id}">${esc(pr.name)}</button>`).join('')}
        <button type="button" class="preset preset--dice" data-act="surprise" title="Un diseño al azar que se puede imprimir">Sorprendeme</button>
      </div>
      <div class="namebar">
        <label class="sr-only" for="in-name">Nombre de tu lámpara</label>
        <input id="in-name" type="text" maxlength="40" placeholder="Ponele nombre a tu lámpara" autocomplete="off">
        <button type="button" class="icon-btn" data-act="undo" aria-label="Deshacer" title="Deshacer (Ctrl+Z)"><svg viewBox="0 0 16 16" class="pix"><path d="M3 4h1v1h1v1h6v1h1v1h1v4h-1v1h-1v-1h1v-4h-1v-1h-6v1h-1v1h-1v-1h-1v-1h-1v-1h1v-1h1z"/></svg></button>
        <button type="button" class="icon-btn" data-act="redo" aria-label="Rehacer" title="Rehacer (Ctrl+Shift+Z)"><svg viewBox="0 0 16 16" class="pix" style="transform:scaleX(-1)"><path d="M3 4h1v1h1v1h6v1h1v1h1v4h-1v1h-1v-1h1v-4h-1v-1h-6v1h-1v1h-1v-1h-1v-1h-1v-1h1v-1h1z"/></svg></button>
      </div>
    </div>

    <div class="panel__scroll">
      <details class="sec" open>
        <summary><b>1</b> La luz</summary>
        <div class="sec__body">
          <div class="field">
            <p class="field__label" id="lb-kit">Qué va adentro</p>
            <div class="kits" role="radiogroup" aria-labelledby="lb-kit" data-seg="kit">
              ${kits.map((k) => `<button type="button" role="radio" data-val="${k.id}"><b>${k.name}</b><small>${k.tag}</small></button>`).join('')}
            </div>
          </div>
          <div data-list="bulb"></div>
          ${seg('mount', 'Cómo va', [['base', 'De mesa'], ['colgante', 'Colgante']])}
          <details class="shopping"><summary>Qué comprar aparte</summary><ul data-shopping></ul><p class="hint" data-safety></p></details>
        </div>
      </details>

      <details class="sec" open>
        <summary><b>2</b> Silueta</summary>
        <div class="sec__body">
          <div class="tiles tiles--sil" role="radiogroup" aria-label="Silueta" data-seg="silhouette">
            ${Object.values(SILHOUETTES).map((s) => `<button type="button" role="radio" data-val="${s.id}">${s.pts ? silhouetteIcon(s.pts, s.smooth) : '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M8 40h24M14 40c-6-8 2-14-2-22s6-12 8-14M26 40c6-8-2-14 2-22s-6-12-8-14" fill="none" stroke-width="3"/></svg>'}<span>${s.name}</span></button>`).join('')}
          </div>
          <div class="prof-wrap">
            <div data-profile></div>
            <div class="prof-side">
              <p class="hint">Arrastrá los puntos. Adentro ves la lámpara y, en dorado, la distancia que la pared tiene que respetar.</p>
              ${seg('smooth', 'Curva', [['true', 'Suave'], ['false', 'Recta']], 'seg--small')}
            </div>
          </div>
          ${seg('section', 'Sección', [['circulo', 'Redonda'], ['poligono', 'Con caras']])}
          <div data-when="poligono">
            ${slider('sides', 'Caras', { unit: '' })}
            ${slider('twist', 'Giro', { hint: 'Cuánto gira de abajo hacia arriba.' })}
          </div>
        </div>
      </details>

      <details class="sec" open>
        <summary><b>3</b> Relieve</summary>
        <div class="sec__body">
          <div class="tiles tiles--rel" role="radiogroup" aria-label="Relieve" data-seg="relief">
            ${Object.values(RELIEFS).map((r) => `<button type="button" role="radio" data-val="${r.id}"><img class="pix" src="${reliefIcon(r.id)}" alt="" width="40" height="40"><span>${r.name}</span></button>`).join('')}
          </div>
          <div data-when="relieve">
            <div data-label-for="reliefCount">${slider('reliefCount', 'Canales', { unit: '', hint: '' })}</div>
            ${slider('reliefDepth', 'Profundidad', { hint: '' })}
            <div data-when="turns">${slider('reliefTurns', 'Vueltas', { unit: '' })}</div>
          </div>
        </div>
      </details>

      <details class="sec" open>
        <summary><b>4</b> Medidas</summary>
        <div class="sec__body">
          ${slider('height', 'Alto de la pantalla')}
          ${slider('diameter', 'Diámetro máximo')}
          ${seg('wall', 'Pared', Object.values(WALLS).map((w) => [w.id, w.label, w.vase ? 'modo vaso' : `${Math.round(w.t / 0.4)} líneas`]))}
          <p class="hint" data-wall-hint></p>
        </div>
      </details>

      <details class="sec" open data-sec="base">
        <summary><b>5</b> <span data-base-title>Base</span></summary>
        <div class="sec__body">
          <div data-when="base">
            <div class="tiles tiles--base" role="radiogroup" aria-label="Forma de la base" data-seg="baseStyle">
              ${Object.values(BASE_STYLES).map((b) => `<button type="button" role="radio" data-val="${b.id}">${baseIcon(b.id)}<span>${b.name}</span></button>`).join('')}
            </div>
            ${slider('baseHeight', 'Alto de la base')}
            <div data-when="base-wide">${slider('baseDiameter', 'Ancho de la base')}</div>
          </div>
          <p class="hint" data-when="colgante">La corona se apoya en el borde de arriba y se aprieta con el anillo del portalámparas. Tiene rayos para que salga el calor.</p>
          <div class="field">
            <p class="field__label" data-basecolor-label>Color de la base</p>
            <div class="swatches" role="radiogroup" aria-label="Color de la base" data-swatches="baseColor"></div>
          </div>
        </div>
      </details>

      <details class="sec" open>
        <summary><b>6</b> Material y color</summary>
        <div class="sec__body">
          ${seg('material', 'Filamento', Object.values(MATERIALS).map((m) => [m.id, m.name.replace(' ', '<br>')]), 'seg--4')}
          <div class="field">
            <p class="field__label">Color de la pantalla <span class="chip" data-light-level></span></p>
            <div class="swatches" role="radiogroup" aria-label="Color de la pantalla" data-swatches="shadeColor"></div>
            <p class="hint">Colores de referencia: el tono final depende de las bobinas que tenga.</p>
          </div>
        </div>
      </details>

      <details class="sec" open>
        <summary><b>7</b> Prendela</summary>
        <div class="sec__body">
          <div class="field field--inline">
            <p class="field__label">Luz</p>
            <button type="button" class="switch" role="switch" data-toggle="lightOn"><span></span><b>Prendida</b></button>
          </div>
          ${seg('lightTemp', 'Color de la luz', LIGHT_TEMPS.map((t) => [String(t.k), t.name, `${t.k} K`]))}
          ${slider('lightPower', 'Intensidad')}
        </div>
      </details>

      <details class="sec" data-sec="files">
        <summary><b>8</b> Archivos</summary>
        <div class="sec__body files">
          <p class="hint">Los mismos archivos que uso yo para imprimirla, en milímetros y ya orientados para la cama.</p>
          <button type="button" class="btn btn--ghost" data-act="stl-shade">Descargar pantalla.stl</button>
          <button type="button" class="btn btn--ghost" data-act="stl-part" data-part-label>Descargar base.stl</button>
          <button type="button" class="btn btn--ghost" data-act="json">Descargar la receta (JSON)</button>
          <button type="button" class="btn btn--ghost" data-act="photo">Descargar una foto</button>
          <label class="btn btn--ghost file-in">Abrir una receta<input type="file" accept="application/json,.json" data-act="open-json" hidden></label>
        </div>
      </details>
    </div>

    <div class="panel__foot">
      <div class="totals" aria-live="polite">
        <span><b data-t="grams">0</b><i>g</i></span>
        <span><b data-t="time">0</b><i>de impresora</i></span>
        <span><b data-t="height">0</b><i>mm de alto</i></span>
      </div>
      <a class="btn btn--order" data-act="order" href="#" target="_blank" rel="noopener">
        <svg viewBox="0 0 12 12" class="pix" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M3 0h6v1h1v1h1v1h1v6h-1v1h-1v1h-1v1H4v-1H2v1H0v-2h1V8H0V3h1V2h1V1h1zm0 3v2h1v1h1v1h1v1h2V7H7V6H6V5H5V3z"/></svg>
        <span>Pedir esta lámpara por WhatsApp</span>
      </a>
      <button type="button" class="link-btn" data-act="copy-link">Copiar el link de este diseño</button>
      <p class="foot-note">Te paso precio y fecha antes de empezar, sin compromiso.</p>
    </div>`;
  }

  bind() {
    const root = this.root;
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button, a');
      if (!b || !root.contains(b)) return;
      const segEl = b.closest('[data-seg]');
      if (segEl && b.dataset.val !== undefined) {
        const key = segEl.dataset.seg;
        let v = b.dataset.val;
        if (key === 'lightTemp') v = Number(v);
        if (key === 'smooth') v = v === 'true';
        if (key === 'silhouette') { this.a.silhouette(v); return; }
        this.a.set({ [key]: v }, true);
        return;
      }
      const sw = b.closest('[data-swatches]');
      if (sw && b.dataset.hex) { this.a.set({ [sw.dataset.swatches]: b.dataset.hex }, true); return; }
      if (b.dataset.preset) { this.a.preset(b.dataset.preset); return; }
      if (b.dataset.toggle) { this.a.set({ [b.dataset.toggle]: b.getAttribute('aria-checked') !== 'true' }, true); return; }
      if (b.dataset.act) {
        if (b.dataset.act === 'order') { this.a.order(e, b); return; }
        e.preventDefault();
        this.a.act(b.dataset.act, b);
      }
    });
    // flechas dentro de un grupo de opciones (patrón radiogroup)
    root.addEventListener('keydown', (e) => {
      const g = e.target.closest('[role="radiogroup"]');
      if (!g || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      const items = [...g.querySelectorAll('[role="radio"]')];
      const i = items.indexOf(e.target);
      if (i < 0) return;
      e.preventDefault();
      const next = items[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length];
      next.focus();
      next.click();
    });
    for (const f of this.$$('[data-range]')) {
      const key = f.dataset.range;
      const range = f.querySelector('input[type=range]');
      const num = f.querySelector('input[type=number]');
      range.addEventListener('input', () => { num.value = fmtIn(key, range.value); this.a.set({ [key]: Number(range.value) }, false); });
      range.addEventListener('change', () => this.a.set({ [key]: Number(range.value) }, true));
      num.addEventListener('change', () => {
        const v = parseFloat(String(num.value).replace(',', '.'));
        if (Number.isFinite(v)) this.a.set({ [key]: v }, true); else this.update(this.p, this.ctx);
      });
    }
    const name = this.$('#in-name');
    name.addEventListener('input', () => this.a.set({ name: name.value }, false, { quiet: true }));
    name.addEventListener('change', () => this.a.set({ name: name.value }, true, { quiet: true }));
    this.$('[data-act="open-json"]').addEventListener('change', (e) => this.a.act('open-json', e.target));
  }

  renderList(key, items, current, render) {
    const sig = items.map((x) => x[0]).join('|');
    if (this.lists[key] !== sig) {
      this.lists[key] = sig;
      return render(true);
    }
    return render(false);
  }

  update(p, ctx) {
    this.p = p; this.ctx = ctx;
    const { limits, analysis, layout } = ctx;
    const kit = KITS[p.kit];
    // opciones simples
    for (const segEl of this.$$('[data-seg]')) {
      const key = segEl.dataset.seg;
      const cur = String(p[key]);
      for (const b of segEl.querySelectorAll('[role="radio"]')) {
        const on = b.dataset.val === cur;
        b.setAttribute('aria-checked', on);
        b.tabIndex = on ? 0 : -1;
        if (key === 'mount') b.disabled = !kit.mounts.includes(b.dataset.val);
      }
    }
    // lámparas del kit
    const bulbs = kit.bulbs.map((id) => BULBS[id]);
    const bl = this.$('[data-list="bulb"]');
    if (this.lists.bulb !== p.kit) {
      this.lists.bulb = p.kit;
      bl.innerHTML = bulbs.length > 1 ? seg('bulb', 'Lámpara LED', bulbs.map((b) => [b.id, b.name.replace(' LED', ''), `${b.watts} W · Ø${b.d}`])) : `<p class="hint">${esc(bulbs[0].name)}: ${kit.type === 'puck' ? 'se enchufa a un cargador USB.' : 'funciona a pila, sin cables.'}</p>`;
    }
    for (const b of bl.querySelectorAll('[role="radio"]')) { const on = b.dataset.val === p.bulb; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
    this.$('[data-shopping]').innerHTML = kit.shopping.map((s) => `<li>${esc(s)}</li>`).join('');
    this.$('[data-safety]').textContent = kit.type === 'socket'
      ? 'Es de 220 V: si no sabés armarla, que la conecte un electricista. Siempre lámpara LED: las incandescentes y halógenas calientan demasiado para el plástico.'
      : 'Es de bajo voltaje: no tiene riesgo eléctrico.';

    // sliders con sus límites del momento
    const dyn = {
      reliefCount: { max: limits.reliefCountMax },
      reliefDepth: { max: limits.reliefDepthMax },
      baseHeight: { min: limits.baseHeightMin },
      baseDiameter: { min: limits.baseDiameterMin },
      diameter: { min: limits.diameterMin },
    };
    for (const f of this.$$('[data-range]')) {
      const key = f.dataset.range;
      const r = { ...RANGES[key], ...(dyn[key] || {}) };
      const range = f.querySelector('input[type=range]');
      const num = f.querySelector('input[type=number]');
      range.min = r.min; range.max = Math.max(r.min, r.max);
      num.min = r.min; num.max = Math.max(r.min, r.max);
      if (document.activeElement !== range) range.value = p[key];
      if (document.activeElement !== num) num.value = fmtIn(key, p[key]);
      range.style.setProperty('--fill', `${((p[key] - r.min) / (Math.max(r.min + 1e-6, r.max) - r.min)) * 100}%`);
    }
    const rel = RELIEFS[p.relief];
    const cl = this.$('[data-range="reliefCount"] label');
    if (rel.count) cl.textContent = rel.count;
    const tl = this.$('[data-range="reliefTurns"] label');
    if (rel.turns) tl.textContent = rel.turns;
    this.$('[data-hint="reliefDepth"]').textContent = `Hasta ${n1(limits.reliefDepthMax)} mm con esta pared y esta cantidad; más hondo la pared se pliega.`;
    this.$('[data-hint="reliefCount"]').textContent = `Hasta ${limits.reliefCountMax}: más juntos, la boquilla de ${n1(PRINTER.nozzle)} mm no los marca.`;
    this.$('[data-wall-hint]').textContent = WALLS[p.wall].hint;

    // lo que se ve según el diseño
    const show = (sel, on) => this.$$(sel).forEach((x) => { x.hidden = !on; });
    show('[data-when="poligono"]', p.section === 'poligono');
    show('[data-when="relieve"]', p.relief !== 'liso');
    show('[data-when="turns"]', !!rel.turns);
    show('[data-when="base"]', p.mount === 'base');
    show('[data-when="base-wide"]', p.mount === 'base' && p.baseStyle !== 'cilindro');
    show('[data-when="colgante"]', p.mount === 'colgante');
    this.$('[data-base-title]').textContent = p.mount === 'base' ? 'Base' : 'Corona';
    this.$('[data-basecolor-label]').textContent = p.mount === 'base' ? 'Color de la base (PLA)' : 'Color de la corona (PLA)';
    this.$('[data-part-label]').textContent = p.mount === 'base' ? 'Descargar base.stl' : 'Descargar corona.stl';
    const tg = this.$('[data-toggle="lightOn"]');
    tg.setAttribute('aria-checked', p.lightOn);
    tg.querySelector('b').textContent = p.lightOn ? 'Prendida' : 'Apagada';

    // colores
    const swatch = (key, palette, cur) => {
      const host = this.$(`[data-swatches="${key}"]`);
      const sig = palette.map((c) => c[1]).join();
      if (host.dataset.sig !== sig) {
        host.dataset.sig = sig;
        host.innerHTML = palette.map(([nm, hex]) => `<button type="button" role="radio" data-hex="${hex}" style="--c:${hex}" title="${esc(nm)}" aria-label="${esc(nm)}"></button>`).join('');
      }
      for (const b of host.children) { const on = b.dataset.hex.toUpperCase() === cur.toUpperCase(); b.setAttribute('aria-checked', on); }
    };
    swatch('shadeColor', COLORS[p.material], p.shadeColor);
    swatch('baseColor', COLORS['pla-mate'], p.baseColor);
    const ll = this.$('[data-light-level]');
    ll.textContent = analysis ? `luz ${analysis.lightLevel}` : '';
    ll.dataset.level = analysis?.lightLevel || '';

    const nm = this.$('#in-name');
    if (document.activeElement !== nm) nm.value = p.name;
    this.$('[data-act="undo"]').disabled = !ctx.canUndo;
    this.$('[data-act="redo"]').disabled = !ctx.canRedo;

    if (layout) this.editor.update(p, layout, analysis?.zoneStatus);
    if (analysis) {
      this.$('[data-t="grams"]').textContent = n0(analysis.total.grams);
      this.$('[data-t="time"]').textContent = fmtTime(analysis.total.seconds);
      this.$('[data-t="height"]').textContent = n0(analysis.totalHeight);
    }
    const order = this.$('[data-act="order"]');
    if (ctx.orderUrl) order.href = ctx.orderUrl;
  }

  setPresetActive(id) {
    this.$$('[data-preset]').forEach((b) => b.classList.toggle('is-on', b.dataset.preset === id));
  }
}

function fmtIn(key, v) {
  const r = RANGES[key];
  return r.step < 1 ? (Math.round(v * 100) / 100).toString() : String(Math.round(v));
}

function baseIcon(id) {
  const shapes = {
    templo: '<path d="M6 40h28v-8H6zM10 32h20v-8H10zM14 24h12v-8H14z"/>',
    disco: '<path d="M5 40h30v-14H5z"/>',
    cono: '<path d="M4 40h32l-8-16H12z"/>',
    cupula: '<path d="M4 40h32c0-10-6-16-11-16h-10C10 24 4 30 4 40z"/>',
    cilindro: '<path d="M11 40h18V18H11z"/>',
  };
  return `<svg viewBox="0 0 40 44" aria-hidden="true">${shapes[id]}</svg>`;
}

export { fmt };
