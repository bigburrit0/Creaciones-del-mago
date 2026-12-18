"""Arma el reporte de métricas a partir de la hoja «resumen» exportada como CSV.

Uso (desde la raíz del repo):
    python3 -I fuente/metricas/reporte.py resumen.csv            # el último mes con datos
    python3 -I fuente/metricas/reporte.py resumen.csv 2027-01    # un mes puntual

Escribe el reporte en Markdown por la salida estándar.
"""
import csv
import sys
from collections import defaultdict


def leer(ruta):
    datos = defaultdict(lambda: defaultdict(lambda: defaultdict(dict)))  # bloque -> periodo -> clave -> detalle -> valor
    info = {}
    with open(ruta, newline='', encoding='utf-8') as f:
        for r in csv.DictReader(f):
            b = r.get('bloque', '')
            if b == 'info':
                info[r['clave']] = r['detalle'] or r['valor']
                continue
            try:
                v = float(r['valor'])
            except (TypeError, ValueError):
                continue
            datos[b][r['periodo']][r['clave']][r['detalle']] = v
    return datos, info


def n(v):
    return f'{int(round(v)):,}'.replace(',', '.')


def pct(a, b):
    return f'{a / b * 100:.1f}%' if b else '-'


def delta(a, b):
    if not b:
        return 'nuevo' if a else '-'
    d = (a - b) / b * 100
    return f'{"+" if d >= 0 else ""}{d:.0f}%'


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    datos, info = leer(sys.argv[1])
    meses = sorted(datos['mes'])
    if not meses:
        sys.exit('El resumen todavía no tiene datos.')
    mes = sys.argv[2] if len(sys.argv) > 2 else meses[-1]
    if mes not in datos['mes']:
        sys.exit(f'No hay datos de {mes}. Meses con datos: {", ".join(meses)}')
    prev = meses[meses.index(mes) - 1] if meses.index(mes) > 0 else None

    def m(periodo, clave):
        return datos['mes'].get(periodo, {}).get(clave, {}).get('', 0) if periodo else 0

    out = [f'# Métricas de creacionesdelmago.com: {mes}', '',
           f'Datos al {info.get("actualizado", "?")}. Eventos guardados: {info.get("eventos_guardados", "?")} '
           f'(desde {info.get("primer_dia", "?")}).', '']

    metricas = [('Visitas (sesiones)', 'sesiones'), ('Visitantes nuevos', 'sesiones_nuevas'),
                ('Páginas vistas', 'vistas'), ('Visitas que miraron un producto', 'sesiones_con_producto'),
                ('Visitas que tocaron «Lo quiero»', 'sesiones_con_lo_quiero'),
                ('Visitas que abrieron WhatsApp', 'sesiones_con_whatsapp'),
                ('Visitas de una sola página', 'sesiones_de_una_pagina')]
    out += ['## Lo principal', '', f'| | {mes} | {prev or "mes anterior"} | cambio |', '|---|---:|---:|---:|']
    for nombre, clave in metricas:
        a, b = m(mes, clave), m(prev, clave)
        out.append(f'| {nombre} | {n(a)} | {n(b) if prev else "-"} | {delta(a, b) if prev else "-"} |')
    s = m(mes, 'sesiones')
    out += ['', f'- Conversión a WhatsApp: **{pct(m(mes, "sesiones_con_whatsapp"), s)}** de las visitas'
            + (f' (mes anterior {pct(m(prev, "sesiones_con_whatsapp"), m(prev, "sesiones"))}).' if prev else '.'),
            f'- Páginas por visita: {m(mes, "vistas") / s:.2f}.' if s else '- Páginas por visita: -.',
            f'- Embudo: {n(s)} visitas → {n(m(mes, "sesiones_con_producto"))} miran un producto → '
            f'{n(m(mes, "sesiones_con_lo_quiero"))} tocan «Lo quiero» → {n(m(mes, "sesiones_con_whatsapp"))} abren WhatsApp.', '']

    def tabla(bloque, titulo, cols, filas_max=15):
        g = datos[bloque].get(mes, {})
        if not g:
            return
        filas = sorted(g.items(), key=lambda kv: -max(kv[1].values()))[:filas_max]
        out.extend([f'## {titulo}', '', '| | ' + ' | '.join(c[1] for c in cols) + ' |',
                    '|---|' + '---:|' * len(cols)])
        for clave, det in filas:
            celdas = []
            for c in cols:
                if c[0] == '%':
                    celdas.append(pct(det.get(c[2], 0), det.get(c[3], 0)))
                else:
                    celdas.append(n(det.get(c[0], 0)))
            out.append(f'| {clave or "(vacío)"} | ' + ' | '.join(celdas) + ' |')
        out.append('')

    tabla('origen', 'De dónde llegan', [('sesiones', 'visitas'), ('con_whatsapp', 'abren WhatsApp'),
                                         ('%', 'conversión', 'con_whatsapp', 'sesiones')])
    g = datos['campana'].get(mes, {})
    if g:
        out.extend(['## Campañas (links con utm_campaign)', '', '| campaña | origen / medio | visitas |', '|---|---|---:|'])
        for camp, det in sorted(g.items(), key=lambda kv: -sum(kv[1].values())):
            for om, v in sorted(det.items(), key=lambda kv: -kv[1]):
                out.append(f'| {camp} | {om} | {n(v)} |')
        out.append('')
    tabla('pagina', 'Páginas más vistas', [('vistas', 'vistas'), ('entradas', 'entradas')])
    g = datos['entrada'].get(mes, {})
    if g:
        out.extend(['## Página de entrada y WhatsApp', '', '| página de entrada | visitas | abren WhatsApp | conversión |', '|---|---:|---:|---:|'])
        for pag, det in sorted(g.items(), key=lambda kv: -sum(kv[1].values()))[:15]:
            tot = det.get('con_whatsapp', 0) + det.get('sin_whatsapp', 0)
            out.append(f'| {pag} | {n(tot)} | {n(det.get("con_whatsapp", 0))} | {pct(det.get("con_whatsapp", 0), tot)} |')
        out.append('')

    ev = datos['evento'].get(mes, {})
    titulos = {'lo_quiero': 'Productos con «Lo quiero»', 'ver_producto': 'Productos que abrieron en el visor',
               'ver_categoria': 'Categorías que vieron (al pasar)', 'categoria': 'Categorías que eligieron en el menú',
               'ver_todo': 'Categorías donde tocaron «Ver todos»', 'whatsapp': 'Desde dónde abren WhatsApp',
               'lectura': 'Cuánto leen (scroll · tiempo)', 'lampara': 'Taller de lámparas',
               'descarga': 'Descargas', 'saco': 'Productos que sacaron del pedido', 'sale_a': 'Links a otros sitios',
               'instagram': 'Clics a Instagram'}
    for clave, titulo in titulos.items():
        det = ev.get(clave)
        if not det:
            continue
        out.extend([f'## {titulo}', '', '| | veces |', '|---|---:|'])
        for k, v in sorted(det.items(), key=lambda kv: -kv[1])[:15]:
            out.append(f'| {k or "-"} | {n(v)} |')
        out.append('')

    tabla('dispositivo', 'Dispositivo', [('sesiones', 'visitas'), ('con_whatsapp', 'abren WhatsApp'),
                                          ('%', 'conversión', 'con_whatsapp', 'sesiones')])
    tabla('visitante', 'Nuevos y recurrentes', [('sesiones', 'visitas')])
    g = datos['dia_semana'].get(mes, {})
    if g:
        orden = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
        out.extend(['## Día de la semana', '', '| ' + ' | '.join(orden) + ' |', '|' + '---:|' * 7,
                    '| ' + ' | '.join(n(g.get(d, {}).get('sesiones', 0)) for d in orden) + ' |', ''])
    g = datos['hora'].get(mes, {})
    if g:
        out.extend(['## Hora de llegada (Montevideo)', '', '| hora | visitas |', '|---|---:|'])
        for h in sorted(g):
            out.append(f'| {h} h | {n(g[h].get("sesiones", 0))} |')
        out.append('')

    dias = sorted(datos['dia'])[-14:]
    if dias:
        out.extend(['## Últimos 14 días', '', '| día | visitas | nuevos | páginas | abren WhatsApp |', '|---|---:|---:|---:|---:|'])
        for d in dias:
            g = datos['dia'][d]
            out.append(f'| {d} | {n(g.get("sesiones", {}).get("", 0))} | {n(g.get("sesiones_nuevas", {}).get("", 0))} | '
                       f'{n(g.get("vistas", {}).get("", 0))} | {n(g.get("sesiones_con_whatsapp", {}).get("", 0))} |')
        out.append('')
    print('\n'.join(out))


if __name__ == '__main__':
    main()
