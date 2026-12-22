"""Editores locales. Una sola definición alimenta tarjetas, páginas y formularios."""
from html import escape
from pathlib import Path
import shutil, json, re, base64

SRC=Path(__file__).resolve().parents[1]/'src'
SITE='https://creacionesdelmago.com/'
TOOLS=[]
def add(slug,title,short,description,guide,src,helptext,action,fields):
    TOOLS.append(dict(id=slug,title=title,short=short,desc=description,guide=guide,src=src,
                      help=helptext,action=action,fields=fields))

# id, etiqueta, valor inicial, límites/unidad o lista de opciones o tipo
color=['color','Color','#f2a93b','paint']
add('garaje','Armá tu garaje','Garaje 1:64','Calculá cuántos módulos de seis plazas necesitás para exhibir tus autitos sueltos.',
'exhibidores-para-autitos-1-64','garaje','Medí el auto más grande y el espacio libre en la pared. La distribución es ilustrativa. Antes de imprimir, el taller verifica las medidas y la fijación.',
'Sumar un auto',[
 ['autos','Autitos',14,1,60,''],['columnas','Módulos por fila',3,1,5,''],color,
 ['pared','Ancho de pared disponible','', 'measure','cm'],['altura','Alto disponible','','measure','cm'],
 ['largo','Largo del auto mayor','','measure','mm'],['altoAuto','Alto del auto mayor','','measure','mm'],
 ['anchoAuto','Ancho del auto mayor','','measure','mm']])
add('litofania','Tu foto a contraluz','Litofanía','Convertí una foto en una placa con relieve. Probá cómo se vería con luz detrás.',
'litofanias-impresas-en-3d','litofoto','Tu foto se procesa en este dispositivo. Se descarta al cerrar la página y queda fuera del enlace. Adjuntala por separado si querés cotizar. La iluminación va aparte.',
'Cambiar la luz',[
 ['luz','Luz encendida',True],['curva','Placa curva',False],['ancho','Ancho',15,8,25,'cm'],
 ['contraste','Contraste',100,40,180,'%'],['zoom','Acercamiento',100,100,250,'%'],
 ['x','Encuadre horizontal',0,-100,100,'%'],['y','Encuadre vertical',0,-100,100,'%']])
add('llavero','Un llavero con tu nombre','Llavero','Escribí tu nombre y combiná letras y colores sobre una placa personalizada.',
'llaveros-personalizados-con-logo','insignias','Probá también con tildes y eñes. Para pedidos con logo, adjuntá la imagen autorizada al consultar. El taller confirma el tamaño de las letras y la resistencia de la argolla.',
'Cambiar el color',[
 ['nombre','Nombre','Mago','text',18],['fuente','Letra','Píxel',['Píxel','Redonda']],
 ['largo','Largo de placa',60,40,80,'mm'],['color','Placa','#986bf5','paint'],
 ['rival','Letras','#fff1cc','paint'],['cantidad','Cantidad',1,1,100,'']])
add('florero','Diseñá tu florero','Florero','Elegí la silueta, el color y el relieve para combinarlo con tu lámpara.',
'lamparas-impresas-en-3d','torno','Pensado para flores secas. Si vas a usar agua, pedí un recipiente interior y confirmá su medida. La impresión por sí sola puede filtrar.',
'Otra silueta',[
 ['forma','Silueta','Gota',['Gota','Ánfora','Cilindro']],['relieve','Relieve','Espiral',['Espiral','Ondas','Facetas']],
 ['color','Color','#68dcca','paint'],['alto','Altura',19,10,25,'cm'],['boca','Boca',6,4,10,'cm'],['giro','Torsión',92,0,180,'°'],['pareja','Ver junto a','Sin lámpara',['Sin lámpara','Luna','Colmena','Ola']]])
add('ajedrez','Tu ajedrez a medida','Ajedrez','Compará la base del rey con tu casilla, probá dos colores o pedí una pieza perdida.',
'medidas-de-un-ajedrez','tableros','Medí el lado de una casilla de tu tablero. La silueta es orientativa. Para una reposición adjuntá una foto y las medidas de otra pieza del juego.',
'Invertir colores',[
 ['pieza','¿Qué necesitás?','Juego completo',['Juego completo','Rey','Reina','Alfil','Torre','Caballo','Peón']],
 ['casilla','Lado de la casilla',45,28,60,'mm'],['rey','Altura del rey',82,45,120,'mm'],
 ['color','Primer bando','#fff1cc','paint'],['rival','Segundo bando','#7458ba','paint'],['tablero','Incluir tablero',True]])
add('podio','Armá el podio','Medallas','Prepará las medallas de tu torneo con una inscripción y la cantidad por puesto.',
'trofeos-y-medallas-impresos-en-3d','insignias','Revisá la fecha con el taller antes de confirmar. Para personalizar cada medalla, enviá los nombres por separado. Pedí una muestra si necesitás comprobar la cinta.',
'Otro emblema',[
 ['nombre','Torneo','Copa Sur','text',18],['emblema','Emblema','Estrella',['Estrella','Corona','Rayo']],
 ['color','Cinta','#986bf5','paint'],['puestos','Puestos',3,1,3,''],['equipo','Jugadores por puesto',5,1,30,''],
 ['diametro','Diámetro',65,45,90,'mm'],['fecha','Fecha del evento','','date']])
add('maceta','Una maceta a medida','Cubremaceta','Ingresá las medidas de tu maceta de vivero y mirá cómo queda dentro de la cubierta.',
'macetas-autorregables-impresas-en-3d','torno','Medí el diámetro exterior del borde y de la base. El taller ajusta las holguras. Si va al exterior, consultá por PETG y drenaje.',
'Ver el interior',[
 ['borde','Borde',16,8,22,'cm'],['base','Base',12,5,20,'cm'],['alto','Altura',14,6,22,'cm'],
 ['color','Color','#ed7952','paint'],['corte','Ver el interior',False],['drenaje','Con desagüe',True]])
add('pasacables','Ordená los cables','Pasacables','Elegí un aro y su tapa según el agujero y el espesor del escritorio.',
'escritorio-ordenado-impreso-en-3d','torno','Medí en milímetros el hueco existente, de borde a borde. El armado ilustra cómo pasan los cables. Confirmá el ajuste y el tamaño de tus conectores con el taller.',
'Mover la tapa',[
 ['abierto','Separar la tapa',False],['diametro','Diámetro del agujero',60,35,90,'mm'],
 ['espesor','Espesor de la mesa',25,12,45,'mm'],['color','Color','#68dcca','paint']])
add('cajon','Diseñá tu organizador','Organizador','Distribuí compartimentos en una cuadrícula de 42 mm según el interior de tu cajón.',
'escritorio-ordenado-impreso-en-3d','tableros','Medí el interior útil y revisá la altura al cerrar. El espacio sobrante se calcula antes de ajustar las holguras. Las bases grandes se hacen por partes.',
'Otra división',[
 ['ancho','Ancho interior',300,100,600,'mm'],['fondo','Fondo interior',200,100,500,'mm'],['alto','Altura de la bandeja',45,25,100,'mm'],
 ['columnas','Divisiones a lo ancho',3,1,14,''],['filas','Divisiones al fondo',2,1,11,''],color])
add('rambla','La rambla en relieve','Cuadro en relieve','Componé un paisaje de Montevideo y mové la luz para descubrir sus sombras.',
'que-mandar-para-pedir-una-pieza-en-3d','insignias','Las escenas son interpretaciones originales de la costa. El taller confirma el sistema de montaje y los colores disponibles. La iluminación es simulada.',
'Mover el sol',[
 ['paisaje','Paisaje','Faro',['Faro','Veleros','Ciudad']],['sol','Luz lateral',25,0,100,'%'],
 ['color','Cielo','#986bf5','paint'],['ancho','Ancho',22,12,25,'cm'],['profundidad','Relieve',5,2,10,'mm']])

GUIDES = dict(pasacables='pasacables-para-agujero-de-escritorio',
              rambla='mapa-en-relieve-de-montevideo', llavero='llaveros-con-nombre-para-mochilas',florero='floreros-impresos-en-3d',cajon='organizador-de-cajon-a-medida')
def data(tools):
    return '<script type="application/json" id="workshops">'+json.dumps(tools, ensure_ascii=False, separators=(',',':'))+'</script>'

def shelf(icons):
    cards=[]
    for t in TOOLS:
        k=t['id']
        cards.append(f'''<div class="bench" data-tool="{k}">
        <a href="talleres/{k}/index.html" class="go-tool">
          <div class="stage"><canvas width="900" height="560" aria-hidden="true"></canvas></div>
          <h3>{t["short"]}<span aria-hidden="true">{icons["RIGHT"]}</span></h3>
        </a>
        <div class="bench-actions"><button type="button" class="try js-only">{t["action"]}</button><output></output></div>
        </div>''')
    return f'''<section id="talleres" aria-labelledby="design-title">
    <div class="wrap"><div class="design-head"><h2 id="design-title">Diseñá tu pieza</h2>
    <span id="place" class="sr-only" aria-live="polite"></span></div>
    <div class="carousel" role="group" aria-label="Talleres interactivos">
    <button class="rail-arrow js-only" id="back-tool" aria-label="Taller anterior" title="Taller anterior" aria-controls="tool-list">{icons["LEFT"]}</button>
    <div id="tool-list" class="rail" tabindex="0">{''.join(cards)}</div>
    <button class="rail-arrow js-only" id="more-tools" aria-label="Taller siguiente" title="Taller siguiente" aria-controls="tool-list">{icons["RIGHT"]}</button>
    </div></div></section>
    {data(TOOLS)}<script src="estudio.js" defer></script>'''

def build(dest,icons):
    for asset in ['estudio.css','estudio.js','estrellas.svg', *sorted(set(t['src']+'.js' for t in TOOLS))]:
        shutil.copy2(SRC/asset,dest/asset)
    for i,t in enumerate(TOOLS):
        k=t['id']
        folder=dest/'talleres'/k
        folder.mkdir(exist_ok=True,parents=True)
        url=SITE+'talleres/'+k+'/'
        title=t['short']+' en 3D en Uruguay | Creaciones del Mago'
        guide=GUIDES.get(k,t['guide'])
        if not (dest/'guias'/guide/'index.html').is_file():
            guide=t['guide']
        related=''.join(f'<a href="../{other["id"]}/index.html">{other["short"]}</a>' for other in TOOLS if other!=t)
        ld=json.dumps({'@context':'https://schema.org','@type':'WebPage','name':title,'url':url,'description':t['desc'],'inLanguage':'es-UY','isPartOf':{'@type':'WebSite','url':SITE,'name':'Creaciones del Mago'}},ensure_ascii=False)
        upload='''<div class="photo-loader"><label for="photo">Elegí una foto de tu dispositivo</label>
        <input type="file" id="photo" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG o WebP · Hasta 15 MB</small>
        <button type="button" id="forget" hidden>Quitar foto</button><span role="status" id="photo-status"></span></div>''' if k=='litofania' else ''
        header=f'''<!doctype html><html lang="es-UY"><head>
        <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#170e2e">
        <title>{title}</title><meta name="description" content="{t["desc"]}">
        <link rel="canonical" href="{url}"><meta property="og:title" content="{title}">
        <meta property="og:description" content="{t["desc"]}"><meta property="og:url" content="{url}">
        <script type="application/ld+json">{ld}</script>
        <link rel="icon" href="../../assets/px/favicon.png"><link rel="stylesheet" href="../../tienda.css">
        <link rel="stylesheet" href="../../estudio.css"><link rel="stylesheet" href="../../movimiento.css">
        <script>addEventListener("pagereveal",e=>{{let q;try{{q=sessionStorage.getItem("quiet")==="1"}}catch{{}}if(q&&e.viewTransition)e.viewTransition.skipTransition()}})</script>{data([t])}
        <script defer src="../../{t["src"]}.js"></script><script defer src="../../estudio.js"></script></head>'''
        html=header+f'''<body class="studio" data-tool="{k}">
        <header class="bar"><div class="wrap topline">
        <a class="brand" href="../../index.html"><img src="../../assets/px/glifo-oro.png" width="36" height="40" alt="">Creaciones del Mago</a>
        <a href="../../index.html#talleres" class="all-tools">{icons["LEFT"]} Talleres</a></div></header>
        <main class="wrap">
        <div class="studio-head"><h1>{t["title"]}</h1><p>{t["desc"]}</p></div>
        <div class="desk">
        <div class="preview">
          <div class="stage">
            <canvas id="model" width="900" height="560" aria-label="Vista previa de {t['short']}. Usá las flechas para girar." tabindex="0"></canvas>
            <div class="view-tools js-only"><button id="prev-view" aria-label="Girar hacia la izquierda">{icons['LEFT']}</button>
            <button type="button" id="front">De frente</button><button type="button" id="spin">Girar</button>
            <button id="next-view" aria-label="Girar hacia la derecha">{icons['RIGHT']}</button></div>
          </div>
          <output id="result" aria-live="polite"></output>
          <div class="editor-tools js-only"><button id="undo">Deshacer</button><button id="redo">Rehacer</button><button id="restore">Reiniciar</button><button id="download">Guardar PNG</button></div>
        </div>
        <section class="controls" aria-label="Personalizar diseño">
        <noscript>Activá JavaScript para cambiar las opciones o consultá directamente al taller.</noscript>
        {upload}<div id="options"></div>
        <p id="warning" role="status"></p>
        <p class="estimate">Vista orientativa. Te confirmo medidas, precio y fecha antes de imprimir.</p>
        <a class="btn primary" id="quote" href="https://wa.me/59892104419" rel="noopener" target="_blank">{icons["CHAT"]}Cotizar por WhatsApp</a>
        <details class="recipe js-only"><summary>Guardar o recuperar diseño</summary>
        <p>Guardá el código y pegalo acá para abrirlo en otro dispositivo con el mismo taller. El código excluye fotos, nombres y fechas.</p>
        <label for="code">Código de diseño</label><textarea rows="2" id="code" spellcheck="false" maxlength="2200"></textarea>
        <div><button id="copy-design">Copiar código</button><button id="load-design">Aplicar código</button></div>
        <p id="feedback" role="status"></p></details>
        </section></div>
        <div class="studio-help"><h2>Antes de imprimir</h2><p>{t["help"]}</p>
        <a class="text-link" href="../../guias/{guide}/index.html">Leer la guía del taller {icons["RIGHT"]}</a></div>
        <nav class="others" aria-label="Otros talleres"><h2>Seguí creando</h2>{related}<a href="../../index.html#lamparas">Lámparas</a></nav>
        </main></body></html>'''
        if k=='florero':
            lamps={name:'data:image/png;base64,'+base64.b64encode((dest/(name.lower()+'-on.png')).read_bytes()).decode() for name in ('Luna','Colmena','Ola')}
            html=html.replace('</head>','<script type="application/json" id="pairs">'+json.dumps(lamps)+'</script></head>')
        (folder/'index.html').write_text(html,encoding='utf8',newline='\n')
