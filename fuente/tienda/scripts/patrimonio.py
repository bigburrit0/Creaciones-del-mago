"""Integra arte y textos del corte publicado. Las fuentes quedan intactas."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parents[1]
HOME = ''
INDEX = (WEB/'guias/index.html').read_text(encoding='utf8')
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
        fragment(':root {','html {').replace('"Mago Pixel"','Mago'),
        fragment('.custom {','/* ---'), fragment('.how {','/* ---'),
        fragment('.counter h2', '.temple--home {'), fragment('.lab {','/* ---'),
        fragment('.edge::before','/* ---'),
        css[css.index('.gcards {'):css.index('/* ---',css.index('.gcards {'))],
        (ROOT/'src/patrimonio.css').read_text(encoding='utf8')]
    (dest/'patrimonio.css').write_text('\n'.join(rules),encoding='utf8',newline='\n')


def section(key):
    i = HOME.index('<section id="'+key+'"')
    return HOME[i:HOME.index('</section>',i)+10]


def book(base):
    return local(re.search(r'<a class="guias-btn".*?</a>',HOME,re.S)[0],base)


def restored(base, home):
    cards = re.findall(r'<li class="gcard[^"]*">.*?</li>',INDEX,re.S)
    assert len(cards)>=34
    selected = ''.join(next(c for c in cards if '/guias/'+key+'/' in c)
                       for key in ['lamparas-impresas-en-3d','medidas-de-un-ajedrez','exhibidores-para-autitos-1-64'])
    reading = f"""<section class="reading" id="guias"><div class="sc-wrap">
    <div class="reading-title"><h2>Guías del taller</h2>
    <a href="guias/" class="btn">Ver las {len(cards)} guías →</a></div>
    <ul class="gcards">{selected}</ul></div></section>"""
    lab = section('lamparas').replace('id="lamparas"', 'id="taller-lamparas"')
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
