# arma pagina/index.html y GUIONES.md con los tiempos reales de cada plan
import json,html,re,os;os.makedirs('pagina',exist_ok=True)
from contenido import *
g=json.load(open('guion.json'));P={k:json.load(open('plan-%s.json'%k)) for k in g};e=html.escape
HAY=all(v['voz'] for p in P.values() for v in p['voz']);n1=lambda x:('%.1f'%x).replace('.',',')
def chips(l):return ' '.join('<a class="c %s" href="%s">%s · %s</a>'%(t.split()[0].lower().replace('é','e'),L[k][1],t,e(L[k][0])) if k else '<span class="c criterio">%s</span>'%t for t,k in l)
def filas(k):
    V=P[k]['voz'];o=[]
    for i,v in enumerate(V):
        a=0 if i==0 else v['t'];b=V[i+1]['t'] if i+1<len(V) else P[k]['dur'];m,im,so=G[k][v['id']];tx=v['txt'].replace('*','').split('|');q=[];z=0
        for nl in (v['bl'] or [len(tx)]):q.append(e(' '.join(tx[z:z+nl])));z+=nl
        tx=' / '.join(q)
        o.append((n1(a)+' a '+n1(b),m,im,v['di'],tx,so))
    return o
def tabla(k):return '<table class="stack guion"><thead><tr><th>Segundos<th>Momento<th>Qué se ve<th>Qué dice la voz<th>Texto en pantalla<th>Qué se oye</tr></thead><tbody>'+''.join('<tr><td class="t">%s</td><td><b>%s</b></td><td>%s</td><td class="di">%s</td><td>%s</td><td>%s</td></tr>'%(t,e(m),e(i),e(d),x,e(s)) for t,m,i,d,x,s in filas(k))+'</tbody></table>'
def pq(l):return '<ol class="pq">'+''.join('<li><h4>%s</h4><p>%s</p><p class="cs">%s</p></li>'%(e(a),e(b),chips(c)) for a,b,c in l)+'</ol>'
def copia(t,x,i):return '<div class="cop"><div><h4>%s</h4><button type="button" data-c="%s">Copiar</button></div><pre id="%s">%s</pre></div>'%(t,i,i,e(x))
nom={k:g[k]['nombre'] for k in g}
reel=lambda k:f'''<section class="band r {k}" id="{k}"><header><h2>{e(nom[k])}</h2><p class="mir">{e(g[k]['mirada'])}</p><p class="idea">{e(R[k]['idea'])}</p></header>
<h3>El guion</h3>{tabla(k)}
<h3>Por qué está hecho así</h3>{pq(R[k]['por'])}
<h3>Para publicarlo</h3><div class="cops">{copia('Texto de la publicación',R[k]['post'],'post-'+k)}{copia('Comentario fijado',R[k]['fijo'],'fijo-'+k)}</div></section>'''
aviso='' if HAY else '<p class="aviso"><span><b>Todavía no tienen la voz.</b> Los tiempos están calculados con el ritmo de tu voz de siempre. <a href="#publicar">Cómo habilitarla</a></span></p>'
voz='' if HAY else '''<li><h4>Habilitar la voz</h4><p>Es la misma de tus otros reels, pero necesita tu clave de Google y no la tengo en esta sesión. En claude.ai abrí el menú del entorno, en la barra de título de la sesión, y elegí <b>Edit</b> y después <b>Network secrets</b>. Agregá una con estos datos:</p><p><code>generativelanguage.googleapis.com</code> como sitio y <code>x-goog-api-key</code> como encabezado. La clave se pega solo ahí, nunca en el chat.</p><p>Con eso grabo la voz y vuelvo a sacar los tres videos: imagen y texto se acomodan solos a lo que dura cada frase.</p></li>'''
H=f'''<!DOCTYPE html><html lang="es-UY"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reels del Centenario</title>
<meta name="claude:search" content="Tres reels para promocionar una maqueta 3D del Estadio Centenario, con sus videos, los guiones segundo a segundo, el porqué de cada decisión con su fuente y los textos para publicar. Página de trabajo ilustrada en violeta, ámbar y crema, con carteles de papel y letras de píxeles.">
<style>
@font-face{{font-family:Bit;src:url(Bitcount-SemiBold.woff2);font-display:swap}}@font-face{{font-family:Ram;src:url(Rambla-Bold.woff2);font-weight:700;font-display:swap}}@font-face{{font-family:Ram;src:url(Rambla-Regular.woff2);font-weight:400;font-display:swap}}
:root{{color-scheme:light dark;--bg:light-dark(#F3E9D2,#180F30);--pap:light-dark(#FFFBF1,#271B46);--ink:light-dark(#211535,#F6EEDC);--sua:light-dark(#5a4d6e,#c4b8da);--lin:light-dark(#211535,#6a55a6);--az:light-dark(#5B3FA6,#b9a3f2)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 Ram,"Trebuchet MS",sans-serif;overflow-x:clip}}
html{{scroll-padding-top:20px}}a{{color:inherit}}img,video{{max-width:100%}}
.band{{padding-block:clamp(36px,5vw,72px);padding-inline:max(5vw,16px)}}.band>*{{max-width:1240px;margin-inline:auto}}
h1,h2{{font-family:Bit,Ram,sans-serif;font-weight:600;line-height:1.05;margin:0;text-wrap:balance}}h1{{font-size:clamp(36px,5.4vw,60px)}}h2{{font-size:clamp(32px,4.2vw,48px)}}h3{{font:700 24px/1.2 Ram,sans-serif;margin:44px auto 16px}}h4{{font:700 18px/1.3 Ram,sans-serif;margin:0 0 4px}}p{{margin:0 0 10px;max-width:68ch}}
.cab{{background:#271B46;color:#F6EEDC;position:relative;isolation:isolate}}.cab::before{{content:"";position:absolute;inset:0;z-index:-1;background:#4a3682;-webkit-mask:url(garabatos.webp) 0 0/900px;mask:url(garabatos.webp) 0 0/900px;opacity:.5}}
.cab h1+p{{font-size:19px;margin-top:14px}}
.band>p{{padding-right:max(0px,calc(100% - 82ch))}}.cab .aviso{{padding:0}}.aviso span{{display:inline-block;background:#FFBB48;color:#211535;padding:12px 18px;margin-top:8px}}
.vids{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,2.4vw,34px);margin-top:28px}}.vids figure{{margin:0}}.vids video{{display:block;width:100%;aspect-ratio:9/16;background:#180F30;border:5px solid #211535;box-shadow:8px 8px 0 #180F30}}
.vids figcaption{{margin-top:16px;font-size:16px;line-height:1.4}}.vids figcaption a{{font:600 25px/1.1 Bit,Ram,sans-serif;color:#FFBB48;display:block;margin-bottom:6px;text-underline-offset:5px;text-decoration-thickness:2px}}
.dif{{background:#FFBB48;color:#211535}}.dif h2{{margin-bottom:22px}}table{{border-collapse:collapse;width:100%}}th{{text-align:start;font-size:15px;padding:0 14px 8px 0;vertical-align:bottom}}td{{padding:12px 14px 12px 0;border-top:2px solid var(--lin);vertical-align:top;line-height:1.42}}.dif td{{border-color:#211535}}
.r header{{display:grid;gap:8px}}.mir{{color:var(--az);font-weight:700;margin:0}}.idea{{font-size:22px;line-height:1.35;margin:0}}
.guion .t{{white-space:nowrap;font-variant-numeric:tabular-nums}}.guion td{{font-size:16px}}.guion .di{{font-weight:700}}.guion th:nth-child(1){{width:112px}}.guion th:nth-child(2){{width:120px}}.guion th:nth-child(3){{width:26%}}.guion th:nth-child(4){{width:22%}}
.pq{{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:28px 40px}}.pq p{{margin:0 0 8px}}.cs{{display:flex;flex-wrap:wrap;gap:6px}}
.c{{font-size:14px;line-height:1.3;padding:4px 10px 5px;color:#211535;text-decoration:none;background:#e6dcc6;border:2px solid #211535}}a.c:hover,a.c:focus-visible{{text-decoration:underline}}.oficial{{background:#8fd0f2}}.estudio{{background:#cdbcf7}}.empresa{{background:#ffd27d}}.prensa{{background:#fff}}.guia{{background:#f3c1d6}}.anecdota{{background:#a9dfa3}}
.cops{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:20px;align-items:start}}.cop{{background:var(--pap);border:3px solid var(--lin);padding:16px 18px}}.cop>div{{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px}}pre{{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:16px;margin:0}}
button{{font:700 16px/1 Ram,sans-serif;min-height:44px;padding:0 18px;background:#FFBB48;color:#211535;border:3px solid #211535;cursor:pointer}}button:focus-visible,a:focus-visible{{outline:3px solid var(--az);outline-offset:3px}}button:active{{transform:translateY(1px)}}
.obreros,.tribuna{{background:var(--bg)}}.pasos{{background:light-dark(#FAF5E9,#211742)}}
.dos{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:36px 56px}}.dos ul,.lst{{list-style:none;margin-block:0;padding:0}}.dos ul{{margin-inline:0}}.dos li,.lst li{{border-top:2px solid currentColor;padding:14px 0}}.dos h3{{margin-top:0}}
.inv{{background:light-dark(#5B3FA6,#34246b);color:#fff}}.inv h2{{margin-bottom:26px}}.fin{{background:#FFBB48;color:#211535}}.fin .c{{background:#fff}}.fin h2{{margin-bottom:18px}}.fin .cop{{background:#FFFBF1;border-color:#211535}}.fin .lst{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:0 56px}}code{{background:#fff;color:#211535;padding:1px 6px;overflow-wrap:anywhere;font-size:15px}}
@media(max-width:760px){{.vids{{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin-inline:-16px;padding:0 16px 14px;max-width:none}}.vids figure{{flex:0 0 72%;scroll-snap-align:center}}}}
@media(max-width:900px){{.stack thead{{display:none}}.stack tr{{display:grid;padding-block:12px;border-top:2px solid var(--lin)}}.dif .stack tr{{border-color:#211535}}.stack td{{display:flow-root;border:0;padding:3px 0;padding-inline-start:8.4em}}.stack td::before{{content:attr(data-l);float:inline-start;width:8em;margin-inline-start:-8.4em;font-weight:400;color:var(--sua);font-size:.92em}}.dif .stack td::before{{color:#211535}}.guion tr{{grid-template-columns:auto 1fr;column-gap:12px}}.guion td{{grid-column:1/-1}}.guion td:nth-child(-n+2){{grid-column:auto;padding-inline-start:0}}.stack.guion td:nth-child(-n+2)::before{{display:none}}}}
</style><script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script></head><body>
<header class="band cab"><h1>Tres reels para tu maqueta del Centenario</h1><p>Los tres buscan lo mismo: que la gente se quede, le den ganas de tenerla y te escriba. Cada uno lo intenta desde otro lugar.</p>{aviso}
<div class="vids">{''.join(f'<figure><video controls playsinline preload="metadata" poster="{k}.jpg" src="{k}.mp4" aria-label="Reel {e(nom[k])}"></video><figcaption><a href="#{k}">{e(nom[k])}</a>{e(g[k]["mirada"])}. {n1(P[k]["dur"])} segundos.</figcaption></figure>' for k in g)}</div></header>
<section class="band dif"><h2>Qué cambia de uno a otro</h2><table class="stack"><thead><tr><th>Reel<th>A quién le habla<th>Qué lo hace quedarse<th>Qué comenta</tr></thead><tbody>{''.join(f'<tr><td><b>{e(nom[k])}</b></td><td>{e(R[k]["quien"])}</td><td>{e(R[k]["queda"])}</td><td>{e(R[k]["palabra"])}</td></tr>' for k in g)}</tbody></table>
<p style="margin-top:22px">Yo empezaría por el de las tribunas: es el más fácil de contestar y no hace falta saber nada de impresión 3D. Es mi opinión, no un dato.</p></section>
{''.join(reel(k) for k in g)}
<section class="band inv"><h2>En qué me basé</h2><div class="dos"><div><h3>Lo que dice Instagram</h3><ul>{''.join(f'<li><h4>{e(a)}</h4><p>{e(b)}</p><p class="cs">{chips([(OF,k)])}</p></li>' for a,b,k in OFI)}</ul></div><div><h3>Lo que cuenta la gente que hace esto</h3><ul>{''.join(f'<li><h4>{e(a)}</h4><p>{e(b)}</p><p class="cs">{chips([(AN,k)])}</p></li>' for a,b,k in ANE)}</ul></div></div></section>
<section class="band pasos"><h2>Cómo elegí el formato del guion</h2><p style="margin-top:14px">Instagram no publica una plantilla de guion y no encontré a nadie que haya medido cuál rinde más. Combiné cuatro cosas que sí tienen respaldo.</p>{pq(FMT)}
<h3>Qué cambió después de la revisión</h3><p>Un segundo revisor leyó los guiones sin saber por qué los había escrito así. Estos fueron los cambios principales.</p><table class="stack"><thead><tr><th>Decía<th>Ahora dice<th>Por qué</tr></thead><tbody>{''.join('<tr><td>%s</td><td><b>%s</b></td><td>%s</td></tr>'%tuple(map(e,r)) for r in REV)}</tbody></table>
<h3>Lo que no pude comprobar</h3><p>La red de este entorno no me dejó abrir casi ninguna de estas páginas. Leí lo que muestra el buscador de cada una, no el texto completo. Si vas a repetir un número en público, abrí antes el enlace.</p><p>Tampoco puedo asegurar cuánto van a rendir. Dejé afuera frases muy repetidas que no pude respaldar, como «el 85 % mira sin sonido» o «la duración ideal es de tantos segundos».</p></section>
<section class="band fin" id="publicar"><h2>Antes de publicar</h2><ul class="lst">{voz}
<li><h4>Sumar una foto o un video de la pieza impresa</h4><p>Es lo que más confianza da. Mientras no la tengas, los tres llevan el rótulo «Imagen 3D del diseño».</p></li>
<li><h4>Consultar por los derechos del estadio</h4><p>No encontré una regla clara para vender maquetas del Centenario, y la ley uruguaya protege también las obras de arquitectura. Preguntale a quien administra el estadio (CAFO) o a un abogado. No es un consejo legal.</p><p class="cs">{chips([(OF,'impo')])}</p></li>
<li><h4>Activar la etiqueta de IA</h4><p>Meta la pide cuando el audio suena real y está hecho con inteligencia artificial, como tu voz.</p><p class="cs">{chips([(OF,'ia')])}</p></li>
<li><h4>Contestar con el precio</h4><p>Es lo que promete el video. Instagram permite un solo mensaje privado por comentario, dentro de los siete días.</p>{copia('Mensaje privado',PRIV,'priv')}<p class="cs" style="margin-top:10px">{chips([(OF,'priv')])}</p></li>
<li><h4>Comparar cuál funciona</h4><p>Publicalos con dos o tres días de diferencia, a la misma hora. Mirá tres números: cuántos se van antes de los tres segundos, cuánto tiempo lo miran y cuántos lo envían. Si tu cuenta tiene los reels de prueba, usalos primero: los muestran a gente que no te sigue.</p><p class="cs">{chips([(OF,'skip'),(PR,'mos'),(OF,'trial')])}</p></li></ul></section>
<script>{{document.addEventListener('click',async ev=>{{const b=ev.target.closest('[data-c]');if(!b)return;const p=document.getElementById(b.dataset.c);try{{await navigator.clipboard.writeText(p.textContent);b.textContent='Copiado'}}catch{{const s=getSelection(),r=document.createRange();r.selectNodeContents(p);s.removeAllRanges();s.addRange(r);b.textContent='Seleccionado'}}setTimeout(()=>b.textContent='Copiar',1800)}});const v=[...document.querySelectorAll('video')];for(const x of v)x.addEventListener('play',()=>v.forEach(y=>y!==x&&y.pause()))}}</script></body></html>'''
open('pagina/index.html','w').write(H)
# el mismo contenido, en texto, para el repositorio
ch=lambda l:', '.join('%s: [%s](%s)'%(t,L[k][0],L[k][1]) if k else t for t,k in l);M=['# Tres reels para la maqueta del Estadio Centenario','','Los tiempos salen de `taller/plan-*.json`'+('.' if HAY else ' y son estimados: falta grabar la voz.'),'']
for k in g:
    M+=['## %s (%s, %s s)'%(nom[k],g[k]['mirada'],n1(P[k]['dur'])),'',R[k]['idea'],'','| Segundos | Momento | Qué se ve | Voz | Texto en pantalla | Sonido |','|---|---|---|---|---|---|']+['| '+' | '.join(html.unescape(c) for c in f)+' |' for f in filas(k)]+['','### Por qué','']+['- **%s** %s (%s)'%(a,b,ch(c)) for a,b,c in R[k]['por']]+['','### Texto de la publicación','','```',R[k]['post'],'```','','Comentario fijado: '+R[k]['fijo'],'']
M+=['## Formato del guion','']+['- **%s** %s (%s)'%(a,b,ch(c)) for a,b,c in FMT]+['','## Mensaje privado','',PRIV,'']
open('GUIONES.md','w').write('\n'.join(M));print('página',len(H)//1024,'KB')
