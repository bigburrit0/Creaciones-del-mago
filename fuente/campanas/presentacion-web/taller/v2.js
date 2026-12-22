// v2: lo que salió de la auditoría de la v1
armar=function(){const s=i=>v(i).t,e=i=>v(i).t+v(i).d,w=(i,k)=>v(i).w[k],D=P.dur,c=E.catalogo,ev=n=>(c.find(x=>x[0]===n)||[])[1],lv=n=>(E.lampara2.find(x=>x[0]===n)||[])[1],on=E.prende.find(x=>x[0]==='on')[1],rana=E.picks.find(x=>x[0]==='rana')[1];
 const land=2.02,T=P.T={land,pag:s('v03')-.1,cat:s('v04')-.08,wa:s('v06')-.04,lam:s('v07')-.1,gui:s('a08')-.1,ide:s('v09')-.12,fin:s('v10')-.12};
 const toca=w('v04',4)-.02,sale=w('v04',7);T.toca=toca;const agr=T.wa+.5;T.agr=agr;T.msg=w('v06',5)-.05;
 const c1=T.lam+.75,c2=w('v07',4)+.12,c3=w('v07',7)-.02,pr=w('v07',10)+.02;T.formas=[c1,c2,c3];T.pre=w('v07',8)+.02;T.pr=pr;
 const f1=w('v09',6)+.02,f2=w('v09',9);T.op=[f1,f2];const elige=T.ide+.42,op=w('v09',5)-.06;T.elige=elige;T.mas=[elige];T.eco=s('v10')+1.15;
 ES=[
 {c:'barra',a:0,b:T.cat,bg:Vi,g:'#4a3682',q:[[0,30],[.75,64],[1.5,88],[land,113],[land+.7,150],[land+1.05,160],[land+1.4,176],[T.cat,216]],
  k:[[0,{s:2.42,fx:195,fy:322,Y:870,ry:-8,rx:3}],[.8,{s:2.5,fx:195,fy:325,Y:880,ry:3,rx:2}],[land,{s:2.8,fx:195,fy:325,Y:910},'io'],[T.pag-.05,{s:2.62,fx:195,fy:325,Y:900,ry:-3}],[T.pag+.5,{s:1.5,fx:195,fy:400,Y:1110,rx:4},'io'],[T.cat,{s:1.56,fx:195,fy:400,Y:1110}]]},
 {c:'catalogo',a:T.cat,b:T.wa,bg:G,g:'#e79c26',q:[[T.cat,0],[toca-.3,36],[toca,46],[toca+.2,56],[sale-.2,92],[e('v04')+.02,150],[s('v05')+.02,172],[e('v05'),216],[T.wa,226]],
  k:[[T.cat,{s:2.15,fx:195,fy:400,Y:1230,ry:14}],[T.cat+.6,{s:2.2,fx:195,fy:400,Y:1230}],[toca+.05,{s:2.3,fx:225,fy:400,Y:1210}],[toca+.7,{s:2.66,fx:195,fy:210,Y:920},'io'],[e('v04'),{s:2.8,fx:195,fy:210,Y:920,ry:-5}],[e('v05'),{s:2.74,fx:195,fy:215,Y:920,ry:7}],[T.wa,{s:2.62,fx:195,fy:230,Y:910}]]},
 {c:'catalogo',a:T.wa,b:T.lam,bg:G,g:'#e79c26',cont:1,q:[[T.wa,230],[agr,ev('agregar')-1],[agr+.35,ev('agregar')+15],[agr+.6,ev('agregar')+28],[agr+.85,ev('agregar')+44],[T.msg-.1,ev('wa')],[T.lam,311]],
  k:[[T.wa,{s:2.62,fx:195,fy:230,Y:910}],[agr-.05,{s:2.35,fx:195,fy:470,Y:1010},'io'],[agr+.6,{s:2.35,fx:195,fy:470,Y:1010}],[T.msg,{s:2.25,fx:195,fy:380,Y:1010}],[T.lam,{s:2.05,fx:195,fy:380,Y:1040,ry:-7}]]},
 {c:'lampara2',a:T.lam,b:T.pre,bg:Cr,g:'#d9caa6',q:[[T.lam,2],[c1,lv('Reloj de arena')-1],[c1+.3,lv('Reloj de arena')+12],[c2,lv('Cilindro')-1],[c2+.3,lv('Cilindro')+12],[c3,lv('Gota')-1],[c3+.3,lv('Gota')+12],[T.pre,lv('Gota')+13]],
  k:[[T.lam,{s:2.2,fx:195,fy:320,Y:1040,ry:16}],[T.lam+.6,{s:2.42,fx:195,fy:315,Y:1000}],[c2,{s:2.46,fx:195,fy:315,Y:1000,ry:5}],[T.pre,{s:2.6,fx:195,fy:310,Y:1000,ry:-5}]]},
 {c:'prende',a:T.pre,b:T.gui,cont:1,bg:Cr,g:'#d9caa6',q:[[T.pre,3],[pr-.1,on-3],[pr,on],[T.gui,60]],
  k:[[T.pre,{s:2.75,fx:195,fy:500,Y:980}],[pr,{s:2.8,fx:195,fy:500,Y:980}],[pr+.25,{s:2.98,fx:195,fy:495,Y:980},'io'],[T.gui,{s:3.05,fx:195,fy:495,Y:980}]]},
 {c:'guias',a:T.gui,b:T.ide,bg:Az,g:'#7a5fca',q:[[T.gui,0],[T.ide,78]],
  k:[[T.gui,{s:2.2,fx:195,fy:320,Y:1010,rx:30,ry:-12,rz:3}],[T.gui+.8,{s:2.6,fx:195,fy:290,Y:960,rx:8,ry:-6}],[T.ide,{s:2.72,fx:195,fy:290,Y:960,rx:0,ry:8}]]},
 {c:'picks',a:T.ide,b:op,bg:Vi,g:'#4a3682',q:[[T.ide,0],[elige,rana-2],[elige+.1,rana],[op,rana+38]],
  k:[[T.ide,{s:2.3,fx:195,fy:320,Y:960,ry:14}],[elige,{s:2.42,fx:195,fy:320,Y:940}],[op,{s:2.75,fx:195,fy:290,Y:930,ry:-4}]]},
 {c:'idea',a:op,b:T.fin,cont:1,bg:Vi,g:'#4a3682',q:[[op,12],[f1-.03,14],[f1+.6,38],[f2-.05,50],[f2+.7,76],[T.fin,76]],
  k:[[op,{s:2.7,fx:195,fy:655,Y:1090}],[f1+.5,{s:2.78,fx:195,fy:655,Y:1090,ry:4}],[T.fin,{s:2.84,fx:195,fy:660,Y:1090,ry:-4}]]},
 {c:'barra',a:T.fin,b:D,bg:G,g:'#e79c26',rev:1,q:[[T.fin,215],[D-1.5,176],[D-.95,150],[D-.03,30],[D,30]],
  k:[[T.fin,{s:1.7,fx:195,fy:330,Y:1500,ry:-14,rx:6}],[D-.75,{s:1.82,fx:195,fy:330,Y:1500,ry:9,rx:3}],[D-.02,{s:2.42,fx:195,fy:322,Y:870,ry:-8,rx:3},'io'],[D,{s:2.42,fx:195,fy:322,Y:870,ry:-8,rx:3}]]}];
};
// capturas en abanico, respuesta al comentario y empalme con el primer cuadro
const st=document.createElement('style');st.textContent=`.cap2{position:absolute;left:0;top:0;width:390px;height:800px;transform-origin:195px 760px}.cap2 i{position:absolute;inset:-7px;border-radius:40px;background:#100920;box-shadow:0 0 0 2px #4a3a78,10px 14px 0 rgba(10,5,25,.45)}.cap2 img{position:absolute;inset:0;width:100%;height:100%;border-radius:34px}
#eco{left:190px;width:800px;background:#211535;color:#FAF5E9;border-radius:34px 34px 6px 34px;padding:26px 38px 30px;font:400 46px/1.2 Ram;box-shadow:12px 12px 0 rgba(33,21,53,.35)}#eco b{display:block;font:600 62px/1.15 Bit;color:#FFBB48}`;document.head.append(st);
const FAN=[['clips/guias/0044.jpg',-2],['clips/lampara2/0030.jpg',2],['clips/catalogo/0040.jpg',-1],['clips/prende/0058.jpg',1]].map(([u,n])=>{const d=document.createElement('div');d.className='cap2';d.innerHTML='<i></i>';const m=new Image;m.src=u;d.append(m);$('#mundo').prepend(d);return{d,n,m}});FAN.sort((a,b)=>Math.abs(b.n)-Math.abs(a.n)).forEach(x=>$('#mundo').append(x.d));$('#mundo').append($('#tel'));
const eco=document.createElement('div');eco.className='abs';eco.id='eco';eco.innerHTML='Acá va:<b>creacionesdelmago.com</b>';document.body.append(eco);
window.EXTRA=async(t,e,K)=>{const T=P.T,D=P.dur;for(const x of FAN){const on=t>T.pag+.12&&t<T.cat+.02;x.d.style.display=on?'block':'none';if(!on)continue;await x.m.decode();const k=out((t-T.pag-.12-Math.abs(x.n)*.07)/.5)*(1-io((t-T.cat+.2)/.2));x.d.style.transform=`translate(${345+x.n*(150+26*(t-T.pag))*k}px,${K.Y-400+Math.abs(x.n)*(22+10*(t-T.pag))*k}px) rotate(${x.n*(7+2.4*(t-T.pag))*k}deg) scale(${1.22})`}
 const k=out((t-T.eco)/.3);eco.style.cssText=t>T.eco&&t<D-.62?`display:block;top:800px;transform-origin:100% 100%;transform:translateY(${(1-k)*60}px) scale(${.92+.08*k});opacity:${cl((t-T.eco)/.08)}`:'display:none';if(t>=D-.62)$('#fin').style.display='none';
 if(t>D-.55){const q=out((t-D+.55)/.5);$('#fondo').style.background=G;$('#fondo2').style.background=Vi;$('#ga1 i').style.background='#e79c26';$('#ga2 i').style.background='#4a3682';$('#fondo2').style.clipPath=`circle(${q*1250}px at 540px 1000px)`}
 // el cartel del gancho vuelve antes del corte: la última imagen es la primera
 if(t>D-.36){const c=$('#cap'),L0=P.voz[0].txt;c.dataset.k='';c.innerHTML='Mirá qué pasa<br>si <span><b>movés</b></span> <span><b>esto</b></span>';c.style.display='block';const q=out((t-D+.36)/.25);c.style.top='375px';c.style.opacity=cl((t-D+.36)/.08);c.style.transform=`translate(-50%,-50%) rotate(-1.4deg) scale(${.94+.06*q})`;}};
