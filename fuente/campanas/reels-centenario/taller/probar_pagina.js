// prueba la página publicada-tal-cual en un navegador real.  node probar_pagina.js
const {chromium}=require('playwright'),fs=require('fs');const G=JSON.parse(fs.readFileSync('guion.json')),K=Object.keys(G),P=Object.fromEntries(K.map(k=>[k,JSON.parse(fs.readFileSync(`plan-${k}.json`))]));
let ok=0,mal=0,turno=Promise.resolve();const c=(n,b,x='')=>{b?ok++:(mal++,console.log('FALLA',n,x))};
const lum=s=>{const v=s.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ent=[[390,'light','no-preference'],[390,'dark','no-preference'],[1440,'light','reduce'],[1440,'dark','no-preference'],[720,'light','no-preference'],[360,'light','no-preference']];
await Promise.all(ent.map(async([w,t,m])=>{const id=w+t;const x=await b.newContext({viewport:{width:w,height:850},colorScheme:t,reducedMotion:m,permissions:['clipboard-read','clipboard-write']});const p=await x.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',q=>['error','warning'].includes(q.type())&&er.push(q.text()));p.on('requestfailed',r=>/ERR_ABORTED/.test(r.failure().errorText)||er.push(r.url()+r.failure().errorText));
await p.goto('http://localhost:8127/pagina/index.html');await p.waitForTimeout(900);
c(id+' sin desborde',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
for(const k of K){const f=await p.$$eval(`#${k} .guion tbody tr`,r=>r.map(q=>[...q.cells].map(z=>z.textContent)));c(id+k+' filas',f.length===G[k].voz.length);
 G[k].voz.forEach((v,i)=>{const a=i?P[k].voz[i].t:0,z=i+1<P[k].voz.length?P[k].voz[i+1].t:P[k].dur;const n=f[i][0].replace(/,/g,'.').split(' a ').map(Number);c(`${id} ${k} ${v.id} tiempo`,Math.abs(n[0]-a)<.051&&Math.abs(n[1]-z)<.051,f[i][0]);c(`${id} ${k} ${v.id} voz`,f[i][3]===v.di);c(`${id} ${k} ${v.id} texto`,f[i][4].replace(/ \/ /g,' ')===v.txt.replace(/\*/g,'').replace(/\|/g,' '),f[i][4])})}
for(const q of await p.$$('[data-c]')){const i=await q.getAttribute('data-c');await q.scrollIntoViewIfNeeded();
 // el portapapeles es uno solo para todas las ventanas: de a una por vez
 const an=turno;let suelta;turno=new Promise(r=>suelta=r);await an;await q.click();await p.waitForTimeout(40);const t=await p.evaluate(()=>navigator.clipboard.readText().catch(()=>null)),bt=await q.textContent();suelta();const e=await p.$eval('#'+i,z=>z.textContent);c(id+' copia '+i,bt==='Copiado'&&t===e,bt);c(id+' post sin teléfono '+i,!/09\d[ \d]{6,}/.test(e))}
c(id+' hashtags',await p.$$eval('pre',l=>l.every(z=>(z.textContent.match(/#/g)||[]).length<=5)));
c(id+' adivinanza no se cuenta',!/centenario/i.test(await p.$eval('#post-pasos',z=>z.textContent)));
for(const h of await p.$$eval('a[href^="#"]',l=>l.map(z=>z.getAttribute('href'))))c(id+' ancla '+h,!!(await p.$(h)));
c(id+' enlaces',await p.$$eval('a:not([href^="#"])',l=>l.length>20&&l.every(z=>/^https:\/\//.test(z.href))));
const con=await p.evaluate(()=>{const o=[];const fondo=e=>{while(e){const c=getComputedStyle(e).backgroundColor;if(!/rgba\(0, 0, 0, 0\)/.test(c))return c;e=e.parentElement}return'rgb(255,255,255)'};for(const e of document.querySelectorAll('h1,h2,h3,h4,p,td,th,a,pre,button,b,code,figcaption')){if(!e.textContent.trim()||!e.offsetWidth)continue;o.push([getComputedStyle(e).color,fondo(e),e.tagName+' '+e.textContent.trim().slice(0,30),parseFloat(getComputedStyle(e).fontSize)])}return o});for(const [a,f,n,s] of con){const A=lum(a),B=lum(f),r=(Math.max(A,B)+.05)/(Math.min(A,B)+.05);if(r<4.5)c(id+' contraste '+n,false,r.toFixed(1)+a+f)}ok++;
if(w!==360&&fs.existsSync('pagina/obreros.mp4')){for(const k of K){const v=p.locator(`video[src="${k}.mp4"]`);await v.scrollIntoViewIfNeeded();const d=await v.evaluate(async e=>{if(e.readyState<1)await new Promise(r=>{e.onloadedmetadata=r;e.onerror=r;e.load();setTimeout(r,8000)});return[e.duration,e.videoWidth,e.videoHeight,e.error&&e.error.message]});c(id+' video '+k,d[3]||Math.abs(d[0]-P[k].dur)<.12&&d[1]===1080&&d[2]===1920,d.join())}}
c(id+' consola',!er.length,er.slice(0,3).join(' | '));await x.close()}));
console.log(ok,'bien,',mal,'fallas');await b.close()})()
