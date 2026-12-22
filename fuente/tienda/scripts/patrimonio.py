"""Integra arte y textos del corte publicado. Las fuentes quedan intactas."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parents[1]
HOME = ''
SITE = 'https://creacionesdelmago.com/'


def local(html, base):
    def adjust(match):
        attr, url = match.groups()
        if url.startswith(SITE+'guias/'):
            url = url[len(SITE):]
        if url in ('/lampara/', 'lampara/'):
            url = SITE + 'lampara/'
        elif url == '/':
            url = base+'index.html'
        elif url.lstrip('/').startswith(('assets/', 'guias/', 'fonts/')):
            url = base + url.lstrip('/') + ('index.html' if url.endswith('/') else '')
        return attr+'="'+url+'"'
    return re.sub(r'\b(src|href)="([^"]*)"', adjust, html)


def guides(dest):
    css = (WEB/'guias/guia.css').read_text(encoding='utf8')
    original = re.findall(r'<style>(.*?)</style>',HOME,re.S)[1].strip().splitlines()
    def fragment(start, stop):
        i = next(i for i,line in enumerate(original) if line.startswith(start))
        j = next(j for j in range(i+1,len(original)) if original[j].startswith(stop))
        return '\n'.join(original[i:j])
    rules = [
        fragment(':root {','html {'),
        fragment('.custom {','/* ---'), fragment('.how {','/* ---'),
        fragment('.counter h2', '.temple--home {'), fragment('.lab {','/* ---'),
        fragment('.edge::before','/* ---'),
        css[css.index('.gcards {'):css.index('/* ---',css.index('.gcards {'))],
        (ROOT/'src/patrimonio.css').read_text(encoding='utf8')]
    (dest/'patrimonio.css').write_text('\n'.join(rules),encoding='utf8',newline='\n')


def section(key):
    i = HOME.index('<section id="'+key+'"')
    return HOME[i:HOME.index('</section>',i)+10]


def closing(base, family, contact, icons):
    """Cierre corto de las categorías: lo demás ya está en la portada."""
    guide = f'<a href="{base}{family["guide"].removeprefix(SITE)}">Leer la guía de {family["title"].lower()}</a>' if family and family['guide'] else f'<a href="{base}guias/">Ver las guías</a>'
    return f'''<section class="close-out" id="a-medida"><div class="wrap"><div><h2>¿No está lo que buscás?</h2>
    <p>Mandame una foto, un archivo o las medidas. Te digo si se puede imprimir, cuánto sale y para cuándo.</p></div>
    <div><div><a class="btn primary" href="{contact}" target="_blank" rel="noopener">{icons["CHAT"]}Contame tu idea</a>{guide}</div></div></div></section>'''


def guide_card(slug):
    page = (WEB/'guias'/slug/'index.html').read_text(encoding='utf8')
    pick = lambda pattern: re.search(pattern, page, re.S)[1]
    key = pick(r'og:image" content="https://creacionesdelmago.com/assets/guias/([^".]+)')
    return (f'<li class="gcard"><a href="/guias/{slug}/"><span class="teatro" data-teatro><img src="/assets/teatro/{key}.webp" width="1040" height="396" alt="" loading="lazy"></span>'
            f'<b>{pick(r"<h1>(.*?)</h1>")}</b><span class="gcard__lead">{pick(r'hero__lead">(.*?)</p>')}</span><span class="gcard__go">Leer la guía →</span></a></li>')


def restored(base, home):
    total = len(list((WEB/'guias').glob('*/index.html')))
    selected = ''.join(guide_card(key) for key in ['lamparas-impresas-en-3d','medidas-de-un-ajedrez','exhibidores-para-autitos-1-64'])
    reading = f"""<section class="reading" id="guias"><div class="sc-wrap">
    <div class="reading-title"><h2>Guías del taller</h2>
    <a href="guias/" class="btn">Ver las {total} guías →</a></div>
    <ul class="gcards">{selected}</ul></div></section>"""
    lab = section('lamparas').replace('<!--SHAPES-->', shapes()).replace('id="lamparas"', 'id="taller-lamparas"')
    lab = lab.replace('</figure>', '</figure><button type="button" class="js-only pause-lab">Pausar animación</button>')
    custom = section('a-medida')
    i = custom.index('</a>', custom.index('class="btn"'))+4
    custom = custom[:i]+f'<p class="custom__tool"><a href="{base}services/index.html">Preparar mi consulta →</a></p>'+custom[i:]
    counter = section('pedido')
    copy = counter[counter.index('<div class="counter__copy"'):counter.index('<footer')]
    title = HOME[HOME.index('<section class="title"'):]
    scene = title[title.index('<img class="layer moon'):title.index('<div class="title__copy"')]
    scene = re.sub(r'<canvas[^>]+></canvas>', '',scene)
    counter = f"""<section id="mostrador" class="counter"><div class="sc-wrap">{copy}
    <div class="temple-art">{scene}</div></div></section>"""
    counter = counter.replace('class="copy-btn"', 'class="copy-btn js-only"')
    html = (lab if home else '')+custom+reading+section('preguntas')+counter
    return '<div class="heritage">'+local(html,base)+'</div>'


def shapes():
    """Las ocho siluetas del taller de lámparas, dibujadas en pixeles con sus propios perfiles."""
    source = (WEB/'fuente/lampara/src/config/presets.js').read_text(encoding='utf8')
    out = []
    for name, points in re.findall(r"name: '([^']+)',\s+smooth: \w+,\s+pts: (\[.*?\]|null)", source):
        pts = [float(x) for x in points.strip('[]').split(',')] if points != 'null' else [.55, .8, .5, .95, .62, .86, .4]
        d = ''
        for y in range(16):
            k = (15-y)/15*(len(pts)-1); i = min(int(k), len(pts)-2)
            w = max(1, round(8*(pts[i]+(pts[i+1]-pts[i])*(k-i))))
            d += f'M{8-w} {y}h{2*w}v1h-{2*w}z'
        out.append(f'<li><svg viewBox="0 0 16 18" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="{d}M4 17h8v1h-8z"/></svg>{name}</li>')
    assert len(out) == 8
    return ''.join(out)


def shelves(products, current):
    owners = {p['group']:p['family'] for p in products}
    blocks = []
    for group, head in re.findall(r'<section class="shelf" id="estante-(.*?)"[^>]*>(<header.*?</header>)',HOME,re.S):
        family = owners[group]
        hidden = '' if family==current else ' hidden'
        button = ''
        if list(owners.values()).count(family)>1:
            button = f'<button class="js-only" data-shelf="{group}" aria-pressed="false">Ver solo este estante</button>'
        blocks.append(f'<div class="shelf" data-parent="{family}"{hidden}>{head}{button}</div>')
    assert len(blocks)==9
    return ''.join(blocks)
