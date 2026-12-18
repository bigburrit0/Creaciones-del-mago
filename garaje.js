// Módulos de seis plazas. Proyección ortográfica, sin dimensiones de fabricación.
window.garaje = function(canvas,s,angle,entry=1){
  const c=canvas.getContext('2d'), count=Math.ceil(s.autos/6);
  const cols=Math.min(count,s.columnas), rows=Math.ceil(count/cols);
  const a=Math.max(-1.15,Math.min(1.15,angle)), cs=Math.cos(a), sn=Math.sin(a);
  const w=302,h=250,d=64,g=8, W=cols*(w+g)-g,H=rows*(h+g)-g;
  const k=Math.min(796/(W*cs+Math.abs(sn)*d),495/(H+.145*(Math.abs(sn)*W+d)));
  const line=(x,y,z)=>[450+k*(x*cs+z*sn),280+k*(y+.145*(z*cs-x*sn))];
  c.clearRect(0,0,900,560);
  const palette=['#ffab27','#7acafc','#ee5764','#99d7a5','#d49bfa','#f5e9ca','#ef7c39','#68dcca'];
  function face(x,y,z,x1,y1,z1,x2,y2,z2,fn){
    const [u,v]=line(x,y,z), [p,q]=line(x+x1,y+y1,z+z1), [r,t]=line(x+x2,y+y2,z+z2);
    c.save();c.setTransform(p-u,q-v,r-u,t-v,u,v);fn();c.restore();
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function car(i,offset){
    c.save();c.translate(offset,0);
    const paint=palette[(i*3)%palette.length];
    rect('#0c081c99',1,45,112,7);
    rect('#281b36',0,23,110,16);
    rect(paint,3,20,106,16);rect(paint,15,15,72,5);rect(paint,24,7,53,8);
    rect(paint,30,3,42,4);rect('#fff4cd88',30,3,42,3);
    rect('#2f315b',29,10,21,10);rect('#181b3e',54,10,20,10);
    rect('#9eefff88',29,10,17,4);rect('#9eefff88',54,10,16,4);
    rect('#fff6cb88',4,21,103,3);rect('#180f3144',3,31,106,5);
    rect('#fffad3',99,24,11,6);rect('#fa4654',2,24,6,5);
    if(i%2) {rect('#18152b',0,12,15,4);rect('#18152b',6,16,4,7)}
    else {rect('#fffada',53,24,9,10);rect('#fffada',66,24,4,10)}
    for(const x of [24,86]) {
      for(const [r,fill] of [[13,'#0f0c1b'],[8,'#aca7bc'],[5,'#37365b'],[2,'#faf2cd']]){
        c.fillStyle=fill;c.beginPath();c.arc(x,38,r,0,Math.PI*2);c.fill()
      }
    }
    c.restore()
  }
  for(let j=0;j<count;j++){
    const row=Math.floor(j/cols), col=sn>0?j%cols:Math.min(cols,count-row*cols)-1-j%cols;
    const index=row*cols+col, X=-W/2+col*(w+g), Y=H/2-(row+1)*(h+g)+g;
    const edge=sn>0?0:w;
    face(X+edge,Y,-d/2,0,0,1,0,1,0,()=>{
      rect(s.color,0,0,d,h);rect('#10082977',0,0,d,h);
      for(let r=0;r<3;r++)rect('#1b173b66',6,r*80+12,d-12,66);
    });
    face(X,Y,-d/2,1,0,0,0,0,1,()=>{
      rect(s.color,0,0,w,d);rect('#fff2cd55',0,0,w,d);rect('#fff4dd66',0,d-4,w,4);
    });
    face(X,Y,d/2,1,0,0,0,1,0,()=>{
      rect(s.color,0,0,w,h);rect('#0d0a2544',0,0,w,h);
      for(let i=0;i<6;i++){
        const x=9+i%2*146,y=9+Math.floor(i/2)*80, n=index*6+i;
        const active=n<s.autos;
        const grad=c.createLinearGradient(0,y,0,y+72);
        grad.addColorStop(0,active?'#674872':'#312e4c');grad.addColorStop(1,'#17122a');
        rect(grad,x,y,137,72);rect('#0c082e66',x,y,137,9);rect('#544560',x,y+63,137,9);
        rect(s.color,x-4,y+72,146,4);rect('#fffbeb66',x-3,y+72,144,2);
        if(active){
          rect('#ffe098',x+19,y+3,99,2);
          c.save();c.translate(x+13,y+13);c.beginPath();c.rect(-12,-9,135,61);c.clip();
          car(n,Math.min(0,(entry*1.4-1-(n%6)*.08)*133));c.restore();
        }else{
          rect('#9a88af88',x+60,y+34,17,3);rect('#9a88af88',x+67,y+27,3,17)
        }
      }
    })
  }
};
