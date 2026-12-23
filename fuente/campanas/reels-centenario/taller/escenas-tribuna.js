// El hincha: adentro de la cancha → es una maqueta → sus tribunas → el secreto del damero
export default ({$,E,P,s,e,w,cl,L,out,io,cam,caida,golpe,el,etiqueta,mover,ver,hueco,C,TRIB,ARMADO})=>{
 const D=P.dur,h2=s('h2')-.12,h3=s('h3')-.14,h4=s('h4')-.2,h5=s('h5')-.16,h6=s('h6')-.16,h7=s('h7')-.16,h8=s('h8')-.16;
 const sube=w('h6',4)-.1,baja=w('h6',9)+.05,am=w('h5',7)-.2,DEN={az:205.6,el:9.2,d:231,f:1500,x:128,y:0,z:35,Y:1075};
 const K=[[0,DEN],[h2,{...DEN,d:204,f:1540,az:208}],[h2+.95,{az:200,el:35,d:640,Y:1060},'io'],[h3,{az:194,el:37,d:625,Y:1060}],
  [h3+.6,{az:187,el:27,d:400,x:96,y:4,z:30,Y:1100},'io'],[h4,{az:178,el:25,d:380,x:96,y:2,z:32,Y:1100}],
  [h4+.7,{az:28,el:27,d:390,x:-78,y:0,z:14,Y:1040},'io'],[h5,{az:18,el:29,d:380,x:-78,y:0,z:14,Y:1040}],
  [h5+.7,{az:203,el:47,d:690,y:14,Y:1040},'io'],[am,{az:196,el:48,d:665,y:17,Y:1040}],[am+.75,{az:161,el:47,d:690,y:-14,Y:1040},'io'],[h6,{az:155,el:46,d:668,y:-17,Y:1040}],
  [h6+.6,{az:186,el:33,d:330,x:98,y:-14,z:22,Y:1090},'io'],[h7,{az:195,el:36,d:345,x:98,y:-8,z:20,Y:1090}],
  [h7+.7,{az:213,el:38,d:650,Y:1040},'io'],[h8,{az:190,el:36,d:630,Y:1040}],
  [h8+.6,{az:184,el:33,d:800,Y:1190},'io'],[D-.62,{az:199,el:33,d:800,Y:1190}],[D-.03,DEN,'io'],[D,DEN]];
 const col=el('Colombes','tag'),ams=el('Ámsterdam','tag');
 return{palabra:'Olímpica',fondos:[[0,C.Vi],[h2+.1,C.G],[h5,C.Cr],[h6,C.Az],[h7,C.Vi],[h8,C.G],[D-.5,C.Vi]],
  marcas:[['giro',h2+.1],['toc',h2+.7],['giro',h3+.1],['giro',h4+.1],['giro',h5+.1],['pop',Math.max(h5+.55,w('h5',1)+.1)],['giro',am+.15],['pop',w('h5',8)-.05],['giro',h6+.1],['sube',sube],['golpe',baja+.26],['giro',h7+.1],['giro',h8+.1],['escribe',w('h8',1)-.05],['ding',w('h8',1)+.6],['vuelve',D-.6]],
  escena(t){const c=cam(K,t),a=t>sube&&t<baja+.5;ver(ARMADO);let z=0;if(a){const k=io((t-sube)/.5);z=t<baja?46*k:caida(t,baja,.26,46)}hueco(a);const m={};for(const k of[...TRIB,'cabinas','techo'])m[k]=z;mover(m);c.Y+=golpe(t,[baja+.26]);E.camara(c)},
  extra(t){etiqueta(col,t,Math.max(h5+.55,w('h5',1)+.1),am+.12,[0,112,27],-20,-190);etiqueta(ams,t,w('h5',8)-.05,h6,[0,-112,27],-20,-190)}}};
