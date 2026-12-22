"""Compila el prototipo, sus categorías y el catálogo completo para abrir sin servidor."""
import json
import re
import shutil
from html import escape
from pathlib import Path
from urllib.parse import quote
import seo
import patrimonio
import talleres

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
DATA = ROOT / 'datos'
DEST = ROOT.parents[1]
PRODUCTS = json.loads((DATA/'productos.json').read_text(encoding='utf8'))
CONTENT = json.loads((SRC/'contenido.json').read_text(encoding='utf8'))
MODELS = json.loads((SRC/'modelos.json').read_text(encoding='utf8'))
FAMILIES = {f['id']: f for f in CONTENT['families']}
FEATURED = ['medieval','f40','cafe','ascensor','vikingos','elfico']
NAMES = dict(ajedrez='Ajedrez', autos='Autos y exhibidores', clickers='Clickers',
             figuras='Figuras', casa='Casa y jardín', deportes='Deportes')
CUSTOM = 'https://wa.me/59892104419?text=' + quote('Hola, quiero cotizar una pieza en 3D. Te paso mi idea.')
PIXEL = {}

def icon(path):
    return ('<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="{path}"/></svg>')


ICONS = {
    'BAG': icon('M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3'),
    'MENU': icon('M3 6h18M3 12h18M3 18h18'),
    'SEARCH': icon('M17 10.5A6.5 6.5 0 1 1 4 10.5a6.5 6.5 0 1 1 13 0M15.5 15.5L21 21'),
    'CHAT': icon('M3 21l1.3-4.5a9 9 0 1 1 3.4 3.3L3 21ZM8 8c-.3 4 4 8.5 8 8l.8-2-2.8-1-1 1c-1.6-.9-2.5-1.8-3.1-3.1l1.1-1L9.8 7Z'),
    'EXTERNAL': icon('M5 19 19 5M6 5h13v13'),
    'DOWN': icon('M12 3v17M5 13l7 7 7-7'),
    'LEFT': icon('M15 5l-7 7 7 7'),
    'RIGHT': icon('M9 5l7 7-7 7'),
    'POWER': icon('M12 2v10M6 5.7a9 9 0 1 0 12 0'),
    'DICE': icon('M3 6l14-4 4 15-14 4L3 6ZM8 9v.3m6-2v.3m-4 7v.3m6-2v.3'),
    'CLOSE': icon('M5 5l14 14M19 5 5 19'),
    'ALL': icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'),
}


def card(p, base, local):
    name = escape(p['name'])
    key = p['id']
    anchor = f'#pieza-{key}'
    url = anchor if local else f'{base}catalogo/{p["family"]}/index.html{anchor}'
    photo = f'{base}assets/p/{key}.webp'
    request = 'https://wa.me/59892104419?text=' + quote('Hola, quisiera cotizar ' + p['line'] + '. ¿Me pasás precio y fecha?')
    caption = f'<span class="count">{len(p["gallery"])} fotos</span>' if len(p['gallery']) > 1 else ''
    return f'''<article class="item" id="pieza-{key}" data-id="{key}">
<a href="{url}" class="open">
<div class="photo"><img src="{photo}" srcset="{base}mini/{key}.webp 320w, {photo} 600w" sizes="(max-width:700px) 46vw, 32vw" loading="lazy" width="600" height="600" alt="{name}">{caption}</div>
<h3>{name}</h3></a>
<p>{escape(p["desc"])}</p>
<a class="fallback" href="{request}" target="_blank" rel="noopener">Cotizar por WhatsApp</a>
<button class="pick js-only" aria-label="Agregar {name} al pedido" aria-pressed="false">+ Lo quiero</button>
</article>'''


def fill(template, values):
    return re.sub(r'{{([A-Z_]+)}}', lambda m: values[m[1]], template)


def render(family):
    home = family is None
    section = FAMILIES.get(family)
    base = '' if home else '../../' if section else '../'
    dest = DEST if home else DEST/'catalogo'/family if section else DEST/'catalogo'
    dest.mkdir(parents=True, exist_ok=True)
    featured = {p['id']:p for p in PRODUCTS}
    if home:
        items = [featured[key] for key in FEATURED]
    else:
        items = [p for p in PRODUCTS if not section or p['family'] == family]
    filters = []
    for key, label in [('todos','Todos'), *NAMES.items()]:
        symbol = ICONS['ALL'] if key == 'todos' else PIXEL[key]
        target = base + 'catalogo/' + (key+'/' if key != 'todos' else '') + 'index.html'
        current = ' aria-current="true"' if key == (family or 'todos') else ''
        filters.append(f'<a href="{target}" data-filter="{key}"{current}>{symbol}{label}</a>')
    title = section['heading'] if section else 'Catálogo de impresión 3D'
    heading = '<h2>Catálogo</h2>' if home else f'<h1>{escape(title)}</h1>'
    lights = []
    dots = []
    for i, model in enumerate(MODELS):
        key = model['id']
        lights.append(f'<div class="lamp {key}{" active" if i==0 else ""}">'
                      f'<img class="unlit" alt="" src="{key}-off.png" width="288" height="288">'
                      f'<img class="lit" alt="" src="{key}-on.png" width="288" height="288"></div>')
        dots.append(f'<button aria-label="{model["name"]}" aria-pressed="{str(i==0).lower()}" data-model="{i}"></button>')
    params = dict(ICONS, ROOT=base, HOME='' if home else base+'index.html', CUSTOM=CUSTOM,
                  META=seo.head(family, PRODUCTS, CONTENT), LIGHTS=''.join(lights), DOTS=''.join(dots),
                  FAMILY=family or '', FILTERS=''.join(filters), HEADING=heading,
                  INTRO=f'<p>{escape(section["intro"])}</p>' if section else '',
                  CRUMBS='' if home else f'<a class="back" href="{base}index.html">← Volver al inicio</a>',
                  PRODUCTS=''.join(card(p,base,bool(section)) for p in items),
                  CATALOG_LINK='<a class="btn outline" id="all" href="catalogo/index.html">Ver catálogo completo '+ICONS['RIGHT']+'</a>' if home else '',
                  GUIDE=f'<a href="{base}{section["guide"].removeprefix(patrimonio.SITE)}index.html">Leer la guía de {section["title"].lower()} ↗</a>' if section and section['guide'] else '',
                  SHELVES=patrimonio.shelves(PRODUCTS,family),
                  RESTORED=patrimonio.restored(base,home), BOOK=patrimonio.book(base),
                  CHESS=''.join(f'<option value="{p["id"]}">{escape(p["name"])}</option>' for p in PRODUCTS if p['family']=='ajedrez' and p['id'] not in ('tablero','pieza','domino'))+'<option value="otro">Otro (te mando una foto)</option>',
                  COLORS=''.join('<option>'+s+'</option>' for s in ['Negro','Blanco','Dorado','Plateado','Gris','Otro color']),
                  DATA=json.dumps(dict(products=PRODUCTS, featured=FEATURED, models=MODELS if home else [],
                                       names=NAMES), ensure_ascii=False, separators=(',',':')).replace('<',r'\u003c'))
    params['TALLERES'] = talleres.shelf(ICONS) if home else ''
    params['HERO'] = fill((SRC/'portada.html').read_text(encoding='utf8'), params) if home else ''
    html = fill((SRC/'pagina.html').read_text(encoding='utf8'),params)
    (dest/'index.html').write_text(html,encoding='utf8',newline='\n')


def generate(ORIGINAL):
    global PIXEL
    patrimonio.HOME = ORIGINAL
    PIXEL = dict(re.findall(r'<a class="shelf-tab" href="#estante-(.*?)"[^>]*>(<svg.*?</svg>)', ORIGINAL))
    PIXEL['figuras'] = PIXEL['gamer']
    PIXEL['deportes'] = PIXEL['hobbies']
    for asset in [SRC/'tienda.js', SRC/'buscador.js', SRC/'tienda.css', SRC/'movimiento.js', SRC/'movimiento.css']:
        shutil.copy2(asset,DEST/asset.name)
    for key in [None,'todos',*FAMILIES.keys()]:
        render(key)
    service = DEST/'services'
    service.mkdir(exist_ok=True)
    template = (SRC/'servicios.html').read_text(encoding='utf8')
    (service/'index.html').write_text(fill(template, dict(ICONS,CUSTOM=CUSTOM)), encoding='utf8',newline='\n')
    patrimonio.guides(DEST)
    talleres.build(DEST,ICONS)
    for folder in (DEST, DEST/'services', DEST/'catalogo', *(DEST/'catalogo'/k for k in FAMILIES), *(DEST/'talleres'/t['id'] for t in talleres.TOOLS)):
        page = folder/'index.html'
        html = page.read_text(encoding='utf8')
        html = re.sub(r'href="([^"]*?)index\.html(?=["#])',lambda m:'href="'+(m[1] or './'),html)
        extra = '<link rel="apple-touch-icon" href="/assets/px/apple-touch-icon.png">'
        extra += ''.join('<link rel="preload" as="font" type="font/woff" href="/fonts/'+font+'.woff" crossorigin>' for font in ('MagoPixel-Bold','Inter-Regular'))
        if 'property="og:image"' not in html:
            extra += '<meta property="og:image" content="https://creacionesdelmago.com/assets/px/og.png">'
        html = '\n'.join(line.rstrip() for line in html.splitlines()).rstrip() + '\n'
        page.write_text(html.replace('</head>',extra+'</head>'),encoding='utf8',newline='\n')
    print('Tienda, servicios y talleres listos.',len(PRODUCTS),'productos.')
