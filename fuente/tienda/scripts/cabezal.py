"""Cabezal compartido por todas las páginas del sitio."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'tools'))
from catalog import icon_svg


def bar(root, current='', store=False, home=False):
    """store: la página carga tienda.js y abre el pedido ahí mismo."""
    start = '' if home else root or './'
    links = [('talleres', start+'#talleres', 'Talleres'), ('catalogo', '#catalogo' if store else root+'catalogo/', 'Catálogo'),
             ('lampara', root+'lampara/', 'Lámparas'), ('a-medida', start+'#a-medida', 'A medida'),
             ('preguntas', start+'#preguntas', 'Cómo pedir'), ('guias', root+'guias/', 'Guías')]
    nav = ''.join(f'<a href="{url}"{" aria-current=true" if key==current else ""}>{label}</a>' for key, url, label in links)
    inside = f'{icon_svg("bolsa")}<span>Mi pedido</span><b>0</b>'
    order = f'<button class="order js-only" aria-haspopup="dialog">{inside}</button>' if store else \
        f'<a class="order" href="{root}catalogo/#pedido">{inside}</a>'
    return f'''<header class="bar"><div class="topline">
    <a href="{start or './'}" class="brand"><img src="{root}assets/px/glifo-oro.png" width="36" height="40" alt="">Creaciones del Mago</a>
    <nav aria-label="Principal" id="nav">{nav}</nav>
    <div class="tools">{order}<button class="burger" aria-label="Menú" aria-controls="nav" aria-expanded="false">{icon_svg("menu")}</button></div>
    </div></header>'''
