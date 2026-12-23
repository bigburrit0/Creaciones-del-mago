// El que mira cómo se arma: adivinanza con contador; el nombre grabado queda atrás hasta el final
export default ({$,E,P,s,e,w,cl,L,out,io,cam,caida,golpe,el,mover,ver,hueco,seco,C,TRIB,LUZ,ARMADO})=>{
 const D=P.dur,a=i=>s('a'+i),T0=a(2)-.3;
 // cada pieza: [momento en que toca, altura en la nube]
 const N={base:[a(2)+.42,0],blancos:[a(3)+.55,70],trib:[a(4)+.95,125],campo:[a(5)+.5,190],foso:[a(6)+.42,215],lineas:[a(6)+.68,240],plateas:[a(6)+1.1,205],cabinas:[a(7)+.32,170],techo:[a(7)+.62,188],torre:[a(8)+.62,190],alas:[a(8)+.62,190],luz:[a(9)+.45,175],tablero:[a(9)+.98,190]};
 const gira=a(10)-.2,h10=w('a10',3)-.05,h11=a(11)-.14,golpes=Object.values(N).map(x=>x[0]).concat([.12,.24,.36].map(q=>N.luz[0]+q));
 const nube=t=>({az:18+t*4,el:20,d:880,z:112,Y:930});
 const K=[[0,nube(0)],[T0,nube(T0),'lin'],[T0+.65,{az:34,el:40,d:610,Y:930},'io'],[a(4),{az:48,el:42,d:605,Y:930},'lin'],[a(5),{az:58,el:40,d:605,Y:930},'lin'],[a(6),{az:64,el:46,d:560,Y:900},'io'],[a(7),{az:56,el:46,d:550,Y:900},'lin'],[a(7)+.5,{az:26,el:28,d:450,x:-52,z:12,Y:900},'io'],[a(8)-.05,{az:20,el:28,d:440,x:-52,z:12,Y:900}],[a(8)+.55,{az:48,el:20,d:610,x:34,z:46,Y:960},'io'],[a(9)-.1,{az:62,el:20,d:595,x:34,z:46,Y:960}],[a(9)+.5,{az:88,el:32,d:660,z:16,Y:950},'io'],[gira,{az:98,el:33,d:660,z:16,Y:950}],[gira+1.0,{az:196,el:36,d:590,x:-10,z:8,Y:930},'io'],[h10,{az:201,el:36,d:585,x:-10,z:8,Y:930}],[h11,{az:214,el:34,d:660,z:20,Y:930}],[h11+.6,{az:206,el:33,d:800,Y:1190},'io'],[D-.66,{az:192,el:33,d:800,Y:1190}],[D-.02,nube(0),'io'],[D,nube(0)]];
 const cont=el('','abs');cont.id='cont';const st=document.createElement('style');st.textContent=`#cont{left:50%;top:1338px;transform:translateX(-50%);display:flex;gap:16px;align-items:center;background:#211535;border:6px solid #211535;box-shadow:10px 10px 0 rgba(33,21,53,.35);padding:10px 24px 12px}#cont b{font:600 78px/1 Bit;color:#FFBB48;min-width:150px;text-align:center}#cont i{width:44px;height:44px;border:4px solid #FAF5E9;background:transparent}#ren{top:1456px!important}`;document.head.append(st);cont.innerHTML='<b>0/8</b>'+'<i></i>'.repeat(8);const pasos=[N.base[0],N.blancos[0],N.trib[0],N.campo[0],N.plateas[0],N.techo[0],N.torre[0],N.luz[0]+.36],[num,...ci]=cont.children;
 const mapa=k=>TRIB.includes(k)?'trib':LUZ.includes(k)?'luz':['hueco','calle'].includes(k)?'base':k;
 return{palabra:'CENTENARIO',fondos:[[0,C.Vi],[T0+.1,C.Cr],[a(5)-.1,C.G],[a(7)-.1,C.Az],[a(8)-.08,C.Vi],[a(9)-.1,C.Cr],[gira+.2,C.G],[h11,C.Cr],[D-.55,C.Vi]],
  marcas:[['sube',T0],...Object.entries(N).filter(([k])=>k!=='alas').map(([k,x])=>[{lineas:'toc',foso:'toc',plateas:'toc',cabinas:'toc',luz:'toc',tablero:'toc'}[k]||'golpe',x[0]]),['toc',N.luz[0]+.12],['toc',N.luz[0]+.24],['toc',N.luz[0]+.36],...pasos.map((p,i)=>['paso',p+.03,i]),['giro',gira+.25],['tada',gira+.75],['giro',h10+.1],['giro',h11+.1],['escribe',w('a11',1)-.05],['ding',w('a11',1)+.6],['vuelve',D-.62]],
  capY:t=>400,
  escena(t){const c=cam(K,t);E.mats.base.uniforms.tapa.value=t<gira+.12||t>D-.3?1:0;const m={},si=[];const cierre=t>D-.62,exp=cierre?io((t-D+.62)/.58):t<T0+.7?1:0;const mini=t>h10&&t<h11+.3?Math.sin(cl((t-h10)/(h11-h10+.05))*Math.PI)**.8:0;
   for(const k of[...ARMADO,'blancos','lineas']){const q=N[mapa(k)],i=LUZ.indexOf(k),tl=q[0]+(i>0?i*.12:0);const bob=Math.sin(t*2.1+q[1]*.05)*3.2;
    if(cierre){m[k]=q[1]*exp+(['torre','alas'].includes(k)?700*exp:0);si.push(k);continue}
    if(t<tl-1&&['torre','alas'].includes(k))continue;
    if(t<T0){m[k]=q[1]+bob;si.push(k);continue}
    if(mapa(k)==='base'&&t<q[0]){const u=(t-T0)/(q[0]-T0);m[k]=230*u*(1-u);si.push(k);continue}
    if(t<T0+.42){m[k]=q[1]+bob+520*((t-T0)/.42)**2;si.push(k);continue}
    const du=q[1]>150?.36:.32;if(t>tl-du){m[k]=caida(t,tl-du,du,mapa(k)==='base'?420:330)+q[1]*mini*.42;si.push(k)}}
   ver(si);const sin=t<N.lineas[0]+.05&&!0||mini>.02||cierre;E.mesh.lineas.visible=si.includes('lineas')&&sin;seco(sin?1:0);const an=t<N.trib[0]+.05||mini>.004||cierre;hueco(an);E.mesh.blancos.visible=an&&si.includes('blancos');mover(m);c.Y+=golpe(t,golpes);E.sombra.visible=true;E.camara(c)},
  extra(t){const n=pasos.filter(p=>t>=p).length*(t<D-.5?1:0);num.textContent=n+'/8';let z=0;pasos.forEach((p,i)=>{ci[i].style.background=n>i?'#FFBB48':'transparent';const q=t-p;if(q>0&&q<.3)z=Math.sin(q/.3*Math.PI)});num.style.transform=`scale(${1+.22*z})`;cont.style.opacity=t<h11-.02?1:cl((t-D+.4)/.1)}}};
