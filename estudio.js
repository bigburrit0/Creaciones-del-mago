(()=>{
"use strict";
const $=(q,scope=document)=>scope.querySelector(q);
const all=(q,scope=document)=>[...scope.querySelectorAll(q)];
const tools=JSON.parse($('#workshops').textContent);
const root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const ease=getComputedStyle(root).getPropertyValue('--ease-out').trim();
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const pairs={Luna:{forma:'Gota',relieve:'Espiral',color:'#fff1cc',giro:112},Colmena:{forma:'Ánfora',relieve:'Facetas',color:'#f2a93b',giro:0},Ola:{forma:'Cilindro',relieve:'Ondas',color:'#487eea',giro:30}};
const lamps={};
const initial=t=>Object.fromEntries(t.fields.map(f=>[f[0],f[2]]));
const inks=['#f2a93b','#986bf5','#68dcca','#ed7952','#fff1cc','#393356','#487eea','#df578f','#7458ba'];
const view=id=>({garaje:.24,llavero:-.39,litofania:-.23,ajedrez:-.5,cajon:-.42,rambla:.19}[id]??.42);
function encode(t,s){
 const params={};
 for(const [name,,value,type] of t.fields){
   if(!['date','text'].includes(type)&&s[name]!==value)params[name]=s[name];
 }
 return btoa(JSON.stringify([1,t.id,params])).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'');
}
function decode(t,code){
 const [v,id,params]=JSON.parse(atob(code.trim().replaceAll('_','/').replaceAll('-','+')));
 if(v!==1||id!==t.id||!params||typeof params!=='object'||Array.isArray(params))throw Error();
 const result=initial(t);
 for(const [name,x] of Object.entries(params)){
   const f=t.fields.find(f=>f[0]===name);
   if(!f)throw Error();
   const [,,value,type,hi]=f;
   const valid=typeof value==='boolean'?typeof x==='boolean':
     Array.isArray(type)?type.includes(x):
     type==='paint'?typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x):
     type==='measure'?typeof x==='string'&&/^\d{1,4}(\.\d)?$/.test(x)&&Number(x)>0:
     typeof type==='number'&&Number.isInteger(x)&&x>=type&&x<=hi;
   if(!valid)throw Error();
   result[name]=x;
 }
 return result;
}
function paint(el,t,s,a,quick=false,entry=1){
 const id=t.id;
 if(id==='florero'&&s.pareja!=='Sin lámpara'){
   const lamp=lamps[s.pareja]??=new Image();
   if(!lamp.src){
     lamp.onload=()=>redraw();
     lamp.src=JSON.parse($('#pairs').textContent)[s.pareja];
   }
   const buffer=el.tornoBuffer??=document.createElement('canvas');
   if(buffer.width!==(quick?450:900)){buffer.width=quick?450:900;buffer.height=quick?280:560}
   window.torno(buffer,id,s,a);
   if(el.width!==900){el.width=900;el.height=560}
   const ctx=el.getContext('2d');ctx.clearRect(0,0,900,560);
   ctx.drawImage(buffer,268,104,700,436);
   if(lamp.naturalWidth){
     const glow=ctx.createRadialGradient(262,256,42,262,256,240);
     glow.addColorStop(0,'#ffd37966');glow.addColorStop(1,'#ffc03400');ctx.fillStyle=glow;ctx.fillRect(0,0,520,560);
     ctx.imageSmoothingEnabled=false;
     if(s.pareja==='Colmena'){ctx.fillStyle='#d39659';ctx.fillRect(255,0,6,68)}
     ctx.drawImage(lamp,17,s.pareja==='Colmena'?18:52,480,480);ctx.imageSmoothingEnabled=true
   }
   return;
 }
 if(t.src==='torno'){
   const size=quick?450:900;
   if(el.width!==size){el.width=size;el.height=size*560/900}
 }
 if(id==='garaje')window.garaje(el,s,a,entry);
 else if(id==='litofania')window.litofoto.render(el,s,a);
 else window[t.src](el,id,s,a);
}
function summary(id,s){
 switch(id){
 case 'garaje':{
   const n=Math.ceil(s.autos/6),free=n*6-s.autos;
   return n+(n===1?' módulo':' módulos')+' · '+(6*n)+' plazas · '+free+(free===1?' libre':' libres')
 }
 case 'litofania':return s.ancho+' × '+(s.ancho*.75)+' cm · '+(s.curva?'Curva':'Plana')+(window.litofoto.hasPhoto()?'':' · Muestra');
 case 'llavero':return s.largo+' mm · '+s.cantidad+(s.cantidad===1?' unidad':' unidades');
 case 'florero':return s.forma+' · '+s.alto+' cm · '+s.relieve;
 case 'ajedrez':return 'Base estimada del rey '+(s.rey*.42).toFixed(1)+' mm · Casilla '+s.casilla+' mm';
 case 'podio':return (s.puestos*s.equipo)+' medallas · '+s.equipo+' por puesto';
 case 'maceta':return 'Borde de '+s.borde+' cm · Base de '+s.base+' cm';
 case 'pasacables':return 'Ø '+s.diametro+' mm · Mesa de '+s.espesor+' mm';
 case 'cajon':return s.columnas*s.filas+' espacios · Sobran '+s.ancho%42+' × '+s.fondo%42+' mm';
 case 'rambla':return s.paisaje+' · '+s.ancho+' × '+(s.ancho*.625).toFixed(1)+' cm'
 }
}
function pulse(el){
 if(!reduce.matches&&!root.classList.contains('quiet'))el.animate([{transform:'translateY(4px) scale(.975)',opacity:.78},{transform:'none',opacity:1}],{duration:220,easing:ease})
}
function sparks(el){
 if(reduce.matches||root.classList.contains('quiet'))return;
 for(let i=0;i<12;i++){
  const star=document.createElement('i');star.className='pix-spark';el.append(star);
  const rad=i*Math.PI/6, dist=65+Math.random()*100;
  star.animate([{transform:'translate(0,0)',opacity:0},{opacity:1,offset:.16},
   {transform:'translate('+Math.round(Math.cos(rad)*dist)+'px,'+Math.round(Math.sin(rad)*dist-34)+'px) scale(.6)',opacity:0}],
   {duration:600+40*(i%5),easing:ease}).onfinish=()=>star.remove()
 }
}
function displayShelf(){
 const rail=$('.rail'),cards=all('.bench'),cache={};
 const back=$('#back-tool'),next=$('#more-tools');
 function update(){
  const box=rail.getBoundingClientRect();
  const visible=cards.filter(card=>{
    const r=card.getBoundingClientRect();
    return r.left>=box.left-5 && r.right<=box.right+5
  });
  back.disabled=rail.scrollLeft<=6;
  next.disabled=rail.scrollWidth-rail.scrollLeft-rail.clientWidth<=6;
  if(visible.length){
    const first=cards.indexOf(visible[0])+1,last=first+visible.length-1;
    const label=(first===last?'Taller '+first:'Talleres '+first+' a '+last)+' de '+cards.length;
    if($('#place').textContent!==label)$('#place').textContent=label
  }
 }
 const scroll=(dir,keyboard=false)=>{
   const step=cards[1].offsetLeft-cards[0].offsetLeft;
   rail.scrollBy({left:dir*step,behavior:keyboard||reduce.matches||root.classList.contains('quiet')?'instant':'smooth'})
 };
 back.onclick=e=>scroll(-1,!e.detail);next.onclick=e=>scroll(1,!e.detail);
 rail.onkeydown=e=>{
   if(e.target!==rail||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();scroll(({ArrowLeft:-1,ArrowRight:1,Home:-cards.length,End:cards.length})[e.key],true)
 };
 rail.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();
 function load(src){
   if(!cache[src])cache[src]=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=src+'.js';
    script.onload=resolve;script.onerror=reject;document.head.append(script)
   });
   return cache[src]
 }
 async function setup(card){
  if(card.dataset.init)return;
  card.dataset.init='1';
  const t=tools.find(v=>v.id===card.dataset.tool),id=t.id,s=initial(t);
  const a=$('a',card),btn=$('button',card),cv=$('canvas',card),out=$('output',card);
  btn.disabled=true;
  try{await load(t.src);await document.fonts.ready}catch{out.textContent='Abrí el taller';return}
  const refresh=()=>{
    paint(cv,t,s,view(id),true);
    out.textContent=({garaje:s.autos+' autos',litofania:s.luz?'Encendida':'Apagada',llavero:s.largo+' mm',
       florero:s.forma,ajedrez:s.casilla+' mm',podio:s.emblema,maceta:s.corte?'En corte':'Exterior',
       pasacables:s.abierto?'Abierta':'Cerrada',cajon:s.columnas*s.filas+' espacios',rambla:'Luz '+s.sol+'%'})[id];
  };
  refresh();btn.disabled=false;card.classList.add('loaded');
  let swivel=0;
  function rotateTo(target){
    if(reduce.matches||root.classList.contains('quiet'))return;
    const start=performance.now(),origin=Number(card.dataset.angle||view(id));
    cancelAnimationFrame(swivel);
    function updateView(now){
     const p=clamp((now-start)/260,0,1);
     const angle=origin+(target-origin)*(1-(1-p)**3);
     card.dataset.angle=String(angle);
     paint(cv,t,s,angle,true);
     if(p<1)swivel=requestAnimationFrame(updateView)
    }
    swivel=requestAnimationFrame(updateView)
  }
  if(matchMedia('(hover:hover) and (pointer:fine)').matches){
   a.onpointerenter=()=>rotateTo(view(id)+.42);
   a.onpointerleave=()=>rotateTo(view(id))
  }
  btn.onclick=()=>{
    switch(id){
     case 'garaje':s.autos=s.autos===60?1:s.autos+1;break;
     case 'litofania':s.luz=!s.luz;break;
     case 'llavero':s.color=inks[(inks.indexOf(s.color)+1)%inks.length];if(s.color===s.rival)s.color=inks[5];break;
     case 'florero':s.forma=({Gota:'Ánfora',Ánfora:'Cilindro',Cilindro:'Gota'})[s.forma];break;
     case 'ajedrez':[s.color,s.rival]=[s.rival,s.color];break;
     case 'podio':s.emblema=({Estrella:'Corona',Corona:'Rayo',Rayo:'Estrella'})[s.emblema];break;
     case 'maceta':s.corte=!s.corte;break;
     case 'pasacables':s.abierto=!s.abierto;break;
     case 'cajon':s.columnas=s.columnas%7+1;break;
     case 'rambla':s.sol=(s.sol+25)%125;break
    }
    a.hash='d='+encode(t,s);refresh();pulse(cv)
  }
 }
 const io=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){
   io.unobserve(entry.target);setup(entry.target)
 }},{rootMargin:'180px 150px'});
 cards.forEach(card=>{io.observe(card);card.addEventListener('focusin',()=>setup(card))});
 const art=$('.lamp-art');
 $('.lamp-switch').addEventListener('click',()=>sparks(art));
 all('.picker button').forEach(b=>b.addEventListener('click',()=>sparks(art)));
 const atelier=$('.atelier');
 const sky=$('.stars');
 const comet=document.createElement('b');comet.className='comet';sky.append(comet);
 const glints=document.createElement('span');glints.className='ripples';sky.append(glints);
 for(let i=0;i<14;i++){
  const ripple=document.createElement('b');
  ripple.style.cssText='left:'+(5+(i*23)%86)+'%;top:'+((i*19)%88)+'%;animation-delay:'+(-i*.27)+'s';
  glints.append(ripple)
 }
 requestAnimationFrame(()=>sparks(art));
 const motes=document.createElement('span');motes.className='sky-motes';sky.append(motes);
 for(let i=0;i<24;i++){
  const m=document.createElement('i');
  m.style.cssText='left:'+((13+i*31)%92)+'%;top:'+(7+(i*17)%61)+'%;animation-delay:'+(-i*.34)+'s';
  motes.append(m)
 }

 const pause=document.createElement('button');pause.className='motion-switch';
 const paused=()=>{try{return sessionStorage.getItem('quiet')==='1'}catch{return false}};
 function setQuiet(flag){
   root.classList.toggle('quiet',flag);
   pause.title=flag?'Activar animaciones':'Pausar animaciones';
   pause.setAttribute('aria-label',pause.title);
   pause.textContent=flag?'▶':'Ⅱ';
   try{sessionStorage.setItem('quiet',flag?'1':'0')}catch{}
 }
 setQuiet(paused());pause.onclick=()=>setQuiet(!root.classList.contains('quiet'));atelier.append(pause);
 const live=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('asleep',!e.isIntersecting)));
 live.observe(atelier);live.observe($('.lab'));
}
if($('#talleres')){displayShelf();return}
const t=tools[0],id=t.id,cv=$('#model'),options=$('#options');
let s=initial(t),a=view(id),frame=0,loadId=0;
const undo=[],redo=[];
const isQuiet=()=>reduce.matches||root.classList.contains('quiet');
try{root.classList.toggle('quiet',sessionStorage.getItem('quiet')==='1')}catch{}
function incoming(){
 if(id==='florero'&&location.hash.startsWith('#pareja=')){
   const pair=Object.keys(pairs).find(n=>n.toLowerCase()===location.hash.slice(8));
   if(pair)Object.assign(s,pairs[pair],{pareja:pair});
   return
 }
 if(!location.hash.startsWith('#d='))return;
 try{s=decode(t,location.hash.slice(3))}catch{$('#feedback').textContent='El enlace no corresponde a este taller. Se abrió el ejemplo.'}
}
incoming();
const maxFor=(name,max)=>id==='cajon'&&['columnas','filas'].includes(name)?Math.floor(s[name==='columnas'?'ancho':'fondo']/42):max;
function control([name,label,value,type,hi,unit]){
 const row=document.createElement('div'),caption=document.createElement('label');
 const input=document.createElement(Array.isArray(type)?'select':'input');
 row.className='option';input.id='f-'+name;caption.htmlFor=input.id;caption.textContent=label;
 row.append(caption,input);
 if(Array.isArray(type)){
  for(const item of type)input.add(new Option(item,item));
 }else if(typeof value==='boolean'){
  row.classList.add('check');input.type='checkbox';
 }else if(type==='paint'){
  input.type='color';const colors=document.createElement('div');colors.className='inks';
  const hues=['Ámbar','Violeta','Menta','Terracota','Marfil','Grafito','Azul','Rosa','Ciruela'];
  inks.slice(0,8).forEach((hex,i)=>{
    const b=document.createElement('button');b.style.background=hex;b.dataset.ink=hex;b.title=hues[i];
    b.setAttribute('aria-label',label+' '+hues[i]);
    b.onclick=()=>{change(name,hex);pulse(cv)};colors.append(b)
  });
  colors.append(input);row.append(colors);
 }else if(type==='text'){input.type='text';input.maxLength=hi;input.autocomplete='off'}
 else if(type==='date'){input.type='date'}
 else if(type==='measure'){
  input.type='number';input.min='.1';input.step='.1';input.max='9999';input.placeholder=hi+' · opcional';input.inputMode='decimal'
 }else{
  input.type='range';input.min=type;input.max=hi;
  row.classList.add('range');const readout=document.createElement('output');readout.htmlFor.add(input.id);row.append(readout);
 }
 const read=()=>input.type==='checkbox'?input.checked:input.type==='range'?Number(input.value):input.value;
 let start;
 input.oninput=()=>{
   if(type==='measure'&&input.value&&!input.checkValidity()){input.setCustomValidity('');return}
   if(!start){start={...s};remember(start)}
   s[name]=read();
   if(name==='pareja'&&pairs[s.pareja])Object.assign(s,pairs[s.pareja]);
   sync(name,true);
 };
 input.onchange=()=>{
   if(type==='measure'&&!input.checkValidity()){input.value=s[name];$('#feedback').textContent='Revisá la medida.'}

   start=null;sync(name);
 };
 if(type==='measure'){
    let details=$('.measures');
    if(!details){details=document.createElement('details');details.className='measures';details.innerHTML='<summary>Medidas para verificar el encastre</summary>';options.append(details)}
    details.append(row)
 }else options.append(row)
}
t.fields.forEach(control);
function remember(state){
 undo.push(state);if(undo.length>50)undo.shift();redo.length=0
}
function change(name,value){remember({...s});s[name]=value;sync()}
function draw(quick=false,entry=1){
 paint(cv,t,s,a,quick,entry)
}
function redraw(quick=false){
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>draw(quick))
}
function info(){
 let warning='';
 if(id==='florero'&&s.pareja!=='Sin lámpara')warning='La lámpara es una referencia visual. La consulta es por el florero.';
 if(id==='garaje'&&s.columnas>Math.ceil(s.autos/6))warning='Se muestran solo los módulos necesarios.';
 if(id==='maceta'&&s.base>=s.borde)warning='La base debe ser menor que el borde para esta cubierta. Revisá las medidas.';
 if(id==='ajedrez'&&s.rey*.42>s.casilla*.9)warning='El rey queda muy justo. Probá con una casilla mayor o un rey más bajo.';
 if(s.rival===s.color&&s.rival)warning='Elegí colores distintos para que se distingan.';
 if('nombre' in s&&!s.nombre.trim())warning='Completá el nombre antes de cotizar.';
 if(id==='llavero'&&s.nombre.length>s.largo/5)warning='El texto puede quedar chico. Probá una placa más larga o un nombre corto.';
 if(id==='cajon'&&Math.max(s.ancho,s.fondo)>250)warning='El taller divide la base en módulos de hasta 25 cm.';
 if(id==='litofania'&&window.litofoto.hasPhoto())warning='Tu foto queda en este dispositivo. Adjuntala aparte en WhatsApp.';
 $('#warning').textContent=warning;
 const total=summary(id,s);$('#result').textContent=total;
 const message=['Hola, me gustaría cotizar este diseño de '+t.short.toLowerCase()+'.',total];
 for(const [key,label,,,hi,unit] of t.fields){
   const val=s[key];if(val==='')continue;
   message.push(label+' · '+(typeof val==='boolean'?(val?'Sí':'No'):val)+(unit?' '+unit:typeof hi==='string'?' '+hi:''))
 }
 if(id==='litofania')message.push('Te paso la foto por separado.');
 message.push('¿Me confirmás las medidas, el precio y la fecha?');
 const code=encode(t,s);$('#code').value=code;
 if(location.protocol==='https:')message.push(location.origin+location.pathname+'#d='+code);
 $('#quote').href='https://wa.me/59892104419?text='+encodeURIComponent(message.join('\n'));
}

let cap=Number(s.abierto),capFrame;
function sync(changed,quick=false){
 for(const [name,,,kind,hi,unit] of t.fields){
  const field=$('#f-'+name),row=field.closest('.option');
  if(field.type==='range'){
   field.max=maxFor(name,hi);s[name]=Math.min(+field.max,s[name]);
   $('output',row).value=s[name]+(unit?' '+unit:'')
  }
  if(field.type==='checkbox')field.checked=s[name];
  else if(field.value!==String(s[name]))field.value=s[name];
  if(kind==='paint')all('[data-ink]',row).forEach(b=>b.setAttribute('aria-pressed',String(s[name]===b.dataset.ink)))
 }
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;info();
 if(id==='pasacables'&&cap!==Number(s.abierto)&&!isQuiet()){
   cancelAnimationFrame(capFrame);const origin=cap,goal=Number(s.abierto),begin=performance.now();
   function lift(now){
     const u=clamp((now-begin)/260,0,1);
     cap=origin+(goal-origin)*(1-(1-u)**3);
     paint(cv,t,{...s,separacion:cap},a,u<1);
     if(u<1)capFrame=requestAnimationFrame(lift)
   }
   capFrame=requestAnimationFrame(lift)
 }else redraw(quick);
}
function travel(from,to){
 if(!from.length)return;
 to.push(s);s=from.pop();sync()
}
$('#undo').onclick=()=>travel(undo,redo);
$('#redo').onclick=()=>travel(redo,undo);
$('#restore').onclick=()=>{remember({...s});s=initial(t);a=view(id);sync()};
$('#load-design').onclick=()=>{
 try{
   const result=decode(t,$('#code').value);remember({...s});s=result;sync();
   $('#feedback').textContent='Diseño recuperado. Los datos personales quedan fuera del código.'
 }catch{$('#feedback').textContent='Código inválido. Usá el código de este mismo taller.'}
};
$('#copy-design').onclick=async()=>{
 const code=$('#code');code.value=encode(t,s);
 try{await navigator.clipboard.writeText(code.value);$('#feedback').textContent='Código copiado.'}
 catch{code.select();$('#feedback').textContent='Código seleccionado. Elegí Copiar.'}
};
$('#download').onclick=()=>{
 draw();const copy=document.createElement('canvas');copy.width=900;copy.height=560;
 const ctx=copy.getContext('2d');ctx.fillStyle='#241943';ctx.fillRect(0,0,900,560);ctx.drawImage(cv,0,0);
 const save=document.createElement('a');save.download='mago-'+id+'.png';save.href=copy.toDataURL();save.click()
};
if(id==='litofania'){
 const input=$('#photo'),forget=$('#forget'),status=$('#photo-status');
 input.onchange=async()=>{
   if(!input.files[0])return;
   const active=++loadId;status.textContent='Preparando imagen…';
   try{await window.litofoto.load(input.files[0]);if(active===loadId)status.textContent='Foto lista.'}
   catch(e){if(active===loadId){input.value='';status.textContent='No se pudo abrir. Probá con otra imagen JPG, PNG o WebP de hasta 15 MB.'}}
   if(active===loadId){forget.hidden=!window.litofoto.hasPhoto();sync()}
 };
 forget.onclick=()=>{loadId++;input.value='';window.litofoto.reset();forget.hidden=true;status.textContent='Foto eliminada de esta vista.';sync()};
}
const full=['ajedrez','cajon','florero','maceta','pasacables'].includes(id);
const limit=x=>full?x:clamp(x,-1.1,1.1);
let drag;
cv.onpointerdown=e=>{if(!e.isPrimary)return;drag=[e.clientX,a];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drag||!e.isPrimary)return;a=limit(drag[1]+(e.clientX-drag[0])/cv.clientWidth*(full?5:3));redraw(true)};
cv.onlostpointercapture=()=>{drag=null;redraw()};
const turn=dir=>{a=dir?limit(a+dir*.32):0;redraw()};
$('#spin').onclick=()=>{
 if(isQuiet()){turn(1);return}
 cancelAnimationFrame(frame);
 const begin=performance.now(),origin=a,period=full?1850:1300;
 function spin(now){
   const p=clamp((now-begin)/period,0,1);
   a=full?origin+Math.PI*(1-Math.cos(p*Math.PI)):origin*Math.cos(p*Math.PI*2)+.87*Math.sin(p*Math.PI*2);
   a=limit(a);draw(p<1);
   if(p<1)frame=requestAnimationFrame(spin)
 }
 frame=requestAnimationFrame(spin)
};
$('#prev-view').onclick=()=>turn(-1);$('#next-view').onclick=()=>turn(1);$('#front').onclick=()=>turn(0);
cv.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}};
window.addEventListener('hashchange',()=>{incoming();sync()});
root.classList.add('ready');
sync();
document.fonts.ready.then(()=>{
 if(id==='garaje'&&!isQuiet()){
   const start=performance.now();
   function arrive(now){const p=clamp((now-start)/650,0,1);draw(false,1-(1-p)**2);if(p<1)frame=requestAnimationFrame(arrive)}
   frame=requestAnimationFrame(arrive)
 }else redraw()
});
})();
