// Placas extruidas por capas. Los textos se pintan como texto, nunca como HTML.
window.insignias=function(canvas,id,s,angle){
 const c=canvas.getContext('2d'), tau=Math.PI*2;
 c.clearRect(0,0,900,560);c.save();
 const sx=Math.cos(angle), dx=Math.sin(angle), dy=.34;
 function rect(x,y,w,h,r,paint){
   c.fillStyle=paint;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
 }
 function disc(x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function polygon(points,color){
   c.fillStyle=color;c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fill()
 }
 function gradient(x1,y1,x2,y2,...colors){
   const g=c.createLinearGradient(x1,y1,x2,y2);
   colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function edge(x,y,w,h,r,color,n){
   for(let i=n;i>0;i-=1){rect(x+i*dx,y+i*dy,w,h,r,color);rect(x+i*dx,y+i*dy,w,h,r,'#17093780')}
   rect(x,y,w,h,r,color);rect(x,y,w,h,r,gradient(x,y,x+w,y+h,'#ffffff66','#ffffff00','#09032133'))
 }
 function letters(word,size,w,paint,face){
   c.font='700 '+size+'px '+face;c.textAlign='center';c.textBaseline='middle';
   c.save();const scale=Math.min(1,w/Math.max(1,c.measureText(word).width));c.scale(scale,scale);
   c.lineJoin='round';c.strokeStyle='#140d3277';c.lineWidth=3;
   c.strokeText(word,0,4);
   for(let n=10;n>=0;n--) {c.fillStyle=n?'#24133188':paint;c.fillText(word,n*dx,n*.8)}
   c.restore()
 }
 c.translate(450,265);
 if(id==='llavero'){
   // Dos planos de esmalte y un aro partido en perspectiva. El canto se proyecta en el eje de giro.
   const w=320+s.largo*4.6,h=190,r=56, tilt=.27;
   c.save();c.scale(1,.2);c.fillStyle=gradient(-312,0,312,0,'#09052100','#080522aa','#09052100');
   c.beginPath();c.ellipse(10,965,330,62,0,0,tau);c.fill();c.restore();
   c.rotate(-.215);c.transform(sx,dx*.14,0,Math.cos(tilt),73,0);
   const side=-Math.sin(angle)/sx,under=.60;
   const L=-w/2, R=w/2;
   function profile(z,inside,fill){
     c.save();c.translate(z*side,z*under);c.fillStyle=fill;
     c.beginPath();c.roundRect(L+inside,-h/2+inside,w-inside*2,h-inside*2,r-inside);
     c.moveTo(L+61,0);c.arc(L+41,0,20,0,tau);c.fill('evenodd');c.restore()
   }
   const dark=gradient(L,-80,R,100,'#261536','#0d0b2b','#42245e','#160e29');
   for(let z=48;z>=0;z-=2){
     profile(z,0,z>38||z<4?dark:z<10?'#ffe4a1':s.color);
     if(z>=10&&z<=38)profile(z,0,z%6===0?'#160b3577':'#1a0d3155')
   }
   profile(0,4,s.color);
   profile(0,4,gradient(L,-95,L+25,95,'#ffffff99','#ffffff19','#ffffff00','#1b092d44'));
   c.save();
   c.lineWidth=3;c.strokeStyle='#fff4d688';c.beginPath();c.roundRect(L+13,-82,w-26,164,44);c.stroke();
   c.strokeStyle='#28143c88';c.lineWidth=8;c.beginPath();c.arc(L+41,0,24,0,tau);c.stroke();c.restore();
   // Letras corpóreas con bisel claro y sombra de contacto.
   const face=s.fuente==='Píxel'?'Bitcount':'Rambla',word=s.nombre.trim()||'...';
   c.save();c.translate(5,-3);c.textAlign='center';c.textBaseline='middle';
   c.font='700 132px '+face;c.lineJoin='round';
   const scale=Math.min(.94,(w-168)/Math.max(1,c.measureText(word).width));
   c.scale(scale,scale);
   c.strokeStyle='#190d3655';c.lineWidth=9/scale;c.strokeText(word,0,6/scale);
   for(let z=0;z>=-15;z--){
     c.lineWidth=5/scale;c.strokeStyle=z===-15?'#50304c':'#22143a';
     c.strokeText(word,z*side/scale,z*under/scale)
   }
   c.translate(-15*side/scale,-15*under/scale);
   c.fillStyle='#291b40';c.fillText(word,0,3);c.fillStyle=s.rival;c.fillText(word,0,0);
   c.fillStyle=gradient(0,-62,12,64,'#ffffff99','#ffffff00','#35122620');c.fillText(word,0,0);
   c.restore();
   function star(x,y,r){
     c.save();c.translate(x,y);c.scale(r/7,r/7);
     const pts=[[0,-8],[2,-2],[7,0],[2,2],[0,8],[-2,2],[-7,0],[-2,-2]];
     c.translate(0,3);polygon(pts,'#3f244a');c.translate(0,-3);polygon(pts,'#ffdb70');
     rect(-1,-2,2,3,0,'#fff9d8');c.restore()
   }
   star(R-47,6,24);star(R-65,-26,9);star(R-34,40,8);
   // La parte trasera del anillo pasa por el ojal, el frente queda sobre la placa.
   function ring(x,y,rx,ry,thickness,start,end){
     c.save();c.translate(x,y);c.lineCap='round';
     const metal=gradient(-rx,-ry,rx,ry,'#624d74','#d4c6dd','#fffdf4','#7c7290','#312742','#fff3cf','#f8f5ff','#99829b','#fffadd');
     for(const [line,dy,style] of [[thickness+4,5,'#1a0b2f'],[thickness+1,3,'#604d6b'],[thickness,0,metal],[2,-3,'#fffffb99']]){
       c.strokeStyle=style;c.lineWidth=line;c.beginPath();c.ellipse(0,dy,rx,ry,-.12,start,end);c.stroke()
     }c.restore()
   }
   ring(L-90,-13,83,96,16,.02,tau-.04);
   ring(L-87,-15,73,87,9,.78,tau-.38);
   ring(L+4,0,38,16,11,-.23,Math.PI*1.06);
   ring(L+4,0,38,16,10,Math.PI,Math.PI*1.39);
 }else if(id==='podio'){
   const places=[0,-265,265], colors=[['#fff4bc','#ffba30','#a85c1a'],['#fff','#c4c8db','#626789'],['#ffdfaf','#ea955e','#9d462a']];
   for(let j=s.puestos-1;j>=0;j--){
     c.save();c.translate(s.puestos===2?135+places[j]:places[j],j?63:-7);
     const factor=.75+s.diametro/260;c.scale(sx*factor,factor);
     const [light,gold,brown]=colors[j];
     polygon([[-75,-230],[-22,-230],[25,-91],[-20,-90]],s.color);
     polygon([[-75,-230],[-22,-230],[25,-91],[-20,-90]],'#14083755');
     polygon([[75,-230],[22,-230],[-25,-91],[20,-90]],s.color);
     polygon([[63,-230],[51,-230],[6,-91],[18,-91]],'#fffae878');
     c.translate(0,45);
     rect(-32,-151,64,39,11,brown);rect(-32,-155,64,39,11,gold);rect(-16,-148,32,12,4,'#331c44');
     for(let i=20;i>=0;i--)disc(i*dx,i*.55,132,brown);
     const metal=gradient(-80,-110,100,105,brown,light,gold,brown,light);
     disc(0,0,132,metal);disc(0,0,120,brown);disc(0,0,116,gradient(0,-124,0,125,gold,light,gold));
     c.save();c.translate(0,-73);
     if(s.emblema==='Estrella')polygon(Array.from({length:10},(_,i)=>[Math.sin(i*tau/10)*(i%2?12:27),-Math.cos(i*tau/10)*(i%2?12:27)]),brown);
     if(s.emblema==='Corona')polygon([[-30,-16],[-12,0],[0,-25],[13,0],[30,-16],[23,17],[-23,17]],brown);
     if(s.emblema==='Rayo')polygon([[3,-25],[-18,4],[-2,4],[-5,22],[19,-7],[4,-7],[13,-25]],brown);
     c.restore();letters(String(j+1),87,116,brown,'Mago');c.translate(0,66);
     letters(s.nombre||'…',26,167,'#392335','Rambla');c.restore()
   }
 }else{
   c.scale(sx,.96);c.rotate(.025*dx);
   edge(-345,-228,690,456,12,'#de9352',42);
   rect(-324,-207,648,414,0,'#271943');
   c.translate(-312,-195);c.scale(3,3);
   const ink='#322050',sun='#ffd380',cream='#fff3cd',sea='#4aadd0',sky=s.color;
   const pos=s.sol*1.48+30;
   rect(0,0,208,130,0,sky);
   c.save();c.beginPath();c.rect(0,0,208,130);c.clip();
   const shift=(50-s.sol)/50*s.profundidad;
   function layer(fn,n){c.save();c.translate(shift*n,n*s.profundidad*.6);fn('#15113688');c.restore();fn(null)}
   disc(pos,40,22,sun);
   layer(sh=>{
     for(const [x,y] of [[14,23],[119,12],[180,43]]){
      rect(x,y,27,3,0,sh||cream);rect(x+5,y-4,12,4,0,sh||cream)
     }
     for(let i=0;i<26;i++){
      const h=4+(i*13)%11+(s.paisaje==='Ciudad'?(i*19)%37:0);
      rect(i*8,77-h,8,h,0,sh||ink);
      for(let j=1;j<h-2;j+=5)rect(i*8+2,78-h+j,3,2,0,sh||sun)
     }
   },.45);
   rect(0,76,208,54,0,sea);
   for(let i=0;i<23;i++)rect((i*37)%208,80+i*7%44,8+i%7,1,0,cream);
   for(let i=0;i<11;i++)rect(pos-15+i*13%17,77+i*4,12+i*17%16,2,0,sun);
   if(s.paisaje==='Faro')layer(sh=>{
     polygon([[0,104],[34,86],[66,91],[97,106],[111,130],[0,130]],sh||ink);
     polygon([[37,89],[42,30],[56,30],[62,89]],sh||cream);
     rect(39,57,19,9,0,sh||ink);rect(38,28,22,5,0,sh||ink);
     rect(42,18,14,10,0,sh||sun);polygon([[37,18],[49,8],[61,18]],sh||ink);
     rect(46,77,6,12,0,sh||ink)
   },1);
   else if(s.paisaje==='Veleros')for(let j=0;j<3;j++){
     c.save();c.translate(34+j*67,111-j%2*18);c.scale(j%2?.64:1,j%2?.64:1);
     layer(sh=>{polygon([[-22,0],[22,0],[16,7],[-14,7]],sh||ink);
      polygon([[0,-5],[0,-51],[-22,-5]],sh||cream);polygon([[3,-5],[3,-43],[21,-5]],sh||sun)},.7);c.restore()
   }
   layer(sh=>{for(let i=0;i<24;i++)rect(i*9,125-Math.round(3*Math.sin(i)),10,13,0,sh||ink)},.7);
   c.restore()
 }
 c.restore()
};
