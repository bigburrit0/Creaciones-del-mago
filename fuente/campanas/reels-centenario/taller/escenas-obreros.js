// El taller contra la historia: 1.100 obreros (uno por figura) contra una impresora y una persona
export default ({$,E,P,s,e,w,cl,L,out,io,cam,caida,golpe,el,etiqueta,mover,ver,hueco,seco,C,TRIB,LUZ,ARMADO})=>{
 const D=P.dur,c=i=>s('c'+i)-.14,c2=c(2),c3=c(3),c4=c(4),c5=c(5),c6=c(6),c7=c(7);
 const HER={az:33,el:12.5,d:560,x:40,y:0,z:26,Y:1130},une=w('c5',11)+.12,abre=w('c5',7)-.1;
 const K=[[0,HER],[c2,{...HER,az:29,d:515}],[c2+.8,{az:203,el:36,d:930,Y:850},'io'],[c3,{az:195,el:36,d:920,Y:850}],[c4-.01,{az:195,el:36,d:920,Y:850}],
  [c4,{az:226,el:24,d:985,z:78,Y:960}],[c5,{az:196,el:27,d:965,z:82,Y:960}],[c5+.6,{az:16,el:13,d:285,f:2100,x:122,y:0,z:50,Y:990},'io'],[c6,{az:26,el:15,d:268,f:2100,x:122,y:0,z:50,Y:990}],
  [c6+.7,{az:197,el:44,d:262,x:-108,y:0,z:6,Y:1010},'io'],[c7,{az:186,el:41,d:240,x:-110,y:0,z:6,Y:1010}],[c7+.6,{az:200,el:33,d:800,Y:1190},'io'],[D-.6,{az:188,el:33,d:800,Y:1190}],[D-.02,HER,'io'],[D,HER]];
 // 1.100 figuras: 44 × 25
 const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;$('#capa').append(cv);const x=cv.getContext('2d');const M=['.XX.','.XX.','XXXX','XXXX','.XX.','X..X','X..X'];const fig=(X,Y,p,col)=>{x.fillStyle=col;for(let j=0;j<7;j++)for(let i=0;i<4;i++)if(M[j][i]==='X')x.fillRect(X+i*p,Y+j*p,p+.4,p+.4)};
 const azar=[...Array(1100)].map((_,i)=>{const q=Math.sin(i*127.1)*43758.5;return q-Math.floor(q)});
 const gente=(t)=>{x.clearRect(0,0,1080,1920);const fin=t>D-.55,k0=fin?cl((t-D+.55)/.5):1;if(t>c2+.7&&!fin)return;for(let i=0;i<1100;i++){const f=Math.floor(i/44),q=i%44,X=14+q*24,Y=560+f*50;let y=Y+Math.sin(t*7+azar[i]*6.3)*3,al=1;if(!fin&&t>c2-.1){const g=(t-c2+.1-azar[i]*.25)/.4;if(g>0){y+=1500*g*g;if(g>1)continue}}if(fin&&azar[i]>k0)continue;fig(X,y,4.4,azar[i]>.72?'#FFBB48':azar[i]>.4?'#8E74DB':'#F3E9D2')}};
 const st=document.createElement('style');st.textContent=`.car{position:absolute;background:#FAF5E9;border:6px solid #211535;box-shadow:12px 12px 0 #211535;text-align:center;font:600 54px/1 Bit}.car small{display:block;font:700 36px/1 Ram;color:#5B3FA6;margin-top:6px}
 .pla{position:absolute;width:300px;background:#FAF5E9;border:6px solid #211535;box-shadow:10px 10px 0 #211535}.pla img{display:block;width:288px;height:288px}.pla b{display:block;font:600 50px/1 Bit;text-align:center;padding:8px 0 14px}
 #reloj{left:50%;top:1348px;background:#211535;color:#FFBB48;font:600 78px/1 Bit;padding:12px 30px 18px;white-space:nowrap;box-shadow:10px 10px 0 rgba(33,21,53,.3)}#reloj small{font:700 34px/1 Ram;color:#FAF5E9;margin-left:18px}
 .chip{position:absolute;width:132px;height:132px;border-radius:50%;border:7px solid #211535;box-shadow:8px 8px 0 #211535}`;document.head.append(st);
 const px=(R,W,H)=>`<svg viewBox="0 0 ${W} ${H}" width="210" height="190" shape-rendering="crispEdges" style="display:block;margin:0 auto 8px">${R.map(([a,b,c,d,f])=>`<rect x="${a}" y="${b}" width="${c}" height="${d}" fill="${f}"/>`).join('')}</svg>`;
 const T='#211535',imp=el(px([[2,1,18,2,T],[2,1,2,17,T],[18,1,2,17,T],[1,17,20,2,T],[4,6,14,1,T],[9,5,4,3,'#5B3FA6'],[10,8,2,2,'#FFBB48'],[6,15,10,1,'#8b8b8b'],[7,12,8,3,'#8ec0ea'],[8,11,1,1,T],[8,13,6,1,'#5fae5f']],22,20)+'Impresora<small>una</small>','car'),yo=el(px([[8,1,6,6,T],[9,2,4,3,'#F3C79B'],[5,7,12,7,'#5B3FA6'],[3,7,2,6,'#5B3FA6'],[17,7,2,6,'#5B3FA6'],[7,14,3,5,T],[12,14,3,5,T],[9,9,4,3,'#FFBB48']],22,20)+'Yo<small>una persona</small>','car');
 imp.style.cssText='left:96px;top:1072px;width:400px;padding:18px 0 20px';yo.style.cssText='left:584px;top:1072px;width:400px;padding:18px 0 20px';
 const TI=['3 h 54','14 min','6 h 25','8 h 24','52 min','19 min'],MI=[234,14,385,504,52,19],pl=TI.map((h,i)=>{const d=el(`<img src="placa${i+1}.jpg"><b>${h}</b>`,'pla');d.style.left=60+(i%3)*330+'px';d.style.top=556+Math.floor(i/3)*384+'px';return d});
 const rel=el('','abs');rel.id='reloj';const ch=['#a9a9a9','#86b5dc','#f0f0ee','#5fae5f','#2c2c31'].map((q,i)=>{const d=el('','chip');d.style.background=q;d.style.left=94+i*190+'px';d.style.top='1296px';return d});
 const alto=el('100 m<small>la de verdad</small>','tag'),regla=el('','abs');regla.style.cssText='width:7px;background:#FFBB48;left:0';
 const fuente=el('1.100, según FIFA','abs');st.textContent+='#ren{top:1456px!important}';fuente.style.cssText='right:60px;top:1456px;font:700 31px/1 Ram;padding:11px 20px 13px;background:rgba(33,21,53,.86);color:#FAF5E9;border-radius:40px';
 const NU={base:0,hueco:0,calle:0,blancos:62,oli:118,col:118,ams:118,ame:118,campo:178,foso:196,plateas:196,lineas:214,cabinas:150,techo:164,torre:190,alas:190,luz0:178,luz1:178,luz2:178,luz3:178,tablero:178};
 const t0=c3+.12,paso=.17;
 return{palabra:'TORRE',fondos:[[0,C.Vi],[c2+.1,C.G],[c3,C.Cr],[c4,C.Az],[c5,C.Vi],[c6,C.G],[c7,C.Cr],[D-.5,C.Vi]],
  marcas:[['giro',c2+.1],['pop',w('c2',5)-.05],['pop',w('c2',7)-.05],['giro',c3+.1],...pl.map((_,i)=>['toc',t0+i*paso+.05]),['imprime',t0],['giro',c4+.1],...ch.map((_,i)=>['paso',c4+.35+i*.14,i]),['giro',c5+.1],['sube',abre],['golpe',une],['giro',c6+.1],['ding',w('c6',7)],['giro',c7+.1],['escribe',w('c7',1)-.05],['ding',w('c7',1)+.6],['vuelve',D-.6]],
  escena(t){const q=cam(K,t);gente(t);const pla=t>c3+.12&&t<c4;const ex=t>=c4&&t<c5+.3?(t<c5?out((t-c4+.12)/.7):1-io((t-c5)/.3)):0;const si=[...ARMADO],m={};
   if(ex>0){si.push('blancos','lineas');for(const k in NU)m[k]=NU[k]*ex+(ex>.9&&NU[k]?Math.sin(t*2.4+NU[k]*.05)*2.6:0)}
   const mit=t>c5+.3&&t<c6+.35;if(mit){si.splice(si.indexOf('torre'),1);si.push('mitadA','mitadB');const a=io((t-abre)/.45)*(1-cl((t-une+.16)/.16)**2);m.mitadA=[0,17*a,0];m.mitadB=[0,-17*a,0]}
   ver(pla?[]:si);E.sombra.visible=!pla;hueco(ex>0);seco(ex>0?1:0);if(ex>0){E.mesh.blancos.visible=E.mesh.lineas.visible=true}mover(m);q.Y+=golpe(t,[une])*.6;if(t>c3&&t<c3+.2)q.Y+=2200*((t-c3)/.2)**2;E.camara(q)},
  extra(t){const sale=(a,b)=>out((t-a)/.3)*(1-cl((t-b+.12)/.12));[[imp,w('c2',5)-.05,-1.5],[yo,w('c2',7)-.05,1.5]].forEach(([d,a,r])=>{const k=sale(a,c3+.1);d.style.display=t>a&&t<c3+.1?'block':'none';d.style.transform=`translateY(${(1-k)*70}px) rotate(${r}deg) scale(${.92+.08*k})`;d.style.opacity=cl(k*3)});
   let mi=0;pl.forEach((d,i)=>{const a=t0+i*paso,k=out((t-a)/.3),b=c4-.02;d.style.display=t>a&&t<b?'block':'none';d.style.transform=`translateY(${(1-k)*120}px) rotate(${(i%2?1:-1)*(1.2+2*(1-k))}deg)`;d.style.opacity=cl(k*3);mi+=MI[i]*cl((t-a)/.4)});
   mi=Math.round(mi);rel.style.display=t>t0&&t<c4-.02?'block':'none';rel.innerHTML=`${Math.floor(mi/60)} h ${String(mi%60).padStart(2,'0')}<small>estimadas</small>`;rel.style.transform='translateX(-50%)';$('#ren').style.display=t>c3+.1&&t<c4?'none':'block';
   ch.forEach((d,i)=>{const a=c4+.35+i*.14,k=out((t-a)/.3);d.style.display=t>a&&t<c5-.02?'block':'none';d.style.transform=`scale(${.6+.4*k})`;d.style.opacity=cl(k*3)});
   const ra=w('c5',4)-.1,rb=abre+.1,on=t>ra&&t<rb;regla.style.display=on?'block':'none';if(on){const[x0,y0]=E.proy(136,-22,5),[x1,y1]=E.proy(136,-22,106),k=out((t-ra)/.5);regla.style.left=x0+'px';regla.style.top=L(y0,y1,k)+'px';regla.style.height=(y0-y1)*k+'px'}etiqueta(alto,t,ra+.15,rb,[136,-22,58],-165,0);if(alto.hilo)alto.hilo.style.display='none';
   fuente.style.display=t<c2+.15||t>D-.3?'block':'none'}}};
