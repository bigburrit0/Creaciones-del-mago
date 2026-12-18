/**
 * Receptor de métricas de creacionesdelmago.com (Apps Script ligado a la planilla).
 *
 * Seguridad, a propósito:
 * - Solo puede tocar ESTA planilla (permiso spreadsheets.currentonly en appsscript.json):
 *   no ve tu Drive, tu Gmail ni nada más, aunque alguien abuse de la dirección pública.
 * - La dirección pública solo agrega filas. No hay nada para leer, borrar ni cambiar desde afuera:
 *   doGet contesta "ok" y nada más.
 * - Todo lo que llega se revisa contra una lista de valores permitidos, se recorta y se guarda como texto
 *   (nunca como fórmula). Hay topes por minuto, por día y por visita para que no la puedan llenar de basura.
 * - La planilla queda privada: no la compartas. Claude la lee con tu permiso desde el conector de Google Drive.
 */

var TZ = 'America/Montevideo';
var HOJA_EVENTOS = 'eventos';
var HOJA_RESUMEN = 'resumen';
var COLUMNAS = ['fecha', 'hora', 'tipo', 'nombre', 'detalle', 'pagina', 'origen', 'medio', 'campana',
                'dispositivo', 'visitante', 'sesion', 'entrada', 'idioma'];
var EVENTOS_OK = ['lo_quiero', 'saco', 'ver_producto', 'categoria', 'ver_todo', 'ver_categoria', 'whatsapp',
                  'instagram', 'descarga', 'sale_a', 'lampara', 'lectura'];
var DISPOSITIVOS = ['movil', 'tablet', 'escritorio'];
var TOPE_MINUTO = 150;      // filas por minuto, entre todas las visitas
var TOPE_DIA = 25000;       // filas por día
var TOPE_SESION = 300;      // filas por visita
var DIAS_GUARDADOS = 400;   // los eventos más viejos se borran solos (el resumen mensual queda)
var CADA_MIN_RESUMEN = 20;  // cada cuánto se rehace la hoja "resumen"

// ------------------------------------------------------------------ dirección pública
function doPost(e) {
  try { recibir_(e); } catch (err) { console.warn(err && err.message); }
  return ContentService.createTextOutput('ok');
}
function doGet() { return ContentService.createTextOutput('ok'); }

function recibir_(e) {
  var body = e && e.postData && e.postData.contents;
  if (!body || body.length > 1500) return;
  var o;
  try { o = JSON.parse(body); } catch (err) { return; }
  if (!o || typeof o !== 'object' || o.v !== 1) return;

  var tipo = o.t === 'vista' ? 'vista' : o.t === 'evento' ? 'evento' : '';
  if (!tipo) return;
  var sesion = /^[a-f0-9]{16}$/.test(o.s) ? o.s : '';
  if (!sesion) return;
  var pagina = typeof o.p === 'string' && /^\/[\w\-\/.%~]{0,119}$/.test(o.p) ? o.p : '';
  if (!pagina) return;
  var nombre = '';
  if (tipo === 'evento') {
    nombre = EVENTOS_OK.indexOf(o.n) >= 0 ? o.n : '';
    if (!nombre) return;
  }
  var ahora = new Date();
  var fecha = Utilities.formatDate(ahora, TZ, 'yyyy-MM-dd');

  var cache = CacheService.getScriptCache();
  var kMin = 'm' + Math.floor(ahora.getTime() / 60000), kDia = 'd' + fecha, kSes = 's' + sesion;
  var c = cache.getAll([kMin, kDia, kSes]);
  var nMin = +(c[kMin] || 0), nDia = +(c[kDia] || 0), nSes = +(c[kSes] || 0);
  if (nMin >= TOPE_MINUTO || nDia >= TOPE_DIA || nSes >= TOPE_SESION) return;

  var origen = '', medio = '', campana = '';
  if (tipo === 'vista' && o.e === 1) {
    origen = texto_(o.us, 40).toLowerCase() || dominio_(o.r) || 'directo';
    medio = texto_(o.um, 40).toLowerCase() || (o.us ? '' : dominio_(o.r) ? 'referido' : '');
    campana = texto_(o.uc, 60);
  }
  var fila = [
    fecha,
    Utilities.formatDate(ahora, TZ, 'HH:mm'),
    tipo,
    nombre,
    texto_(o.d, 80),
    pagina,
    origen, medio, campana,
    DISPOSITIVOS.indexOf(o.dv) >= 0 ? o.dv : '',
    o.vi === 'recurrente' ? 'recurrente' : 'nuevo',
    sesion,
    tipo === 'vista' && o.e === 1 ? 1 : 0,
    typeof o.l === 'string' && /^[a-zA-Z]{2}(-[a-zA-Z]{2})?$/.test(o.l) ? o.l.slice(0, 2).toLowerCase() : ''
  ];

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    var hoja = hoja_(HOJA_EVENTOS);
    hoja.getRange(hoja.getLastRow() + 1, 1, 1, fila.length).setNumberFormat('@').setValues([fila]);
    cache.put(kMin, String(nMin + 1), 120);
    cache.put(kDia, String(nDia + 1), 21600);
    cache.put(kSes, String(nSes + 1), 21600);
  } finally {
    lock.releaseLock();
  }

  if (!cache.get('resumen')) {
    cache.put('resumen', '1', CADA_MIN_RESUMEN * 60);
    actualizarResumen();
  }
}

// Texto libre: sin caracteres de control, recortado y que nunca empiece como una fórmula.
function texto_(v, max) {
  if (typeof v !== 'string') return '';
  var s = v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@']/.test(s)) s = '’' + s;
  return s;
}
function dominio_(v) {
  if (typeof v !== 'string') return '';
  var s = v.toLowerCase().slice(0, 80);
  return /^[a-z0-9]([a-z0-9\-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9\-]*[a-z0-9])?)+$/.test(s) ? s : '';
}
function hoja_(nombre) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var h = ss.getSheetByName(nombre);
  if (!h) {
    h = ss.insertSheet(nombre);
    if (nombre === HOJA_EVENTOS) {
      h.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]).setFontWeight('bold');
      h.setFrozenRows(1);
    }
  }
  return h;
}

// ------------------------------------------------------------------ menú y armado
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Métricas')
    .addItem('Preparar la planilla', 'preparar')
    .addItem('Actualizar el resumen ahora', 'actualizarResumen')
    .addToUi();
}

/** Correr una vez a mano: crea las hojas, deja "resumen" primera y pide el permiso. */
function preparar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  hoja_(HOJA_EVENTOS);
  var r = hoja_(HOJA_RESUMEN);
  ss.setActiveSheet(r);
  ss.moveActiveSheet(1);
  ss.getSheets().forEach(function (h) {
    if (h.getName() !== HOJA_EVENTOS && h.getName() !== HOJA_RESUMEN && h.getLastRow() === 0) ss.deleteSheet(h);
  });
  ss.setSpreadsheetTimeZone(TZ);
  actualizarResumen();
}

// ------------------------------------------------------------------ resumen
/**
 * Rehace la hoja "resumen" (la primera), que es la que lee Claude: una tabla larga y chica
 * (bloque, periodo, clave, detalle, valor) con lo que importa por día y por mes.
 */
function actualizarResumen() {
  var hEv = hoja_(HOJA_EVENTOS);
  var n = hEv.getLastRow() - 1;
  var filas = n > 0 ? hEv.getRange(2, 1, n, COLUMNAS.length).getDisplayValues() : [];

  // borrar lo viejo (las filas están en orden de llegada)
  var limite = Utilities.formatDate(new Date(Date.now() - DIAS_GUARDADOS * 864e5), TZ, 'yyyy-MM-dd');
  var viejas = 0;
  while (viejas < filas.length && filas[viejas][0] < limite) viejas++;
  if (viejas > 0) { hEv.deleteRows(2, viejas); filas = filas.slice(viejas); }

  var desdeDia = Utilities.formatDate(new Date(Date.now() - 90 * 864e5), TZ, 'yyyy-MM-dd');
  var cuenta = {};             // "bloque|periodo|clave|detalle" -> valor
  function suma(b, p, k, d, v) { var key = [b, p, k, d].join('\u0001'); cuenta[key] = (cuenta[key] || 0) + (v === undefined ? 1 : v); }

  // primero, cada visita: de dónde vino y qué hizo
  var ses = {};
  filas.forEach(function (f) {
    var s = ses[f[11]] || (ses[f[11]] = { fecha: f[0], hora: f[1], origen: '', medio: '', campana: '', disp: f[9], vis: f[10], vistas: 0, prod: 0, quiero: 0, wa: 0, entrada: '' });
    if (f[2] === 'vista') {
      s.vistas++;
      if (f[12] === '1' && !s.entrada) { s.entrada = f[5]; s.origen = f[6]; s.medio = f[7]; s.campana = f[8]; s.fecha = f[0]; s.hora = f[1]; }
    } else if (f[3] === 'ver_producto') s.prod = 1;
    else if (f[3] === 'lo_quiero') { s.quiero = 1; s.prod = 1; }
    else if (f[3] === 'whatsapp') s.wa = 1;
  });

  filas.forEach(function (f) {
    var dia = f[0], mes = dia.slice(0, 7), tipo = f[2];
    var periodos = dia >= desdeDia ? [['dia', dia], ['mes', mes]] : [['mes', mes]];
    if (tipo === 'vista') {
      periodos.forEach(function (p) { suma(p[0], p[1], 'vistas', ''); });
      suma('pagina', mes, f[5], 'vistas');
      if (f[12] === '1') suma('pagina', mes, f[5], 'entradas');
    } else {
      periodos.forEach(function (p) { suma(p[0], p[1], 'ev_' + f[3], ''); });
      suma('evento', mes, f[3], f[4]);
    }
  });

  var dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  Object.keys(ses).forEach(function (id) {
    var s = ses[id], dia = s.fecha, mes = dia.slice(0, 7);
    if (!s.vistas) return;
    var periodos = dia >= desdeDia ? [['dia', dia], ['mes', mes]] : [['mes', mes]];
    periodos.forEach(function (p) {
      suma(p[0], p[1], 'sesiones', '');
      if (s.vis === 'nuevo') suma(p[0], p[1], 'sesiones_nuevas', '');
      if (s.prod) suma(p[0], p[1], 'sesiones_con_producto', '');
      if (s.quiero) suma(p[0], p[1], 'sesiones_con_lo_quiero', '');
      if (s.wa) suma(p[0], p[1], 'sesiones_con_whatsapp', '');
      if (s.vistas === 1) suma(p[0], p[1], 'sesiones_de_una_pagina', '');
    });
    var org = s.origen || 'desconocido';
    suma('origen', mes, org, 'sesiones');
    if (s.wa) suma('origen', mes, org, 'con_whatsapp');
    if (s.campana) suma('campana', mes, s.campana || '(sin campaña)', org + ' / ' + (s.medio || '-'));
    suma('dispositivo', mes, s.disp || 'desconocido', 'sesiones');
    if (s.wa) suma('dispositivo', mes, s.disp || 'desconocido', 'con_whatsapp');
    suma('visitante', mes, s.vis, 'sesiones');
    if (s.hora) suma('hora', mes, s.hora.slice(0, 2), 'sesiones');
    var dt = new Date(dia + 'T12:00:00');
    if (!isNaN(dt)) suma('dia_semana', mes, dias[dt.getDay()], 'sesiones');
    if (s.entrada) suma('entrada', mes, s.entrada, s.wa ? 'con_whatsapp' : 'sin_whatsapp');
  });

  // a tabla, con tope por bloque y mes para que siga chica
  var topes = { pagina: 60, evento: 80, origen: 30, campana: 30, entrada: 60 };
  var grupos = {};
  Object.keys(cuenta).forEach(function (key) {
    var p = key.split('\u0001');
    var g = p[0] + '|' + p[1];
    (grupos[g] = grupos[g] || []).push([p[0], p[1], p[2], p[3], cuenta[key]]);
  });
  var out = [];
  Object.keys(grupos).sort().forEach(function (g) {
    var rows = grupos[g].sort(function (a, b) { return b[4] - a[4]; });
    var tope = topes[rows[0][0]];
    out = out.concat(tope ? rows.slice(0, tope) : rows);
  });
  var orden = ['dia', 'mes', 'origen', 'campana', 'pagina', 'entrada', 'evento', 'dispositivo', 'visitante', 'hora', 'dia_semana'];
  out.sort(function (a, b) {
    return (orden.indexOf(a[0]) - orden.indexOf(b[0])) || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) || (b[4] - a[4]);
  });

  var tabla = [['bloque', 'periodo', 'clave', 'detalle', 'valor'],
               ['info', '', 'actualizado', Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), ''],
               ['info', '', 'eventos_guardados', '', filas.length],
               ['info', '', 'primer_dia', filas.length ? filas[0][0] : '', '']].concat(out);

  var hr = hoja_(HOJA_RESUMEN);
  hr.clearContents();
  hr.getRange(1, 1, tabla.length, 5).setNumberFormat('@').setValues(tabla.map(function (r) {
    return [r[0], r[1], r[2], r[3], String(r[4])];
  }));
  hr.getRange(1, 1, 1, 5).setFontWeight('bold');
}
