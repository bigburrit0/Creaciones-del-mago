const {chromium}=require('playwright');const fs=require('fs');
const DSF=+process.env.DSF||2.77,OUT=process.env.OUT||'clips',U='http://localhost:8123';const W=390,H=800;
const ez=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const stub=()=>{let t=0,q=[],T=[],n=1;performance.now=()=>t;const D0=Date.now();Date.now=()=>D0+t;
 window.requestAnimationFrame=f=>{q.push([++n,f]);return n};window.cancelAnimationFrame=i=>{q=q.filter(a=>a[0]!==i)};
 window.setTimeout=(f,d=0,...a)=>{T.push({i:++n,f,a,at:t+(+d||0)});return n};window.setInterval=(f,d=0,...a)=>{T.push({i:++n,f,a,at:t+d,e:Math.max(4,d)});return n};
 window.clearTimeout=window.clearInterval=i=>{T=T.filter(x=>x.i!==i)};const S=new WeakMap();
 window.paso=d=>{t+=d;for(let g=0;g<20;g++){const k=T.filter(x=>x.at<=t);if(!k.length)break;T=T.filter(x=>x.at>t);for(const x of k){if(x.e){x.at+=x.e;if(x.at<=t)x.at=t+x.e;T.push(x)}if(typeof x.f==='function')x.f(...x.a)}}
  const k=q;q=[];k.forEach(a=>{try{a[1](t)}catch(e){console.error('raf '+e.message)}});
  for(const a of document.getAnimations()){if(a.playState==='finished'||a.timeline!==document.timeline||typeof a.currentTime==='object'&&a.currentTime!==null)continue;if(!S.has(a)){a.pause();S.set(a,a.currentTime||0)}const c=S.get(a)+d;S.set(a,c);const end=a.effect?.getComputedTiming().endTime??0;if(c>=end&&isFinite(end))a.finish();else a.currentTime=c}}};
async function abrir(b,url,prep){const c=await b.newContext({viewport:{width:W,height:H},isMobile:true,hasTouch:true,deviceScaleFactor:DSF});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',url,e.message));p.on('console',m=>m.type()==='error'&&console.log('CON',url,m.text().slice(0,150)));
 await p.addInitScript(stub);await p.goto(U+url);const cdp=await c.newCDPSession(p);await p.addStyleTag({content:'html{scroll-behavior:auto!important}*{-webkit-tap-highlight-color:transparent!important}'});
 const w=async(n,d=33)=>{for(let i=0;i<n;i++){await p.evaluate(d=>paso(d),d);await p.waitForTimeout(12)}};
 const o={p,w,ev:[],n:0,f:null,down:false,
  t:(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,radiusX:8,radiusY:8}]}),
  box:async s=>{const l=typeof s==='string'?p.locator(s).first():s;return l.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,l:r.x,t:r.y}})},
  top:(s,off)=>p.evaluate(([s,o])=>{const e=typeof s==='string'?document.querySelector(s):null;scrollTo(0,e.getBoundingClientRect().top+scrollY-o)},[s,off]),
  snap:async(d=33.34)=>{await p.evaluate(d=>paso(d),d);await p.screenshot({path:`${OUT}/${o.name}/${String(o.n).padStart(4,'0')}.jpg`,type:'jpeg',quality:93});o.ev.push(o.f?[o.n,o.f[0],o.f[1],o.down?1:0]:[o.n,null,null,0]);o.n++},
  esp:async(n,d)=>{for(let i=0;i<n;i++)await o.snap(d)},
  ir:async(x,y,n)=>{const a=o.f||[W+60,H*.9];for(let i=1;i<=n;i++){const k=ez(i/n);o.f=[a[0]+(x-a[0])*k,a[1]+(y-a[1])*k-Math.sin(k*Math.PI)*14];await o.snap()}},
  tap:async(x,y,hold=2)=>{o.f=[x,y];o.down=true;await o.t('touchStart',x,y);await o.esp(hold);await o.t('touchEnd');o.down=false;
     }};
 return o}
const FORMAS=(process.env.FORMAS||'Globo,Gota').split(',');
const C={
 async barra(b){const o=await abrir(b,'/');o.name='barra';await o.top('.idea-stage',150);for(let i=0;i<70;i++){await o.w(1);if(await o.p.evaluate(()=>document.querySelector('.idea input[type=range]').value>100))break;await o.p.waitForTimeout(40)}
  await o.w(150,50);const r=await o.box('.idea input[type=range]');const X=v=>r.l+14+(r.w-28)*v;
  // el dedo arranca apoyado sobre la barra, con el dibujo a medio hacer
  let v=.2;await o.t('touchStart',X(.99),r.y);await o.t('touchMove',X(v),r.y);o.down=true;const K=[[0,.24],[14,.33],[62,.5],[78,.56],[112,.8],[134,.93],[150,1],[160,1]];
  for(let i=0;i<160;i++){let j=0;while(K[j+1][0]<i)j++;const [a,p0]=K[j],[c,p1]=K[j+1];v=p0+(p1-p0)*(i-a)/(c-a);o.f=[X(v),r.y];await o.t('touchMove',X(v),r.y);await o.snap()}
  await o.t('touchEnd');o.down=false;await o.esp(6);const s=await o.box('.idea-stage');await o.ir(s.x-70,s.y+30,8);await o.t('touchStart',o.f[0],o.f[1]);o.down=true;for(let i=1;i<=26;i++){o.f=[s.x-70+150*ez(i/14)-120*ez((i-14)/12),s.y+30];await o.t('touchMove',o.f[0],o.f[1]);await o.snap()}await o.t('touchEnd');o.down=false;await o.esp(16);return o},
 async catalogo(b){const o=await abrir(b,'/catalogo/');o.name='catalogo';await o.w(20);const y0=0;for(const i of [1400,900,400,0]){await o.p.evaluate(y=>scrollTo(0,y),i);await o.w(6);await o.p.waitForTimeout(150)}
  await o.p.evaluate(()=>{document.querySelectorAll('img').forEach(i=>i.loading='eager')});await o.p.waitForTimeout(1200);
  await o.p.evaluate(()=>scrollTo(0,1650));await o.w(4);o.f=[250,640];o.down=true;for(let i=0;i<34;i++){const k=1-Math.pow(1-(i+1)/34,2.6);await o.p.evaluate(y=>scrollTo(0,y),1650-1420*k);o.f=[250,640-0+(i<12?-0+i*14:154)];if(i===12){o.down=false}await o.snap()}
  const c=await o.box(o.p.locator('.item .open').nth(1));await o.ir(c.x,Math.min(c.y,470),11);await o.tap(c.x,Math.min(c.y,470),3);await o.esp(8);
  // carga de la escena
  for(let i=0;i<40&&!await o.p.evaluate(()=>document.querySelector('.nacer').classList.contains('on'));i++){await o.w(1,60);await o.p.waitForTimeout(60)}
  o.f=null;o.ev.push(['escena',o.n]);await o.esp(26,80);await o.esp(80,31);
  const s=await o.box('.nacer canvas');await o.ir(s.x-80,s.y+40,9);await o.t('touchStart',o.f[0],o.f[1]);o.down=true;o.ev.push(['giro',o.n]);for(let i=1;i<=46;i++){o.f=[s.x-80+170*ez(i/20)-190*ez((i-20)/26),s.y+40];await o.t('touchMove',o.f[0],o.f[1]);await o.snap()}await o.t('touchEnd');o.down=false;await o.esp(12);
  const a=await o.box(o.p.locator('#quick button').filter({hasText:/Agregar al pedido/}));await o.ir(a.x,a.y,12);await o.tap(a.x,a.y,3);o.ev.push(['agregar',o.n]);await o.esp(16);
  const m=await o.box(o.p.locator('#quick button,#quick a').filter({hasText:/Ver mi pedido/}));await o.ir(m.x,m.y,9);await o.tap(m.x,m.y,3);await o.esp(22);
  const k=o.p.locator('dialog[open] a,dialog[open] button').filter({hasText:/Continuar en WhatsApp/});const g=await o.box(k);console.log('WA',decodeURIComponent(await k.first().evaluate(e=>e.href||e.outerHTML)));
  await o.ir(g.x,g.y,10);o.ev.push(['wa',o.n]);o.down=true;await o.esp(8);return o},
 async guias(b){const o=await abrir(b,'/guias/');o.name='guias';await o.w(30);await o.p.evaluate(()=>document.querySelectorAll('img').forEach(i=>i.loading='eager'));await o.top('#como-pedir',84);await o.p.waitForTimeout(2500);await o.w(30);const y=await o.p.evaluate(()=>scrollY);
  for(let s=0;s<4;s++){for(let i=0;i<24;i++){const k=i/24,f=1-Math.pow(1-k,3);await o.p.evaluate(y=>scrollTo(0,y),y+470*(s+f));await o.p.waitForTimeout(15);o.f=k<.3?[285,620-k/.3*230]:null;o.down=k<.3;await o.snap(50)}}return o},
 async lampara(b){const o=await abrir(b,'/lampara/');o.name=process.env.NOM||'lampara';for(let i=0;i<60;i++){await o.w(1,40);await o.p.waitForTimeout(60)}
  const B=t=>o.p.locator('button').filter({hasText:new RegExp('^\\s*'+t+'\\s*$')}).first();
  await o.p.evaluate(()=>{const e=document.getElementById('in-baseDiameter');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,185);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await o.w(40,120);await o.p.waitForTimeout(400);await o.w(20,120);await o.p.evaluate(()=>scrollBy(0,600));await o.w(10);await o.p.waitForTimeout(400);await o.w(6);o.f=[330,730];await o.esp(5);
  if(process.env.VER)for(const t of ['Cilindro','Cono','Globo','Reloj de arena','Campana','Ánfora']){await B(t).evaluate(e=>e.click());await o.w(20);await o.p.waitForTimeout(400);console.log(t,await o.p.evaluate(()=>document.body.innerText.match(/(Lista para imprimir|\d+ para mirar|[^\n]*no se)[^\n]*/)?.[0]))}
  for(const t of FORMAS){const c=await o.box(B(t));await o.ir(c.x,c.y,9);await o.tap(c.x,c.y,3);o.ev.push([t,o.n]);await o.p.waitForTimeout(250);await o.esp(15)}
  const n=await o.box(B('Noche'));await o.ir(n.x,n.y,12);await o.tap(n.x,n.y,3);o.ev.push(['noche',o.n]);await o.p.waitForTimeout(300);await o.esp(34);return o},
 async idea(b){const o=await abrir(b,'/');o.name='idea';await o.top('.idea-stage',-20);for(let i=0;i<50;i++){await o.w(2,60);await o.p.waitForTimeout(40)}
  const L=t=>o.p.locator('.idea-what label').filter({hasText:t});o.f=[330,700];await o.esp(4);
  let c=await o.box(L('Una foto'));console.log(JSON.stringify(c));await o.ir(c.x,c.y,10);await o.tap(c.x,c.y,3);await o.esp(22);c=await o.box(L('Un dibujo'));await o.ir(c.x,c.y,9);await o.tap(c.x,c.y,3);await o.esp(26);return o},
 async picks(b){const o=await abrir(b,'/');o.name='picks';await o.top('.idea-stage',110);for(let i=0;i<60;i++){await o.w(2,60);await o.p.waitForTimeout(30)}
  await o.w(60,60);for(const id of ['rana']){const c=await o.box(`.idea-picks button[data-id=${id}]`);if(o.n===0)o.f=[c.x-20,c.y+60];await o.ir(c.x,c.y,6);await o.tap(c.x,c.y,2);o.ev.push([id,o.n]);await o.p.waitForTimeout(900);for(let i=0;i<34;i++){const n=i<17?2:1;for(let j=0;j<n;j++)await o.p.evaluate(()=>paso(110));await o.snap(i<17?110:75)}await o.esp(14,60)}return o},
 async prende(b){const o=await abrir(b,'/');o.name='prende';await o.w(50);await o.p.waitForTimeout(900);await o.w(20);
  const k=o.p.locator('button').filter({has:o.p.locator('svg')});const id=await o.p.evaluate(()=>{const e=document.elementFromPoint(300,570)?.closest('button');e.id=e.id||'prender';return e.id+'|'+e.getAttribute('aria-label')+'|'+e.getAttribute('aria-pressed')});console.log(id);const q=await o.box('#'+id.split('|')[0]);
  await o.p.evaluate(i=>document.getElementById(i).click(),id.split('|')[0]);await o.w(50);await o.p.waitForTimeout(300);o.f=[330,690];await o.esp(4);await o.ir(301,576,9);await o.tap(301,576,3);o.ev.push(['on',o.n]);await o.esp(44);return o},
 async portada(b){const o=await abrir(b,'/');o.name='portada';await o.w(40);await o.p.waitForTimeout(600);await o.p.evaluate(()=>scrollTo(0,700));await o.w(5);for(let i=0;i<50;i++){await o.p.evaluate(y=>scrollTo(0,y),700*(1-ez(i/34)));await o.snap()}return o}
};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all(process.argv.slice(2).map(async n=>{const t=Date.now();fs.rmSync(`${OUT}/${n}`,{recursive:true,force:true});fs.mkdirSync(`${OUT}/${n}`,{recursive:true});if(process.env.NOM)fs.mkdirSync(`${OUT}/${process.env.NOM}`,{recursive:true});try{const o=await C[n](b);fs.writeFileSync(`${OUT}/${o.name}.json`,JSON.stringify(o.ev));console.log(n,o.n,'cuadros',((Date.now()-t)/1000).toFixed(0)+'s')}catch(e){console.log('FALLA',n,e.message.slice(0,500))}}));await b.close()})()
