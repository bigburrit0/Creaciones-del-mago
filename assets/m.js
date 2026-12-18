/* Métricas propias de Creaciones del Mago.
 * Cuenta visitas y algunos clics y los manda a una planilla de Google privada (ver fuente/metricas/LEEME.md).
 * No usa cookies, no guarda IP, nombre ni nada que identifique a la persona: solo la página, de dónde llegó,
 * el tipo de pantalla y un número al azar que dura lo que dura la visita (30 minutos sin actividad).
 * Para no contar tus propias visitas, abrí una vez la web con ?nocontar (y ?contar para volver a contar). */
(function () {
  'use strict';
  // Dirección del receptor (Apps Script, "Implementar > Aplicación web"). Vacío = no manda nada.
  var ENDPOINT = '';
  var HOSTS = ['creacionesdelmago.com', 'www.creacionesdelmago.com'];

  var w = window, d = document, n = navigator, ls, loc = location;
  try { ls = w.localStorage; ls.getItem('x'); } catch (e) { ls = null; }
  function get(k) { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } }
  function set(k, v) { try { if (ls) ls.setItem(k, v); } catch (e) {} }

  var q = loc.search;
  if (/[?&]nocontar\b/.test(q)) set('mago-nocontar', '1');
  if (/[?&]contar\b/.test(q)) { try { ls && ls.removeItem('mago-nocontar'); } catch (e) {} }

  if (!ENDPOINT || HOSTS.indexOf(loc.hostname) < 0) return;
  if (get('mago-nocontar') === '1') return;
  if (n.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|telegram/i.test(n.userAgent || '')) return;

  // ------------------------------------------------------------ the visit
  function rid() {
    var a = new Uint8Array(8), s = '';
    (w.crypto || w.msCrypto).getRandomValues(a);
    for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16);
    return s;
  }
  var now = Date.now(), entry = 0, sid, newVisitor = get('mago-v') ? 'recurrente' : 'nuevo';
  var last = +(get('mago-st') || 0);
  sid = get('mago-s');
  if (!sid || !/^[a-f0-9]{16}$/.test(sid) || now - last > 30 * 60 * 1000) { sid = rid(); entry = 1; set('mago-s', sid); }
  else newVisitor = get('mago-sv') || newVisitor;
  if (entry) set('mago-sv', newVisitor);
  set('mago-st', String(now));
  set('mago-v', '1');

  function param(k) { var m = q.match(new RegExp('[?&]' + k + '=([^&#]*)')); try { return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : ''; } catch (e) { return ''; } }
  var ref = '';
  try { ref = d.referrer ? new URL(d.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
  if (HOSTS.indexOf(ref) >= 0 || ref === 'creacionesdelmago.com') ref = '';
  var src = param('utm_source'), med = param('utm_medium'), cmp = param('utm_campaign');
  if (!src && /[?&]fbclid=/.test(q)) src = 'facebook';
  if (!src && /[?&]gclid=/.test(q)) { src = 'google'; med = med || 'cpc'; }
  var sw = Math.min(screen.width || 0, screen.height || 0) || w.innerWidth;
  var dev = sw < 600 ? 'movil' : sw < 1024 ? 'tablet' : 'escritorio';
  var base = {
    v: 1, s: sid, p: loc.pathname.slice(0, 120), dv: dev, vi: newVisitor,
    l: (n.language || '').slice(0, 5)
  };

  function send(t, name, detail, extra) {
    var o = {}, k;
    for (k in base) o[k] = base[k];
    o.t = t; if (name) o.n = name; if (detail) o.d = String(detail).slice(0, 80);
    if (extra) for (k in extra) o[k] = extra[k];
    var body = JSON.stringify(o);
    try {
      if (n.sendBeacon && n.sendBeacon(ENDPOINT, new Blob([body], { type: 'text/plain' }))) return;
    } catch (e) {}
    try { fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: body }); } catch (e) {}
  }
  var once = {};
  function sendOnce(name, detail) { var k = name + '|' + detail; if (once[k]) return; once[k] = 1; send('evento', name, detail); }

  send('vista', '', '', { e: entry, r: ref, us: src.slice(0, 40), um: med.slice(0, 40), uc: cmp.slice(0, 60) });

  // ------------------------------------------------------------ clicks
  function txt(el) { return (el && (el.getAttribute('data-name') || el.textContent) || '').replace(/\s+/g, ' ').trim().slice(0, 60); }
  d.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t) return;
    var el;
    if ((el = t.closest('.pick, [data-peek-pick]'))) {
      var item = el.closest('.item'), name;
      if (item) name = item.getAttribute('data-name');
      else { var pn = d.querySelector('[data-peek-name]'); name = pn && pn.textContent; }
      var adding = /lo quiero/i.test(el.textContent || '');
      send('evento', adding ? 'lo_quiero' : 'saco', (name || '').slice(0, 60));
      return;
    }
    if ((el = t.closest('.item .shot'))) { send('evento', 'ver_producto', txt(el.closest('.item'))); return; }
    if ((el = t.closest('.shelf-tab'))) { send('evento', 'categoria', (el.getAttribute('aria-label') || '').split(',')[0]); return; }
    if ((el = t.closest('.shelf__all'))) { var sh = el.closest('.shelf'); send('evento', 'ver_todo', sh ? sh.getAttribute('data-name') : ''); return; }
    if ((el = t.closest('[data-act]'))) {
      var act = el.getAttribute('data-act');
      if (/^(surprise|stl-shade|stl-part|json|photo|copy-link|open-json|whatsapp)$/.test(act)) send('evento', 'lampara', act);
      return;
    }
    if ((el = t.closest('a[href]'))) {
      var h = el.getAttribute('href') || '';
      if (/wa\.me|whatsapp\.com/i.test(h)) {
        var cnt = (h.match(/%0A-%20|%0A-\s|\n-\s/g) || []).length;
        var where = el.hasAttribute('data-wa-order') ? (cnt ? 'pedido ' + cnt + (cnt === 1 ? ' cosa' : ' cosas') : 'pedido vacío')
          : (el.closest('[id]') ? '#' + el.closest('[id]').id : 'página');
        send('evento', 'whatsapp', where);
      } else if (/instagram\.com/i.test(h)) send('evento', 'instagram', '');
      else if (el.hasAttribute('download')) send('evento', 'descarga', (el.getAttribute('download') || '').replace(/^.*-/, '').slice(0, 40));
      else if (/^https?:/i.test(h) && el.hostname && HOSTS.indexOf(el.hostname) < 0) send('evento', 'sale_a', el.hostname.replace(/^www\./, ''));
    }
  }, true);

  // ------------------------------------------------------------ categories seen
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { sendOnce('ver_categoria', e.target.getAttribute('data-name') || e.target.id); io.unobserve(e.target); } });
    }, { threshold: 0.35 });
    d.addEventListener('DOMContentLoaded', function () { d.querySelectorAll('.shelf[data-name]').forEach(function (s) { io.observe(s); }); });
    if (d.readyState !== 'loading') d.querySelectorAll('.shelf[data-name]').forEach(function (s) { io.observe(s); });
  }

  // ------------------------------------------------------------ how much was read
  var maxScroll = 0, shown = Date.now(), visible = 0, sentRead = false;
  function onScroll() {
    var h = d.documentElement, max = (h.scrollHeight - w.innerHeight) || 1;
    var pct = Math.min(100, Math.round(((w.scrollY || h.scrollTop) / max) * 100));
    if (pct > maxScroll) maxScroll = pct;
  }
  w.addEventListener('scroll', onScroll, { passive: true });
  function read() {
    if (sentRead) return;
    visible += Date.now() - shown;
    var s = visible / 1000;
    if (s < 3) return;
    sentRead = true;
    var sb = maxScroll >= 90 ? '90-100%' : maxScroll >= 50 ? '50-89%' : maxScroll >= 25 ? '25-49%' : '0-24%';
    var tb = s < 15 ? '<15s' : s < 60 ? '15-60s' : s < 180 ? '1-3min' : '3min+';
    send('evento', 'lectura', sb + ' · ' + tb);
  }
  d.addEventListener('visibilitychange', function () {
    if (d.visibilityState === 'hidden') read();
    else { shown = Date.now(); set('mago-st', String(Date.now())); }
  });
  w.addEventListener('pagehide', read);
})();
