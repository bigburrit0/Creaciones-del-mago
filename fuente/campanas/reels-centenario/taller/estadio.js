import * as THREE from './three.module.js';
export {THREE};
const D2=Math.PI/180,lerp=(a,b,k)=>a+(b-a)*k;
const tab=(T,x)=>{if(x<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(x<=T[i][0])return lerp(T[i-1][1],T[i][1],(x-T[i-1][0])/(T[i][0]-T[i-1][0]));return T.at(-1)[1]};
export const Z={tapa:5,piso:-1,fondo:-5.8,alta:27.7,baja:17.7};
// malla por barrido: fila de perfiles (cada perfil es una lista de puntos 3D)
function barrido(F,cerrar=false,tapas=false){const n=F.length,m=F[0].length,p=[],ix=[];
 const tri=(a,b,c)=>p.push(...a,...b,...c);
 for(let i=0;i<n-(cerrar?0:1);i++)for(let j=0;j<m-1;j++){const a=F[i][j],b=F[(i+1)%n][j],c=F[(i+1)%n][j+1],d=F[i][j+1];tri(a,b,c);tri(a,c,d)}
 if(tapas)for(const f of[F[0],F[n-1]]){const c=THREE.ShapeUtils.triangulateShape(f.map(q=>new THREE.Vector2(Math.hypot(q[0]-f[0][0],q[1]-f[0][1]),q[2])),[]);for(const t of c)tri(f[t[0]],f[t[1]],f[t[2]])}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g}
function plano(pts,z){const sh=pts.map(q=>new THREE.Vector2(q[0],q[1]));const c=THREE.ShapeUtils.triangulateShape(sh,[]),p=[];const zz=typeof z==='function'?z:()=>z;for(const t of c)for(const i of t)p.push(pts[i][0],pts[i][1],zz(pts[i]));const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return g}
function caja(x0,x1,y0,y1,z0,z1){const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed();g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);const q=new THREE.BufferGeometry;q.setAttribute('position',g.getAttribute('position').clone());return q}
function prisma(pts,z0,z1){const n=pts.length;const a=plano(pts,z1),b=barrido(pts.map(q=>[[q[0],q[1],z0],[q[0],q[1],z1]]),true);return unir([a,b])}
export function unir(G){const p=[],uv=[];let hay=false;for(const g of G){const P=g.getAttribute('position'),T=g.getAttribute('uv');for(const v of P.array)p.push(v);for(let i=0;i<P.count;i++){if(T){hay=true;uv.push(T.getX(i),T.getY(i))}else uv.push(-1,-1)}}const q=new THREE.BufferGeometry;if(hay)q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return q}
// radios medidos sobre los renders
const ROLI=[[0,134.3],[13,134.4],[20,135.3],[36,137.5],[44,138.9]],RCOL=[[0,134.8],[8,134.6],[16,133.6],[24,132.6],[32,131.2],[42,129]];
const RIOLI=[[0,82.6],[29,83],[37,83.8],[50,85.6]],RICOL=[[0,92.9],[8,92.3],[16,91.2],[24,90],[32,87.6],[45,84.6]];
const pol=(r,a)=>[r*Math.cos(a*D2),r*Math.sin(a*D2)];
const PERF=[[0,-1],[0,4.6],[.03,4.6],[.031,3.4],[.215,7.6],[.262,7.6],[.27,10],[.515,16.2],[.562,16.2],[.57,18.6],[.845,24.6],[.945,24.6],[.95,27.7],[1,27.7],[1,5],[1,-1]];
const PAME=[[0,-1],[0,4.6],[.05,4.6],[.051,3.4],[.27,7.4],[.46,7.8],[.47,11.5],[.83,17],[.92,17.7],[1,17.7],[1,5],[1,-1]];
// bloques blancos del damero: [v0,v1,[[u0,u1]...]] medidos sobre el render
export const DAMERO={oli:[[.03,.21,[[0,.078],[.176,.265],[.368,.453],[.554,.639],[.741,.824],[.924,1]]],[.27,.515,[[.087,.174],[.273,.359],[.461,.545],[.647,.732],[.832,.915]]],[.57,.845,[[.012,.088],[.185,.27],[.368,.455],[.554,.64],[.738,.822],[.918,1]]]],
 lado:[[.03,.21,[[0,.109],[.232,.337],[.456,.565],[.68,.795],[.905,1]]],[.27,.515,[[.127,.237],[.354,.462],[.578,.688],[.80,.915]]],[.57,.845,[[.025,.105],[.203,.293],[.382,.475],[.555,.655],[.73,.838],[.91,1]]]],
 ame:[[.05,.27,[[0,.055],[.165,.258],[.364,.452],[.55,.633],[.733,.812],[.912,.985]]],[.47,.83,[[.067,.157],[.82,.901]]]]};
function tribuna(tin0,tin1,tout0,tout1,ri,ro,perf,n=64){const pt=(u,v,z)=>{const a=lerp(tin0,tin1,u),b=lerp(tout0,tout1,u),I=pol(ri(a),a),O=pol(ro(b),b);return[lerp(I[0],O[0],v),lerp(I[1],O[1],v),z]};
 const p=[],uv=[],V=(u,q)=>{p.push(...pt(u,q[0],q[1]));uv.push(u,q[0])};for(let i=0;i<n;i++)for(let j=0;j<perf.length-1;j++){const a=i/n,b=(i+1)/n,q=perf[j],w=perf[j+1];V(a,q);V(b,q);V(b,w);V(a,q);V(b,w);V(a,w)}
 for(const u of[0,1]){const c=THREE.ShapeUtils.triangulateShape(perf.map(q=>new THREE.Vector2(q[0]*50,q[1])),[]);for(const t of c)for(const i of t){p.push(...pt(u,...perf[i]));uv.push(u,-1)}}
 const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.pt=pt;return g}
const altura=(perf,v)=>{let z=0;for(let i=1;i<perf.length;i++){const[a,b]=[perf[i-1],perf[i]];if(v>=a[0]&&v<=b[0]&&b[0]>a[0])z=lerp(a[1],b[1],(v-a[0])/(b[0]-a[0]))}return z};
// núcleo blanco: placa fina con los bloques que asoman por los huecos de la tribuna celeste
function nucleo(g,perf,dam){const G=[],pt=g.pt;{const F=[];for(let i=0;i<=48;i++)F.push([pt(i/48,.02,-.9),pt(i/48,.02,1.2),pt(i/48,.97,1.2),pt(i/48,.97,-.9)]);G.push(barrido(F,false,true))}
 for(const[v0,v1,U]of dam)for(const[a,b]of U){const F=[],e=.004;for(let i=0;i<=4;i++){const u=lerp(a+e,b-e,i/4);const f=[pt(u,v0+.004,1.2)];for(let j=0;j<=4;j++){const v=lerp(v0+.004,v1-.004,j/4);f.push(pt(u,v,altura(perf,v)-.05))}f.push(pt(u,v1-.004,1.2));F.push(f)}G.push(barrido(F,false,true))}return unir(G)}
export function piezas(baseR){const S={};
 const B=baseR.map((r,i)=>pol(r,-180+i*2));const bz=(k,z)=>B.map(q=>[3+(q[0]-3)*k,q[1]*k,z]);
 const anillo=[bz(1,Z.fondo),bz(1,Z.tapa-1.2),bz(.992,Z.tapa),bz(.62,Z.tapa)];
 const borde=i=>{const a=-180+i*2,q=Math.abs(a);return pol(q<47?tab(ROLI,q)-1:q>132?106:tab(RCOL,Math.abs(q-90))-1,a)};
 const F=B.map((_,i)=>[bz(1,Z.fondo)[i],bz(1,Z.tapa-1.5)[i],bz(.99,Z.tapa)[i],[...borde(i),Z.tapa]]),F2=B.map((_,i)=>[[...borde(i),Z.tapa],[...borde(i),Z.piso],[0,0,Z.piso]]);
 S.hueco={g:barrido(F2,true),c:0xa9a9a9};
 S.base={g:barrido(F,true),c:0xb4b4b4};
 // escaleras y calle gris entre tribunas (parte de la base)
 S.calle={g:unir([plano([[50,-66],[59.5,-58],[59.5,58],[50,66]],.05),plano([[-49,-66],[-49,66],[-59.5,58],[-59.5,-58]],.05),
  ...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>{const q=a>0?[[56,62],[62,58],[104,94],[94,106]]:[[52,62],[60,56],[86,80],[84,98]];return plano(q.map(p=>[p[0]*a,p[1]*b]),p=>Math.abs(p[0])>80?5:.1)})]),c:0xb4b4b4,de:'base'};
 S.oli={g:tribuna(-47.5,47.5,-44.1,44.1,a=>tab(RIOLI,Math.abs(a)),a=>tab(ROLI,Math.abs(a)),PERF),c:0x86b5dc};
 S.col={g:tribuna(54,126.5,47.6,130.9,a=>tab(RICOL,Math.abs(a-90)),a=>tab(RCOL,Math.abs(a-90)),PERF),c:0x86b5dc};
 S.ams={g:tribuna(-126.5,-54,-130.9,-47.6,a=>tab(RICOL,Math.abs(a+90)),a=>tab(RCOL,Math.abs(a+90)),PERF),c:0x86b5dc};
 const tAme=tribuna(130.5,229.5,133.8,226.2,a=>84.5,a=>tab([[0,107.2],[20,107.4],[30,108.2],[47,111.3]],Math.abs(a-180)),PAME);
 S.ame={g:unir([tAme,caja(-115,-103.3,1.2,11.4,Z.tapa,28.4),caja(-115,-106,-9.3,1.2,Z.tapa,11.5)]),c:0x86b5dc};
 S.blancos={g:unir([nucleo(S.oli.g,PERF,DAMERO.oli),nucleo(S.col.g,PERF,DAMERO.lado),nucleo(S.ams.g,PERF,DAMERO.lado),nucleo(tAme,PAME,DAMERO.ame)]),c:0xeeeeec};
 const talud=s=>{const F=[];for(let i=0;i<=40;i++){const a=lerp(127.2,52.8,i/40),O=pol(tab(RICOL,Math.abs(a-90)),a);const x=lerp(-49.5,52,i/40),y=65+(1-Math.abs(x-1)/51)*8.5;F.push([[x,y*s,0],[x,(y+.8)*s,3],[lerp(x,O[0],.98),lerp(y,O[1],.98)*s,4.4]])}return barrido(F)};
 S.campo={g:unir([plano([[-49.3,-65],[1,-73.5],[52,-65],[52,65],[1,73.5],[-49.3,65]],0),talud(1),talud(-1)]),c:0x5fae5f};
 S.foso={g:unir([1,-1].map(s=>barrido([[-49.3,65],[1,73.5],[52,65]].map(([x,y])=>[[x,(y-2.6)*s,.12],[x,(y+.2)*s,.12]])))),c:0x3a3b3f};
 const plat=(s)=>{const F=[];for(let i=0;i<=40;i++){const y=lerp(-57.5,57.5,i/40),x0=59.5;const R=s>0?82.4:84.4;const x1=Math.sqrt(Math.max(0,R*R-y*y));F.push([[s*x0,y,.3],[s*Math.max(x0,x1),y,s>0?3:2.4]])}return barrido(F)};
 S.plateas={g:unir([plat(1),plat(-1)]),c:0x3a3b3f};
 const arco=(r0,r1,y0,y1,z0,z1)=>{const F=[];const a0=180-Math.asin(y1/r0)/D2,a1=180-Math.asin(y0/r0)/D2;for(let i=0;i<=30;i++){const a=lerp(a0,a1,i/30);F.push([[...pol(r0,a),z0],[...pol(r0,a),z1],[...pol(r1,a),z1],[...pol(r1,a),z0],[...pol(r0,a),z0]])}return barrido(F,false,true)};
 S.cabinas={g:arco(95.6,97,-37,41.5,11,20),c:0x222428};
 {const F=[];for(let i=0;i<=30;i++){const y=lerp(-42.3,41.3,i/30),a=-Math.sqrt(98*98-y*y)+0,b=-Math.sqrt(110.2*110.2-y*y);F.push([[a,y,20],[a,y,22],[b,y,21.6],[b,y,19.6],[a,y,20]])}S.techo={g:barrido(F,false,true),c:0xe6e6e4}}
 const torre=[caja(130.8,136,-2.9,3.9,Z.tapa,79),caja(129.6,137,-4,5,79,84.4),caja(126.6,130.8,-1.1,2.7,Z.tapa,91.6),caja(127.4,130,-.6,2,91.6,106.4)];
 S.torre={g:unir(torre),c:0x9c9c9b};
 {const mitad=s=>{const c=(x0,x1,y0,y1,z0,z1)=>s>0?caja(x0,x1,.5,y1,z0,z1):caja(x0,x1,y0,.5,z0,z1);return unir([c(130.8,136,-2.9,3.9,Z.tapa,79),c(129.6,137,-4,5,79,84.4),c(126.6,130.8,-1.1,2.7,Z.tapa,91.6),c(127.4,130,-.6,2,91.6,106.4)])};S.mitadA={g:mitad(1),c:0x9c9c9b};S.mitadB={g:mitad(-1),c:0x9c9c9b}}
 S.alas={g:unir([prisma([[126.5,-3],[133,-3],[131,-12.6],[127.5,-12.6]],29.3,31.2),prisma([[126.5,4],[127.5,13.4],[131,13.4],[133,4]],29.3,31.2),prisma([[121.5,.5],[124,-3.2],[128,-3.6],[128,4.6],[124,4.2]],24,30.5)]),c:0xa2a2a1};
 const luz=(x,y)=>{const g=unir([caja(-1.15,1.15,-1.15,1.15,Z.tapa,46),caja(-1,1,-4.2,4.2,45,55)]);g.rotateZ(Math.atan2(y,x));g.translate(x,y,0);return g};
 [[93,100],[90.5,-99.3],[-77,-86.5],[-76,86.5]].forEach((q,i)=>S['luz'+i]={g:luz(...q),c:0xf0f0ee});
 S.tablero={g:unir([caja(-7.8,9,128.6,131.2,30.8,39.4),caja(-5.4,-2.6,128.8,131,20,31),caja(3,6,128.8,131,20,31)]),c:0x2a2b30};
 {const w=.55,G=[],L=(x0,y0,x1,y1)=>{const l=Math.hypot(x1-x0,y1-y0),nx=-(y1-y0)/l*w,ny=(x1-x0)/l*w;G.push(barrido([[x0,y0],[x1,y1]].map(([x,y])=>[[x+nx,y+ny,0],[x+nx,y+ny,.7],[x-nx,y-ny,.7],[x-nx,y-ny,0]])))};
 L(-34,-52.5,34,-52.5);L(34,-52.5,34,52.5);L(34,52.5,-34,52.5);L(-34,52.5,-34,-52.5);L(-34,0,34,0);for(const s of[1,-1]){L(-20.2,52.5*s,-20.2,36*s);L(20.2,52.5*s,20.2,36*s);L(-20.2,36*s,20.2,36*s);L(-9.2,52.5*s,-9.2,47*s);L(9.2,52.5*s,9.2,47*s);L(-9.2,47*s,9.2,47*s);G.push(caja(-4.6,-3.7,52.2*s-.5,52.2*s+.5,0,4),caja(3.7,4.6,52.2*s-.5,52.2*s+.5,0,4),caja(-4.6,4.6,52.2*s-.5,52.2*s+.5,3.2,4));for(let i=0;i<10;i++){const a=(-53+i*10.6)*D2,b=(-53+(i+1)*10.6)*D2,c=41.5*s;L(9.15*Math.sin(a),c-9.15*Math.cos(a)*s,9.15*Math.sin(b),c-9.15*Math.cos(b)*s)}}
 for(let i=0;i<48;i++){const a=i*7.5*D2,b=(i+1)*7.5*D2;L(9.15*Math.cos(a),9.15*Math.sin(a),9.15*Math.cos(b),9.15*Math.sin(b))}S.lineas={g:unir(G),c:0xf0f0ee}}
 // versiones «gordas» solo para tapar: evitan que el borde de una pieza fina quede pintado en lo de atrás
 const g=(x,y)=>{const q=unir([caja(-2.6,2.6,-2.6,2.6,Z.tapa,46),caja(-2.6,2.6,-6,6,43,57)]);q.rotateZ(Math.atan2(y,x));q.translate(x,y,0);return q};
 S.bulto={g:unir([g(93,100),g(90.5,-99.3),g(-77,-86.5),g(-76,86.5)]),c:0};S.bultoT={g:unir([caja(125,139,-6,7,Z.tapa,88),caja(125.5,132,-2.6,4,88,109),caja(119,135,-14.5,15.5,23,32.5)]),c:0};S.bultoB={g:caja(-10,11,127,133,18,41.5),c:0};
 {const F=[];for(let i=0;i<=30;i++){const y=lerp(-46,45,i/30),a=-Math.sqrt(94.2*94.2-y*y),b=-Math.sqrt(112*112-y*y);F.push([[a,y,19],[a,y,23],[b,y,23],[b,y,18],[a,y,19]])}S.bultoR={g:barrido(F,false,true),c:0}}
 return S}
