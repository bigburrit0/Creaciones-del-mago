/* Vista isométrica de piezas y bandejas. Todas las cotas de entrada son mm.
   El giro se proyecta en los ejes de la superficie. Cada pieza de revolución
   comparte la misma vista entre las repeticiones del mismo bando. */
(() => {
  "use strict";
  const tables=new WeakMap();
  const tau = 2 * Math.PI;
  const heights = {Rey:95, Reina:85, Alfil:70, Caballo:60, Torre:55, Peón:50};
  const army = ["Torre","Caballo","Alfil","Reina","Rey","Alfil","Caballo","Torre"];
  function tint(hex, k, wash=0) {
    const digits=hex.slice(1);
    const n = parseInt(digits.length===3 ? digits.replace(/./g,"    const n = parseInt(hex.slice(1),16);    const n = parseInt(hex.slice(1),16);") : digits.slice(0,6),16);
    return 'rgb(' + [16,8,0].map((offset,i) =>
      Math.round(Math.min(255, Math.max(0, ((n>>offset)&255)*k+wash*[1,.93,1.1][i])))).join(',') + ')';
  }
  function gradient(ctx,x1,y1,x2,y2,stops) {
    const g=ctx.createLinearGradient(x1,y1,x2,y2);
    for (const [a,v] of stops) g.addColorStop(a,v);
    return g;
  }
  function poly(ctx,points,fill,edge,width=1) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(edge){ctx.lineJoin="round";ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke()}
  }
  function oval(ctx,x,y,w,h,fill) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,tau);
    ctx.fillStyle=fill;
    ctx.fill();
  }
  // La base y el fuste se construyen como anillos en un eje vertical.
  function figurine(kind, color, height, sin, cos, turn, img) {
    const w=Math.ceil(height*.54+4), h=Math.ceil(height*1.18+3);
    const H=h+Math.ceil(height*.31)+3;
    if(img.width!==2*w||img.height!==H){
      img.width=w*2;
      img.height=H;
    }
    const ctx=img.getContext("2d");
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,img.width,img.height);
    ctx.translate(w,h);
    ctx.scale(height,height);
    const shade=(k,v=0)=>tint(color,k,v);
    function coat(r) {
      return gradient(ctx,-r,0,r,0,[
        [0,shade(.43,16)],[.07,shade(.80,38)],[.19,shade(.99,18)],
        [.29,shade(1.04,48)],[.34,shade(1,14)],[.55,shade(.84,6)],
        [.80,shade(.48,5)],[.94,shade(.54,15)],[1,shade(1,33)]
      ]);
    }
    function ring(a,b,r,t) {
      const ya=-a*cos, yb=-b*cos;
      ctx.beginPath();
      ctx.ellipse(0,ya,r,r*sin,0,0,Math.PI);
      ctx.lineTo(-t,yb);
      ctx.ellipse(0,yb,t,t*sin,0,Math.PI,0,true);
      ctx.closePath();
      ctx.fillStyle=coat(Math.max(r,t));ctx.fill();
      oval(ctx,0,yb,t,t*sin,gradient(ctx,-t,yb-t*sin,t,yb+t*sin,
        [[0,shade(1,60)],[.5,shade(.95,17)],[1,shade(.62,8)]]));
    }
    function profile(...rows){
      for(let i=1;i<rows.length;i++){
        const [a,r]=rows[i-1], [b,t]=rows[i];
        ring(a,b,r,t);
      }
    }
    function ball(y,r,x=0) {
      y=-y*cos;
      const g=ctx.createRadialGradient(x-r*.38,y-r*.64,0,x,y,r);
      [[0,shade(.94,110)],[.17,shade(1.08,37)],[.56,shade(.85,8)],[.89,shade(.44,5)],[1,shade(.62,27)]]
        .forEach(([p,c])=>g.addColorStop(p,c));
      oval(ctx,x,y,r,r,g);
    }
    function extrude(points,thickness,phase) {
      const c=Math.cos(phase),s=Math.sin(phase);
      const face=(z)=>points.map(([x,y])=>[x*c-z*s,(x*s+z*c)*sin-y*cos]);
      const a=face(c>0?-thickness:thickness), b=face(c>0?thickness:-thickness);
      const panels=points.map(([x,y],i)=>{
        const j=(i+1)%points.length;
        const [dx,dy]=[points[j][0]-x,points[j][1]-y];
        return {i,j,d:((x+dx/2)*s*cos+(y+dy/2)*sin),tone:Math.max(-1,Math.min(1,(dy+dx*.6)/Math.hypot(dx,dy)))};
      });
      poly(ctx,a,shade(.56));
      panels.sort((x,y)=>x.d-y.d).forEach(({i,j,tone})=>{
        const fill=shade(.78+tone*.2,15+tone*12);
        poly(ctx,[a[i],a[j],b[j],b[i]],fill,fill,.003);
      });
      poly(ctx,b,gradient(ctx,-.18,-.8,.2,-.37,[[0,shade(1,60)],[.4,shade(.94,14)],[1,shade(.45,8)]]),shade(1,23),.006);
      return (x,y)=>[x*c-Math.sign(c)*thickness*s,(x*s+Math.abs(c)*thickness)*sin-y*cos];
    }
    const foot=kind==="Rey"?.21:kind==="Reina"?.218:kind==="Alfil"?.23:.25;
    profile([0,foot*.96],[.025,foot],[.075,foot],[.102,foot*.93],[.116,foot*.75]);
    profile([.116,foot*.77],[.131,foot*.91],[.155,foot*.89],[.18,foot*.72]);
    if(kind==="Caballo"){
      ring(.18,.24,.176,.165);
      const eye=extrude([[-.16,.24],[-.19,.45],[-.15,.71],[-.09,.88],[-.05,1],[.023,.89],
        [.10,.86],[.22,.66],[.20,.58],[.136,.56],[.057,.65],[-.012,.62],[.052,.49],[.16,.30],[.16,.24]],.082,turn);
      if(Math.abs(Math.cos(turn))>.14){
        const [x,y]=eye(.076,.79);oval(ctx,x,y,.024*Math.abs(Math.cos(turn)),.022,shade(.18,3));
      }
    } else if(kind==="Torre"){
      profile([.18,.181],[.27,.18],[.66,.147],[.70,.20],[.74,.21],[.76,.178],[.81,.232],[.87,.23]);
      oval(ctx,0,-.87*cos,.163,.163*sin,shade(.39));
      const blocks=Array.from({length:7},(_,i)=>turn+i*tau/7).sort((a,b)=>Math.sin(a)-Math.sin(b));
      for(const a of blocks){
        const x=.186*Math.cos(a),y=.186*Math.sin(a)*sin;
        ctx.save();ctx.translate(x,y);
        extrude([[-.055,.87],[-.055,1],[.055,1],[.055,.87]],.041,a+Math.PI/2);
        ctx.restore();
      }
    } else {
      const pawn=kind==="Peón", bishop=kind==="Alfil";
      const neck=pawn?.50:bishop?.56:.615;
      profile([.18,foot*.72],[.225,.122],[.30,.09],[.42,.069],[neck-.045,.074],[neck,.136]);
      ring(neck,neck+.032,.152,.15);
      ring(neck+.032,neck+.073,.142,.084);
      if(pawn) ball(.779,.196);
      if(bishop){
        profile([.62,.08],[.68,.129],[.76,.132],[.86,.071],[.925,.017]);
        ball(.96,.04);
      }
      if(kind==="Reina"){
        profile([.683,.086],[.82,.144],[.85,.15],[.868,.13]);
        for(let i=0;i<8;i++){
          const a=turn+i*tau/8;
          ball(.89-.13*Math.sin(a)*sin/cos,.031,.13*Math.cos(a));
        }
        ball(.947,.053);
      }
      if(kind==="Rey"){
        profile([.68,.09],[.78,.143],[.81,.135],[.836,.08]);
        extrude([[-.029,.835],[-.029,.90],[-.08,.90],[-.08,.951],[-.029,.951],[-.029,1],[.029,1],[.029,.951],[.08,.951],[.08,.90],[.029,.9],[.029,.835]],.026,turn);
      }
    }
    return {img,w,h};
  }

  window.tableros=function(canvas,id,s,angle=0){
    const ctx=canvas.getContext("2d");
    const chess=id==="ajedrez", single=chess && s.pieza!=="Juego completo";
    const n=single?1:8;
    const w=chess?s.casilla*n:s.ancho,d=chess?w:s.fondo;
    const h=chess?s.rey*(single?heights[s.pieza]/95:1):s.alto;
    const border=chess?(s.tablero?s.casilla*.28:0):9;
    const th=chess?(s.tablero?s.casilla*.31:0):9;
    const slant=chess?(single?.37:.53):.72;
    const c=Math.cos(angle), t=Math.sin(angle), sin=Math.sin(slant), cos=Math.cos(slant);
    const spanX=(w+border*2)*Math.abs(c)+(d+border*2)*Math.abs(t);
    const spanY=((w+border*2)*Math.abs(t)+(d+border*2)*Math.abs(c))*sin;
    // Al girar un tablero cuadrado la cámara conserva el tamaño de las casillas.
    const diagonal=Math.SQRT2*(w+border*2);
    const frameX=chess?Math.max(diagonal,h*.64):spanX;
    const frameY=chess?diagonal*sin:spanY;
    const scale=Math.min(canvas.width*.91/frameX,canvas.height*.91/(frameY+(th+h)*cos));
    const rank=(x,z)=>x*t+z*c;
    const point=(x,z,y)=>[(x*c-z*t)*scale,(rank(x,z)*sin-y*cos)*scale];
    ctx.save();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.translate(canvas.width/2,canvas.height/2+(h-th)*cos*scale/2);
    function rect(x,z,y,width,depth) {
      return [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([i,j])=>point(x+i*width,z+j*depth,y));
    }
    function sides(low,high,colors,near=true,stroke) {
      for(let a=0;a<4;a++){
        const b=(a+1)%4;
        if((high[b][0]<=high[a][0])!==near) continue;
        poly(ctx,[low[a],low[b],high[b],high[a]],colors[a],stroke);
      }
    }
    function slab(y,width,depth,fill,stroke) {
      poly(ctx,rect(0,0,y,width,depth),fill,stroke);
    }
    const outerW=w+2*border,outerD=d+2*border;
    // Bisel y marquetería de la base.
    const side=["#773f33","#955638","#834134","#663436"];
    const topY=chess?0:h;
    const gradientWood=gradient(ctx,-spanX*scale/2,0,spanX*scale/2,0,
      [[0,"#8a4b36"],[.3,"#dc9750"],[.8,"#8e4b39"],[1,"#c4824f"]]);
    const sw=scale*spanX*.5;
    const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
    shadow.addColorStop(0,"rgba(9,5,24,.76)");
    shadow.addColorStop(.68,"rgba(9,5,24,.47)");shadow.addColorStop(1,"rgba(9,5,24,0)");
    ctx.save();ctx.translate(0,th*scale*cos+6);ctx.scale(sw*1.12,Math.max(20,scale*spanY*.55));
    oval(ctx,0,0,1,1,shadow);ctx.restore();
    if(!chess||s.tablero){
      const bottom=rect(0,0,-th,outerW,outerD), top=rect(0,0,topY,outerW,outerD);
      sides(bottom,top,side,false,"#512635");
      poly(ctx,top,gradientWood,"#ffc678");
      if(!chess){
        sides(rect(0,0,0,w,d),rect(0,0,h,w,d),["#5e2d2f","#824534","#8a5338","#663135"],false);
        slab(0,w,d,"#b77643");
      }
    }
    if(chess){
      if(s.tablero){
        const rim=s.casilla*.18;
        slab(0,w+2*rim,d+2*rim,"#412031","#ffe79d");
        slab(0,w+rim*.8,d+rim*.8,"#a86a39","#ffbd56");
        const step=s.casilla;
        for(let i=0;i<n;i++){
          for(let j=0;j<n;j++){
            const corners=rect(step*(i+.5-n/2),step*(j+.5-n/2),0,step,step);
            const dark=(i+j)%2===1;
            const tone=dark?"#692f30":"#e6aa69";
            const fill=gradient(ctx,...corners[0],...corners[2],
              dark?[[0,"#914735"],[1,"#4e2832"]]:[[0,"#ffe9b1"],[1,"#e5a561"]]);
            poly(ctx,corners,fill,tone,.85);
          }
        }
        const faces=rect(0,0,0,outerW,outerD);
        sides(rect(0,0,-th,outerW,outerD),faces,side,true,"#502639");
        const gold=Array(4).fill("#e69f53");
        sides(rect(0,0,-th*.72,outerW,outerD),rect(0,0,-th*.6,outerW,outerD),gold);
        poly(ctx,faces,null,"#ffd08e",1.5);
      } else {
        slab(0,w,d,"rgba(87,65,119,.32)","#a386bd");
        ctx.setLineDash([4,5]);
        for(let i=1;i<n;i++){
          const step=s.casilla*(i-n/2);
          for(const line of [[point(step,-d/2,0),point(step,d/2,0)],[point(-w/2,step,0),point(w/2,step,0)]]){
            poly(ctx,line,null,"#9279b1",.65);
          }
        }
        ctx.setLineDash([]);
      }
      const pieces=[];
      if(!tables.has(canvas)) tables.set(canvas,new Map());
      const sprites=tables.get(canvas);
      function place(i,j,kind,team){
        const x=(i+.5-n/2)*s.casilla, z=(j+.5-n/2)*s.casilla;
        const r=s.rey*heights[kind]/95*scale;
        const [u,v]=point(x,z,0);
        pieces.push({u,v,r,team,kind,depth:rank(x,z)});
        oval(ctx,u+r*.032,v,r*.32,r*.30*sin,"rgba(30,10,34,.26)");
        oval(ctx,u,v,r*.245,r*.251*sin,"rgba(30,10,34,.42)");
      }
      if(single) place(0,0,s.pieza,0);
      else for(let i=0;i<n;i++){
        place(i,0,army[i],1);place(i,1,"Peón",1);
        place(i,6,"Peón",0);place(i,7,army[i],0);
      }
      pieces.sort((a,b)=>a.depth-b.depth);
      for(const piece of pieces){
        const {u,v,r,team,kind}=piece;
        const key=kind+team;
        let sprite=sprites.get(key);
        const color=team?s.rival:s.color;
        // En la vista general, las coronas conservan el frente legible.
        // En una reposición se puede girar cada detalle de la figura.
        const theta=kind==="Caballo"?angle+(team?1:-1)*(single?.35:1.17):
          !single||kind==="Peón"||kind==="Alfil"?0:angle;
        if(!sprite || color!==sprite.color || sprite.r!==r || sprite.theta!==theta || single!==sprite.single){
          const img=sprite?.img||document.createElement("canvas");
          sprite={...figurine(kind,color,r,sin,cos,theta,img),r,color,theta,single};
          sprites.set(key,sprite);
        }
        ctx.drawImage(sprite.img,Math.round(u-sprite.w),Math.round(v-sprite.h));
      }
    } else {
      // El resto de cada división se reparte por celdas enteras de 42 mm.
      const cells=(size,parts,i)=>42*(Math.round(Math.floor(size/42)*i/parts)-Math.floor(size/42)/2);
      const bins=[];
      for(let row=0;row<s.filas;row++)for(let col=0;col<s.columnas;col++){
        const x1=cells(w,s.columnas,col),x2=cells(w,s.columnas,col+1);
        const z1=cells(d,s.filas,row),z2=cells(d,s.filas,row+1);
        const x=(x1+x2)/2,z=(z1+z2)/2;
        bins.push({x,z,depth:rank(x,z),bw:x2-x1-1,bd:z2-z1-1});
      }
      bins.sort((a,b)=>a.depth-b.depth);
      const paint=(k,a=0)=>tint(s.color,k,a);
      const inside=[paint(.49,7),paint(.69,10),paint(.63,9),paint(.51,6)];
      const outside=[paint(.67,11),paint(.74,13),paint(.71,12),paint(.52,8)];
      for(const {x,z,bw,bd} of bins){
        const top=h-1;
        const shell=rect(x,z,top,bw,bd), throat=rect(x,z,top,bw-5,bd-5);
        sides(rect(x,z,0,bw,bd),shell,outside,true,paint(.34,4));
        poly(ctx,shell,paint(.94,29),paint(.38,7));
        ctx.save();ctx.beginPath();
        for(const [u,v] of throat)ctx.lineTo(u,v);
        ctx.closePath();ctx.clip();
        poly(ctx,throat,paint(.35,2));
        const floor=rect(x,z,3,bw-5,bd-5);
        sides(floor,throat,inside,false);
        const mat=gradient(ctx,...floor[0],...floor[2],[[0,paint(.47,5)],[.53,paint(.87,15)],[1,paint(.94,17)]]);
        poly(ctx,floor,mat,paint(.45,3));
        ctx.restore();
        poly(ctx,throat,null,paint(1,49),1);
      }
      const upper=rect(0,0,h,outerW,outerD),lower=rect(0,0,-th,outerW,outerD);
      sides(lower,upper,side,true,"#4a2430");
      // La veta y la manija identifican el cajón exterior de referencia.
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        const dx=lower[j][0]-lower[i][0],dy=lower[j][1]-lower[i][1];
        if(dx>-2)continue;
        const H=lower[i][1]-upper[i][1];
        ctx.save();
        ctx.transform(-dx,-dy,0,H,upper[j][0],upper[j][1]);
        for(let k=0;k<15;k++){
          const y=.025+.055*k, x=.46+.32*Math.sin(k*1.8);
          poly(ctx,[[x-.14,y],[x,y-.012],[x+.14,y+.015],[x,y+.008]],k%2?"#11052b19":"#ffcc8121");
        }
        if(i===2){
          poly(ctx,[[.30,.38],[.70,.38],[.70,.67],[.30,.67]],"#422032");
          poly(ctx,[[.31,.34],[.69,.34],[.69,.57],[.31,.57]],"#e99d48");
          poly(ctx,[[.31,.34],[.69,.34],[.69,.40],[.31,.40]],"#ffdb91");
          for(const x of [.33,.67])oval(ctx,x,.46,.009,.041,"#713c2b");
        }
        ctx.restore();
      }
      // Labio exterior, con el borde interior a ras de las bandejas.
      const lip=rect(0,0,h,w,d);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        if(upper[j][0]>upper[i][0])continue;
        poly(ctx,[upper[i],upper[j],lip[j],lip[i]],gradientWood,"#d7965b",1.2);
      }
      sides(rect(0,0,-th*.6,outerW,outerD),rect(0,0,-th*.2,outerW,outerD),Array(4).fill("#d49854"));
      poly(ctx,upper,null,"#ffc07b",1.5);
    }
    ctx.restore();
  };
})();
