/* Simulación de litofanía. La foto queda en memoria y nunca entra en la receta. */
(() => {
  "use strict";
  const W = 540, H = 405;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const make = (width, height) => Object.assign(document.createElement("canvas"), {width, height});
  let photo, demo, crop, surface, gray, cropKey, lightKey, sequence = 0;

  // Faro al atardecer. Dibujo en 180 × 135 niveles de gris, con tramas de 1 píxel.
  function lighthouse() {
    const panel = make(180, 135);
    const g = panel.getContext("2d");
    let seed = 1947;
    const rnd = () => (seed = 16807 * seed % 2147483647) / 2147483647;
    function box(x,y,w,h,k) {
      g.fillStyle = "rgb("+k+","+k+","+k+")";
      g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function oval(x,y,rx,ry,k) {
      for(let j=-ry;j<=ry;j++){
        const half = Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
        box(x-half,y+j,2*half+1,1,k);
      }
    }
    function line(x,y,x2,y2,k) {
      const n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
      for(let i=0;i<=n;i++) box(x+(x2-x)*i/n,y+(y2-y)*i/n,1,1,k);
    }
    for(let y=0;y<84;y++) box(0,y,180,1,78+Math.floor(y/5)*8);
    for(let i=0;i<40;i++) {
      const x=rnd()*180,y=rnd()*40;
      box(x,y,1,1,140+Math.floor(95*rnd()));
      if(i%10===0) {box(x-1,y,3,1,219);box(x,y-1,1,3,219);}
    }
    for (const [x,y,r,k] of [[46,55,40,183],[46,55,32,207],[46,55,26,233],[46,55,22,255]])
      oval(x,y,r,r,k);
    for (const [x,y,r,k] of [[8,33,8,135],[72,54,6,159],[155,50,12,144],[18,63,6,176],[155,27,5,125]]) {
      for(let j=0;j<6;j++){
        const a=x+j*r-r*2,b=2+Math.floor(r*rnd());
        oval(a,y-b,b+3,b,k+19);
        oval(a,y-b+2,b+3,b,k);
      }
      box(x-3*r,y,7*r,2,k+10);
      box(x-2*r,y+3,r*6,1,k+33);
    }
    for (const [x,y] of [[79,24],[91,32],[72,34],[147,15]]) {
      line(x-6,y-2,x-3,y-2,43); line(x-3,y-2,x,y,43);
      line(x,y,x+3,y-3,43); line(x+3,y-3,x+5,y-3,43);
    }
    // Costa, lancha y reflejo del sol sobre el agua.
    for(let x=0;x<180;x++) {
      const h=Math.round(5+4*Math.sin(x/13)+2*Math.cos(x/5)+rnd()*2);
      box(x,84-h,1,h,134);
    }
    for(let y=84;y<135;y++) {
      const k=145-Math.round((y-84)*1.65);
      box(0,y,180,1,k);
      for(let i=0;i<23;i++) {
        const x=rnd()*180;
        box(x,y,2+rnd()*11,1,k-18+Math.round(rnd()*49));
      }
      for(let i=0;i<5;i++){
        const x=42+(rnd()-.5)*(y-68);
        box(x,y,2+rnd()*14,1,198+Math.round(57*rnd()));
      }
    }
    for(let i=1;i<=17;i++) box(22-Math.floor(i*.6),69+i,Math.ceil(i*.6),1,46);
    line(23,69,23,88,28);line(24,76,29,86,57);
    box(10,88,21,1,35);box(12,89,17,2,35);box(13,92,15,1,90);

    // Torre con balcón, farol y dos ventanas en sombra.
    const X=119;
    box(X,11,1,10,27);box(X-1,11,3,2,27);
    for(let i=0;i<=8;i++) box(X-i-1,16+i,i*2+3,1,i<5?48:22);
    box(X-10,24,21,2,18);box(X-8,26,17,11,41);
    for(const j of [-6,-2,2]) box(X+j,26,3,9,244);
    box(X+6,26,2,9,139);
    for(let y=0;y<60;y++) {
      const r=8+Math.floor(y/10), k=(y>7&&y<18)||(y>34&&y<45)?80:214;
      box(X-r,38+y,2*r+1,1,32);
      box(X-r+1,38+y,r+4,1,k);
      box(X-r+2,38+y,2,1,k+21);
      box(X+2,38+y,r-4,1,Math.round(.64*k));
      box(X+r-3,38+y,3,1,Math.round(.4*k));
    }
    for(let y of [58,85]){box(X-4,y,4,7,33);box(X-3,y+1,1,4,108);}
    box(X-13,37,27,3,16);box(X-13,32,27,1,20);
    for(let x=-12;x<=12;x+=4)box(X+x,32,1,5,22);
    box(132,77,23,20,134);box(143,77,12,20,67);
    for(let i=0;i<=8;i++) box(136-i,70+i,15+i*2,1,34);
    box(136,82,4,7,246);box(147,81,5,16,21);
    for(let i=0;i<4;i++){box(67+6*i,96-i,1,9,27);line(67+6*i,98-i,73+6*i,97-i,27);}
    for(let x=0;x<180;x++){
      const y=x<58 ? 136 : Math.round(119-Math.min(24,(x-58)/1.9)+4*Math.sin(x/6)+2*rnd());
      box(x,y,1,140-y,30);box(x,y,1,3,66);
    }
    for(let i=0;i<96;i++) {
      const x=Math.floor(rnd()*123)+58,y=120+Math.round(rnd()*28-(x-58)*.17);
      box(x,y,2+rnd()*8,1,14+Math.floor(48*rnd()));
    }
    for(let j=0;j<14;j++) {
      const x=137+Math.floor(rnd()*45), y=104+Math.floor(rnd()*23);
      line(x,y,x+6,y-10,76);line(x+1,y-2,x-2,y-9,83);box(x+5,y-11,3,3,101);
    }
    return panel;
  }

  function invalidate() { cropKey = lightKey = ""; }
  function reset() {
    ++sequence;
    if(photo) photo.width=0;
    photo=undefined;
    if (crop) crop.width=W;
    if (surface) surface.width=W;
    gray?.fill(0);
    invalidate();
  }

  async function load(file) {
    const ticket=++sequence;
    if (!(file instanceof Blob) || !/^image\/(jpeg|png|webp)$/i.test(file.type))
      throw new Error("Elegí una imagen JPG, PNG o WebP.");
    if(file.size>15*1024*1024) throw new Error("Elegí una foto de hasta 15 MB.");
    let bitmap;
    try {
      bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});
      if(ticket!==sequence) return;
      // Limitar la copia persistente incluso si el teléfono entrega una cámara de muchos MP.
      const ratio=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
      const staging=make(Math.max(1,Math.round(bitmap.width*ratio)),Math.max(1,Math.round(bitmap.height*ratio)));
      const g=staging.getContext("2d");
      g.imageSmoothingQuality="high";
      g.drawImage(bitmap,0,0,staging.width,staging.height);
      if(photo) photo.width=0;
      photo=staging;
      invalidate();
    } catch {
      if(ticket===sequence) throw new Error("No pude leer esa foto. Probá con otro archivo JPG, PNG o WebP.");
    } finally { bitmap?.close(); }
  }

  function texture({zoom=100,x=0,y=0,contraste=100,luz=true}) {
    const key=[zoom,x,y].join("/");
    if(key!==cropKey){
      const src=photo || (demo ||= lighthouse());
      const scale=Math.max(W/src.width,H/src.height)*clamp(zoom,100,250)/100;
      const w=W/scale,h=H/scale;
      const startX=(src.width-w)*(clamp(x,-100,100)+100)/200;
      const startY=(src.height-h)*(clamp(y,-100,100)+100)/200;
      crop ||= make(W,H);
      const c=crop.getContext("2d",{willReadFrequently:true});
      c.fillStyle="#fff"; c.fillRect(0,0,W,H);
      c.imageSmoothingEnabled=!!photo;
      c.drawImage(src,startX,startY,w,h,0,0,W,H);
      const rgb=c.getImageData(0,0,W,H).data;
      gray ||= new Uint8Array(W*H);
      for(let p=0,i=0;p<gray.length;p++,i+=4) gray[p]=(54*rgb[i]+183*rgb[i+1]+19*rgb[i+2])>>8;
      cropKey=key; lightKey="";
    }
    const tone=[luz,contraste].join("/");
    if(tone!==lightKey){
      surface ||= make(W,H);
      const ctx=surface.getContext("2d");
      const image=ctx.createImageData(W,H), data=image.data, contrast=clamp(contraste,40,180)/100;
      for(let j=0,i=0,p=0;j<H;j++){
        const layer=j%3===0?-3:0;
        for(let k=0;k<W;k++,p++,i+=4){
          const val=gray[p];
          if(luz) {
            // Transmisión cálida con caída de luz en los bordes.
            const t=clamp((val-128)*contrast/255+.5,0,1);
            const light=1.09-.15*((k/W-.5)**2+(j/H-.5)**2);
            data[i]=layer+41+259*t*light;
            data[i+1]=layer+23+211*t*light;
            data[i+2]=layer+38+140*t*t*light;
          } else {
            // Apagada se lee el relieve por sus pendientes y la luz lateral.
            const dx=gray[p+Math.min(2,W-1-k)]-gray[p-Math.min(2,k)];
            const dy=gray[p+(j<H-2?W*2:0)]-gray[p-(j>=2?W*2:0)];
            const z=layer+clamp(((128-val)*.16-(dx+dy)*.5)*contrast,-100,60)-26*k/W;
            data[i]=210+z;data[i+1]=204+z;data[i+2]=211+z*.87;
          }
          data[i+3]=255;
        }
      }
      ctx.putImageData(image,0,0);
      lightKey=tone;
    }
    return surface;
  }

  function render(canvas,s={},angle=0) {
    const ctx=canvas.getContext("2d");
    const {luz=true,curva=false,ancho=15}=s;
    const pic=texture(s);
    const length=390+clamp(ancho,5,25)*7;
    const height=length*.75;
    const a=clamp(angle,-1.1,1.1), sin=Math.sin(a), cos=Math.cos(a);
    // Coordenadas de una sección cilíndrica, en proyección ortográfica.
    const arc=curva?1.23:0, tilt=.22;
    const points=[];
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(let k=0;k<=W;k++){
      const u=k/W-.5, phi=u*arc;
      const x=arc?length*Math.sin(phi)/arc:length*u;
      const z=arc?length*(Math.cos(phi)-1)/arc:0;
      const px=x*cos+z*sin, py=(z*cos-x*sin)*tilt;
      minX=Math.min(px,minX);maxX=Math.max(px,maxX);
      minY=Math.min(py,minY);maxY=Math.max(py,maxY);
      points.push({x:px,y:py});
    }
    for(const p of points){
      p.x+=450-(minX+maxX)/2;
      p.y+=263-(minY+maxY+height)/2;
    }
    ctx.save();
    ctx.setTransform(canvas.width/900,0,0,canvas.height/560,0,0);
    ctx.clearRect(0,0,900,560);
    function halo(cx,cy,w,h,rgb) {
      ctx.save();
      ctx.translate(cx,cy);ctx.scale(w,h);
      const grad=ctx.createRadialGradient(0,0,0,0,0,1);
      grad.addColorStop(0,rgb);grad.addColorStop(1,"transparent");
      ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    function poly(color,...vertices) {
      ctx.fillStyle=color;
      ctx.beginPath();ctx.moveTo(...vertices[0]);
      for(let i=1;i<vertices.length;i++)ctx.lineTo(...vertices[i]);
      ctx.closePath();ctx.fill();
    }
    if(luz) {
      halo(450,260,.70*(maxX-minX)+136,308,"rgba(255,166,79,.57)");
      halo(450,264+height/2,360,50,"rgba(255,156,53,.34)");
    }
    const legs=[points[115],points[W-115]];
    function foot(p,front){
      // Dos soportes independientes, ilustrativos. El fondo queda transparente.
      const fx=p.x, fy=p.y+height;
      const half=32*cos, depth=55*sin, rise=55*cos*tilt;
      const x0=fx+(front?0:-depth), y0=fy+4+(front?0:-rise);
      const left=[x0-half,y0+7*sin],right=[x0+half,y0-7*sin];
      const L=[left[0]+depth,left[1]+rise],R=[right[0]+depth,right[1]+rise];
      if(!front)halo(fx,fy+22,87,17,"rgba(9,5,22,.94)");
      const [b,c]=a>0?[left,L]:[right,R];
      poly("#764a35",b,c,[c[0],c[1]+14],[b[0],b[1]+14]);
      poly("#a25e34",L,R,[R[0],R[1]+14],[L[0],L[1]+14]);
      poly(luz?"#f3b666":"#c48b6b",left,right,R,L);
      if(front){
        poly(luz?"#ffda8e":"#dcaf86",L,R,[R[0],R[1]+3],[L[0],L[1]+3]);
        poly(luz?"#ffc577":"#dbac89",left,right,[right[0],right[1]-10],[left[0],left[1]-10]);
      }
    }
    for(const p of legs) foot(p,false);
    // Borde superior y canto lateral de la placa.
    const dx=-sin*10,dy=-cos*10*tilt;
    const edge=points[a>0?0:W];
    poly(luz?"#b78052":"#847e91",[edge.x,edge.y],[edge.x+dx,edge.y+dy],
      [edge.x+dx,edge.y+dy+height],[edge.x,edge.y+height]);
    ctx.beginPath();
    for(const p of points)ctx.lineTo(p.x,p.y);
    for(let i=W;i>=0;i--)ctx.lineTo(points[i].x+dx,points[i].y+dy);
    ctx.closePath();ctx.fillStyle=luz?"#fff4cb":"#fffcff";ctx.fill();
    // Una columna entera por avance proyectado, sin huecos al girar la placa.
    ctx.imageSmoothingEnabled=!!photo;
    const rim=height*.029;
    const reverse=a<0;
    for(let n=0;n<W;n++){
      const k=reverse?W-1-n:n;
      const p=points[k], q=points[k+1];
      const x=Math.round(p.x),y=Math.round(p.y);
      const width=Math.round(q.x)-x;
      if(width<=0)continue;
      ctx.fillStyle=luz?"#fff1be":"#f1edf0";
      ctx.fillRect(x,y,width,height);
      ctx.fillStyle=luz?"#bc814a":"#9891a4";
      ctx.fillRect(x,y+height-4,width,4);
      if(k>=15 && k<W-15){
        ctx.drawImage(pic,(k-15)*W/(W-30),0,W/(W-30),H,x,y+rim,width,height-2*rim);
      }
      const shade=1-Math.cos(a+arc*((k+.5)/W-.5));
      if(shade>.005){
        ctx.fillStyle="#271633";
        ctx.globalAlpha=shade*(luz?.28:.39);
        ctx.fillRect(x,y,width,height);
        ctx.globalAlpha=1;
      }
    }
    for(const p of legs)foot(p,true);
    ctx.restore();
  }

  window.litofoto={load,reset,render,hasPhoto:()=>!!photo};
})();
