/* Vistas de taller. Malla paramétrica y profundidad ortográfica, sin red ni WebGL.
 * Las cotas del cliente definen el perfil. Los espesores, holguras y apoyos de esta
 * visualización son ilustrativos. No usar como archivo para fabricación. */
(() => {
  'use strict';
  const {cos,sin,PI,hypot,max,min,abs,floor,ceil} = Math;
  const TAU = 2*PI;
  const clamp = x => max(0,min(1,x));
  const cache = new WeakMap();

  // Derivadas limitadas para que el diámetro nunca exceda los puntos del perfil.
  function profile(values) {
    const n=values.length-1;
    const slopes=values.map((v,i)=>{
      if (!i) return values[1]-v;
      if (i===n) return v-values[i-1];
      const a=v-values[i-1], b=values[i+1]-v;
      return a*b<=0 ? 0 : 2*a*b/(a+b);
    });
    return t=>{
      const i=min(n-1,floor(t*n)), u=t*n-i;
      return values[i]+u*u*(3-2*u)*(values[i+1]-values[i])+
        u*(1-u)*((1-u)*slopes[i]-u*slopes[i+1]);
    };
  }
  function rgb(hex) {
    let v=hex.replace('#','');
    if (v.length===3) v=v.split('').map(x=>x+x).join('');
    const c=parseInt(v,16);
    return [c>>16,(c>>8)&255,c&255];
  }

  function mesh(id,s,draft) {
    const paint=rgb(s.color || '#e7a348');
    const vertices=[], faces=[];
    let moving=false, lift=0;
    // Panel muestreado en dos direcciones. Las normales suaves se calculan a
    // partir de las tangentes 3D. Cada pliegue duro empieza otro panel.
    function panel(nx,ny,wrap,point,tint=paint) {
      const start=vertices.length, stride=nx+1;
      for (let j=0;j<=ny;j++) for (let i=0;i<=nx;i++) {
        const [x,y,z,ao=1]=point(i/nx,j/ny);
        vertices.push({x,y,z,ao,tint,moving,nx:0,ny:0,nz:0});
      }
      for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
        const ix=start+j*stride+i, p=vertices[ix];
        const a=vertices[ix+(i===0?(wrap?nx-1:0):-1)];
        const b=vertices[ix+(i===nx?(wrap?1-nx:0):1)];
        const c=vertices[ix-(j?stride:0)];
        const d=vertices[ix+(j<ny?stride:0)];
        const ux=b.x-a.x, uy=b.y-a.y, uz=b.z-a.z;
        const vx=d.x-c.x, vy=d.y-c.y, vz=d.z-c.z;
        const xx=uy*vz-uz*vy, yy=uz*vx-ux*vz, zz=ux*vy-uy*vx;
        const len=hypot(xx,yy,zz)||1;
        p.nx=xx/len;p.ny=yy/len;p.nz=zz/len;
        if (j<ny&&i<nx) faces.push(ix,ix+1,ix+stride,ix+1,ix+stride+1,ix+stride);
      }
    }
    const polar=(r,h,a,oc=1)=>[r*sin(a),h,r*cos(a),oc];
    function lathe(nodes,tint,cut=0,steps=96) {
      for (let j=1;j<nodes.length;j++) {
        const [r0,y0,o0=1]=nodes[j-1],[r1,y1,o1=1]=nodes[j];
        panel(steps,1,!cut,(u,t)=>polar(t?r1:r0,t?y1:y0,cut+(TAU-cut*2)*u,t?o1:o0),tint);
      }
    }
    let elev=.24;
    if(id==='florero') {
      const h=+s.alto, neck=s.boca/2, wid=max(neck+1.4,min(8.2,3.3+h*.19));
      const points=s.forma==='Ánfora' ? [.56*wid,.69*wid,.89*wid,wid,.96*wid,.71*wid,neck+.02,neck+.36]
        : s.forma==='Cilindro' ? [neck+.32,neck+.36,neck+.36,neck+.32]
        : [.56*wid,.87*wid,wid,.94*wid,.77*wid,.54*wid,neck+.36];
      const radius=profile(points), twist=s.giro*PI/180;
      const feet=points[0], top=points[points.length-1];
      lathe([[feet-.25,0,.55],[feet,.20,.85]]);
      if (s.relieve==='Facetas') {
        const n=12;
        for(let k=0;k<n;k++) panel(4,54,false,(u,t)=>{
          const r=radius(t), a=k*TAU/n+twist*t, b=a+TAU/n;
          const f=clamp(min(t,1-t)*16);
          return [r*(f*((1-u)*sin(a)+u*sin(b))+(1-f)*sin(a+u*TAU/n)),
            .20+t*(h-.32),r*(f*((1-u)*cos(a)+u*cos(b))+(1-f)*cos(a+u*TAU/n)),.86+.14*t];
        });
      } else {
        const waves=s.relieve==='Ondas', ribs=waves?14:22;
        panel(ribs*(draft?6:9),draft?34:64,true,(u,t)=>{
          const theta=u*TAU, phase=theta+twist*t+(waves ? .30*sin(t*TAU*1.5):0);
          const depth=(.5-.5*cos(theta*ribs))*clamp(min(t,1-t)*24);
          const shell=radius(t), r=shell-min(.31,shell*.056)*depth;
          return polar(r,.20+t*(h-.32),phase,(.87+.13*t)*(1-.24*depth));
        });
      }
      lathe([[top,h-.12],[top-.09,h],[neck+.08,h],[neck,h-.1,.89],
        [neck-.28,h*.96,.66],[min(neck-.48,wid*.4),h*.88,.36],[min(neck-.51,wid*.34),h*.68,.16],[.001,h*.67,.12]]);
    } else if(id==='maceta') {
      elev=.31;
      const h=+s.alto, b=s.base/2, r=s.borde/2;
      const cut=s.corte ? .91 : 0;
      const hole=s.drenaje ? .52 : .001;
      const y0=.78;
      // Corte con el tiesto del cliente alojado en la funda. Si hay drenaje
      // el conducto atraviesa el fondo y la funda descansa sobre una base.
      lathe([[b+.35,0,.64],[b+.6,.22,.9]],paint,cut);
      panel(draft?128:192,6,!cut,(u,t)=>{
        const a=cut+u*(TAU-2*cut);
        const groove=(.5-.5*cos(32*a))*clamp(min(t,1-t)*6);
        return polar(b+.6+(r-b)*t-.20*groove,.22+t*h,a,.93-.20*groove);
      });
      lathe([[r+.6,h+.22],[r+.69,h+.30],[r+.69,h+.54],[r+.55,h+.66],
        [r+.26,h+.66],[r+.17,h+.58,.82],[b+.15,y0,.44],[hole,y0,.35],
        [hole,0,.34],[b+.35,0,.62]],paint,cut);
      if(cut) for(const a of [cut,-cut]){
        panel(1,1,false,(u,t)=>polar(b+(r-b)*t+.15+.46*u,.22+t*(h+.4),a,1.15));
        panel(1,1,false,(u,t)=>polar(hole+(b+.36-hole)*u,y0*t,a,1.18));
      }
      if (s.drenaje) {
        for (let j=0;j<5;j++) {
          const a=TAU*(j+.5)/5;
          panel(18,1,true,(u,t)=>[b*.79*sin(a)+.39*sin(u*TAU),-.48+.48*t,b*.79*cos(a)+.39*cos(u*TAU),.58]);
        }
        lathe([[b+.9,-.84,.55],[b+1,-.70],[b+1,-.26],[b+.92,-.18],[b+.78,-.18],[b+.73,-.56,.8],[.01,-.56,.48]]);
      }
      const clay=rgb('#bb6544'), soil=rgb('#412939');
      lathe([[.01,y0,.46],[b,y0,.68],[r-.30,h+y0-.46,.88],
        [r,h+y0-.46],[r,h+y0-.12],[r-.12,h+y0],[r-.32,h+y0],[r-.32,h+y0-.30,.65]],clay);
      lathe([[r-.32,h+y0-.31,.74],[.001,h+y0-.23,.76]],soil);
      // Hojas carnosas con nervio central y cúspide elevada.
      for(let i=0;i<20;i++) {
        const a=i*2.4, size=(1-i*.032)*(1+.16*sin(i*6));
        const tint=rgb(['#48967e','#69ac84','#9dc383','#509e85'][i%4]);
        panel(8,9,false,(u,v)=>{
          const t=.001+v*.998, k=u*2-1;
          const x=r*size*(.018+1.06*t), w=.30*r*size*k*sin(PI*t)**.66;
          const y=h+y0-.39+r*(t*(.62+.036*i+.16*sin(i*2.2))+.15*k*k*sin(PI*t)+.13*sin(PI*t));
          return [x*sin(a)-w*cos(a),y,x*cos(a)+w*sin(a),.52+.54*t];
        },tint);
      }
    } else {
      elev=.57;
      const r=s.diametro/2, h=+s.espesor;
      lift=r*.74+6;
      const ring=r-2, lid=ring-.44;
      lathe([[r-1,0,.48],[r,.8,.7],[r,h-.9,.87],[r+3.5,h],
         [r+4,h+.6],[r+4,h+2.1],[r+3.1,h+3],[ring+.45,h+3],
         [ring,h+2.54,.85],[ring,h-1.6,.55],[ring-1,h-1.6,.55],
         [ring-1,h-2.4,.5],[ring,.6,.3],[r-1,0,.3]]);
      moving=true;
      const depth=lid*.36, half=lid*.24;
      function edge(a) {
        const x=lid*sin(a), z=lid*cos(a);
        if(z<=0||abs(x)>half) return lid;
        const k=abs(x)/half;
        return lid-depth*(1-k**6)**.45;
      }
      const levels=[[.000001,-1.54],[1,-1.54],[1,2.16],[.975,2.72],[.72,2.72],[.000001,2.72]];
      for(let j=1;j<levels.length;j++) {
        panel(draft?84:144,1,true,(u,t)=>{
          const a=u*TAU, [scale,y]=levels[j-1+t];
          const light=j<3 ? .71 : .95 - .15*scale*cos(a-.83);
          return polar(max(.00001,scale*edge(a)),h+y,a,light);
        });
      }
    }
    const cp=cos(elev), sp=sin(elev);
    let upper=-Infinity,lower=Infinity,radius=0;
    for(const v of vertices){
      const r=hypot(v.x,v.z);
      upper=max(upper,(v.y+(v.moving?lift:0))*cp+r*sp);
      lower=min(lower,v.y*cp-r*sp);
      radius=max(r,radius);
    }
    return {vertices,faces,cp,sp,radius,upper,lower,lift};
  }

  // Z-buffer local para poder girar el corte, las hojas y la tapa sin depender
  // del orden de dibujo. La luz cambia con la normal de cada vértice.
  function raster(view,angle,opened) {
    const {vertices:verts,faces,cp,sp,radius,upper,lower,lift}=view.model;
    const {image,zbuffer}=view, {width:w,height:h,data}=image;
    const scale=min(w*.78/(2*radius),h*.86/(upper-lower));
    const si=sin(angle), co=cos(angle);
    const yOffset=lift*(clamp(opened)-1)*cp;
    const center=h*.50+(upper+lower+yOffset)*scale/2;
    for(const v of verts) {
      const dz=v.z*co-v.x*si, dy=v.y+(v.moving?lift*opened:0);
      v.sx=w*.5+(v.x*co+v.z*si)*scale;
      v.sy=center+(dz*sp-dy*cp)*scale;
      v.sz=dz*cp+dy*sp;
      const nx=v.nx*co+v.nz*si, nz=v.nz*co-v.nx*si, ny=v.ny;
      const key=max(0,-.56*nx+.67*ny+.49*nz);
      const fill=max(0,.78*nx+.29*ny+.56*nz);
      const rim=max(0,.86*nx+.32*ny-.40*nz);
      const spec=max(0,-.31*nx+.48*ny+.82*nz);
      const reflected=max(0,-.90*nx+.24*ny-.33*nz);
      const warm=(.26+.84*key+.18*fill)*v.ao;
      const pearl=spec**22*39*v.ao;
      const gold=(reflected**4*95+max(0,-ny)*18)*v.ao;
      const violet=(rim**4*110+fill*16)*v.ao;
      v.r=min(255,v.tint[0]*warm+pearl+gold+violet*.51+4);
      v.g=min(255,v.tint[1]*warm+pearl*.92+gold*.71+violet*.57+4);
      v.b=min(255,v.tint[2]*warm+pearl*.82+gold*.37+violet+14);
    }
    zbuffer.fill(-Infinity); data.fill(0);
    for(let f=0;f<faces.length;f+=3) {
      let a=verts[faces[f]], b=verts[faces[f+1]], c=verts[faces[f+2]];
      if(a.sy>b.sy){const temp=a;a=b;b=temp}
      if(a.sy>c.sy){const temp=a;a=c;c=temp}
      if(b.sy>c.sy){const temp=c;c=b;b=temp}
      const ax=a.sx, ay=a.sy, bx=b.sx, by=b.sy, cx=c.sx, cy=c.sy;
      const x0=max(0,ceil(min(ax,bx,cx))),x1=min(w-1,floor(max(ax,bx,cx)));
      const y0=max(0,ceil(min(ay,by,cy))),y1=min(h-1,floor(max(ay,by,cy)));
      if(x1<x0||y1<y0) continue;
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(abs(det)<1e-7) continue;
      const dx1=(cy-ay)/det,dy1=(ax-cx)/det,dx2=(ay-by)/det,dy2=(bx-ax)/det;
      // Recorrer solo el tramo ocupado en cada línea, clave en los anillos.
      const ab=(bx-ax)/(by-ay||1), ac=(cx-ax)/(cy-ay||1), bc=(cx-bx)/(cy-by||1);
      for(let y=y0;y<=y1;y++) {
        const xA=ax+(y-ay)*ac, xB=y<by||by===cy ? ax+(y-ay)*ab : bx+(y-by)*bc;
        const left=max(x0,ceil(min(xA,xB)-.00001)),right=min(x1,floor(max(xA,xB)+.00001));
        let i=y*w+left, u=(left-ax)*dx1+(y-ay)*dy1,v=(left-ax)*dx2+(y-ay)*dy2;
        for(let x=left;x<=right;x++,i++,u+=dx1,v+=dx2) {
          const t=1-u-v;
          if(t<-.00001||u<-.00001||v<-.00001) continue;
          const z=a.sz*t+b.sz*u+c.sz*v;
          if(z<zbuffer[i]) continue;
          zbuffer[i]=z;
          const k=i*4;
          data[k]=a.r*t+b.r*u+c.r*v;
          data[k+1]=a.g*t+b.g*u+c.g*v;
          data[k+2]=a.b*t+b.b*u+c.b*v;
          data[k+3]=255;
        }
      }
    }
  }

  window.torno = (canvas,id,s,angle=0)=>{
    const ctx=canvas.getContext('2d');
    let view=cache.get(canvas);
    const w=canvas.width,h=canvas.height;
    if (!w||!h||!ctx) return;
    if(!view||view.image.width!==w||view.image.height!==h){
      view={image:ctx.createImageData(w,h),zbuffer:new Float32Array(w*h)};
      cache.set(canvas,view);
    }
    const key=[id,s.color,s.forma,s.relieve,s.alto,s.boca,s.giro,s.borde,s.base,s.corte,s.drenaje,s.diametro,s.espesor].join('|');
    if(view.key!==key){
      view.model=mesh(id,s,w<630);
      view.key=key;
    }
    const opening=clamp(Number(s.separacion??(s.abierto?1:0)));
    raster(view,angle,opening);
    ctx.putImageData(view.image,0,0);
  };
})();
