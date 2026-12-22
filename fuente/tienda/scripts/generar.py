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
# Primero las piezas impresas en el taller: son la mejor prueba.
PRODUCTS = sorted(json.loads((DATA/'productos.json').read_text(encoding='utf8')), key=lambda p: not p['mine'])
CONTENT = json.loads((SRC/'contenido.json').read_text(encoding='utf8'))
MODELS = json.loads((SRC/'modelos.json').read_text(encoding='utf8'))
FAMILIES = {f['id']: f for f in CONTENT['families']}
FEATURED = ['medieval','cafe','sunny','ascensor','elfico','f40']
NAMES = dict(ajedrez='Ajedrez', autos='Autos y exhibidores', clickers='Clickers',
             figuras='Figuras', casa='Casa y jardín', deportes='Deportes')
CUSTOM = 'https://wa.me/59892104419?text=' + quote('Hola, quiero cotizar una pieza en 3D. Te paso mi idea.')
PIXEL = {}

from cabezal import bar, icon_svg
ICONS = {k: icon_svg(v) for k, v in dict(SEARCH='lupa', CHAT='wsp', EXTERNAL='afuera', DOWN='down', LEFT='left',
         RIGHT='right', POWER='prender', DICE='dado', CLOSE='cerrar', ALL='todo').items()}


def card(p, base, local):
    name = escape(p['name'])
    key = p['id']
    anchor = f'#pieza-{key}'
    url = anchor if local else f'{base}catalogo/{p["family"]}/index.html{anchor}'
    photo = f'{base}assets/p/{key}.webp'
    request = 'https://wa.me/59892104419?text=' + quote('Hola, quisiera cotizar ' + p['line'] + '. ¿Me pasás precio y fecha?')
    caption = f'<span class="count">{len(p["gallery"])} fotos</span>' if len(p['gallery']) > 1 else ''
    seal = '<span class="seal own">Impresa por mí</span>' if p['mine'] else '<span class="seal">Imagen de referencia</span>'
    return f'''<article class="item" id="pieza-{key}" data-id="{key}">
<a href="{url}" class="open">
<div class="photo"><img src="{photo}" srcset="{base}mini/{key}.webp 320w, {photo} 600w" sizes="(max-width:700px) 46vw, 32vw" loading="lazy" width="600" height="600" alt="{name}">{seal}{caption}</div>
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
    params = dict(ICONS, BAR=bar(base, '' if home else 'catalogo', store=True, home=home), ROOT=base, HOME='' if home else base+'index.html', CUSTOM=CUSTOM,
                  META=seo.head(family, PRODUCTS, CONTENT), LIGHTS=''.join(lights), DOTS=''.join(dots),
                  FAMILY=family or '', FILTERS=''.join(filters), HEADING=heading,
                  INTRO=f'<p>{escape(section["intro"])}</p>' if section else '',
                  CRUMBS='' if home else f'<a class="back" href="{base}index.html">{ICONS["LEFT"]} Volver al inicio</a>',
                  PRODUCTS=''.join(card(p,base,bool(section)) for p in items),
                  CATALOG_LINK='<a class="btn outline" id="all" href="catalogo/index.html">Ver catálogo completo '+ICONS['RIGHT']+'</a>' if home else '',
                  
                  SHELVES=patrimonio.shelves(PRODUCTS,family),
                  RESTORED=patrimonio.restored(base,home) if home else patrimonio.closing(base, section, CUSTOM, ICONS),
                  CHESS=''.join(f'<option value="{p["id"]}">{escape(p["name"])}</option>' for p in PRODUCTS if p['family']=='ajedrez' and p['id'] not in ('tablero','pieza','domino'))+'<option value="otro">Otro (te mando una foto)</option>',
                  COLORS=''.join('<option>'+s+'</option>' for s in ['Negro','Blanco','Dorado','Plateado','Gris','Otro color']),
                  DATA=json.dumps(dict(products=PRODUCTS, featured=FEATURED, models=MODELS if home else [],
                                       names=NAMES), ensure_ascii=False, separators=(',',':')).replace('<',r'\u003c'))
    params['IDEA'] = idea(params) if home else ''
    params['TALLERES'] = talleres.shelf(ICONS) if home else ''
    params['HERO'] = fill((SRC/'portada.html').read_text(encoding='utf8'), params) if home else ''
    html = fill((SRC/'pagina.html').read_text(encoding='utf8'),params)
    (dest/'index.html').write_text(html,encoding='utf8',newline='\n')


# Ejemplos de «De tu imaginación a la vida real». Los dibujos salen de fuente/tools/dibujo.py.
EJEMPLOS = [('ovni','un platillo volador con un marciano verde','Platillo volador'), ('hamster','un hámster sentado en un huevo','Hámster'),
            ('calavera','una calavera con el cerebro rojo a la vista','Calavera'), ('rana','una rana sentada en una flor','Ranita en flor'),
            ('osito','un osito en su canasta','Osito en canasta'), ('hongo','un hongo contento','Hongo')]

def idea(params):
    muestras = ''
    for i, (key, _, name) in enumerate(EJEMPLOS):
        muestras += (f'<button type="button" data-id="{key}" aria-pressed="{str(i==0).lower()}" aria-label="{name}">'
                     f'<img class="sheet" src="assets/idea/{key}-mini-dibujo.webp" width="200" height="200" loading="lazy" alt="">'
                     f'<img class="body" src="assets/idea/{key}-mini-pieza.webp" width="200" height="200" loading="lazy" alt=""></button>')
    key, alt, _ = EJEMPLOS[0]
    fija = (f'<div class="idea-fixed"><img src="assets/idea/{key}-dibujo.webp" width="900" height="900" loading="lazy" alt="Dibujo a crayón de {alt}">'
            f'<img src="assets/idea/{key}-pieza.webp" width="600" height="600" loading="lazy" alt="La misma pieza, impresa en 3D"></div>')
    html = (SRC/'idea.html').read_text(encoding='utf8').replace('<!--FIJA-->', fija).replace('<!--MUESTRAS-->', muestras)
    link = 'https://wa.me/59892104419?text=' + quote('Hola, tengo una imagen y quiero verla hecha en 3D. Te la mando por acá.')
    return fill(html, dict(params, IDEA_WA=link))


def generate(ORIGINAL):
    global PIXEL
    patrimonio.HOME = ORIGINAL
    PIXEL = dict(re.findall(r'<a class="shelf-tab" href="#estante-(.*?)"[^>]*>(<svg.*?</svg>)', ORIGINAL))
    PIXEL['figuras'] = PIXEL['gamer']
    PIXEL['deportes'] = PIXEL['hobbies']
    for asset in [SRC/'tienda.js', SRC/'buscador.js', SRC/'tienda.css', SRC/'movimiento.js', SRC/'movimiento.css', SRC/'idea.css', SRC/'idea.js', SRC/'escena.js', SRC/'ficha.js', SRC/'ficha.css', SRC/'teatro.js', SRC/'teatro.css', SRC/'cabezal.js', SRC/'cabezal.css']:
        shutil.copy2(asset,DEST/asset.name)
    for key in [None,'todos',*FAMILIES.keys()]:
        render(key)
    service = DEST/'services'
    service.mkdir(exist_ok=True)
    template = (SRC/'servicios.html').read_text(encoding='utf8')
    (service/'index.html').write_text(fill(template, dict(ICONS,CUSTOM=CUSTOM,BAR=bar('../'))), encoding='utf8',newline='\n')
    patrimonio.guides(DEST)
    talleres.build(DEST,ICONS)
    for folder in (DEST, DEST/'services', DEST/'catalogo', *(DEST/'catalogo'/k for k in FAMILIES), *(DEST/'talleres'/t['id'] for t in talleres.TOOLS)):
        page = folder/'index.html'
        html = page.read_text(encoding='utf8')
        html = re.sub(r'href="([^"]*?)index\.html(?=["#])',lambda m:'href="'+(m[1] or './'),html)
        extra = '<link rel="apple-touch-icon" href="/assets/px/apple-touch-icon.png">'
        extra += ''.join('<link rel="preload" as="font" type="font/woff2" href="/fonts/'+font+'.woff2" crossorigin>' for font in ('Bitcount-SemiBold','Rambla-Regular'))
        if 'property="og:image"' not in html:
            extra += '<meta property="og:image" content="https://creacionesdelmago.com/assets/px/og.png">'
        html = html.replace(' →', ' '+ICONS['RIGHT']).replace(' ↗', ' '+ICONS['EXTERNAL'])
        html = '\n'.join(line.rstrip() for line in html.splitlines()).rstrip() + '\n'
        page.write_text(html.replace('</head>',extra+'</head>'),encoding='utf8',newline='\n')
    print('Tienda, servicios y talleres listos.',len(PRODUCTS),'productos.')
