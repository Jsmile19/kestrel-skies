import { COLORS, WORLD, TAU, clamp } from './config.js';
export class Renderer {
  constructor(canvas) { this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.polygons=[]; }
  resize() {
    const w=window.innerWidth,h=window.innerHeight;
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
    this.w=w;this.h=h;this.focal=Math.min(w*.86,h*1.34);
  }
  camera(plane,mode='normal') {
    const distance=mode==='title'?46:40, up=mode==='title'?12:10;
    this.cam={x:plane.x-Math.sin(plane.yaw)*distance,y:plane.y+up,z:plane.z-Math.cos(plane.yaw)*distance,yaw:plane.yaw,pitch:-.1+plane.pitch*.24};
    this.cy=this.h*.435;
    this.sy=Math.sin(this.cam.yaw);this.co=Math.cos(this.cam.yaw);
    this.sp=Math.sin(this.cam.pitch);this.cp=Math.cos(this.cam.pitch);
  }
  view(p) {
    const x=p[0]-this.cam.x,y=p[1]-this.cam.y,z=p[2]-this.cam.z;
    const side=x*this.co-z*this.sy,forward=x*this.sy+z*this.co;
    return [side,y*this.cp-forward*this.sp,y*this.sp+forward*this.cp];
  }
  screen(v) { return {x:this.w*.5+v[0]*this.focal/v[2],y:this.cy-v[1]*this.focal/v[2],depth:v[2]}; }
  project(p) { const v=this.view(p);return v[2]>1?this.screen(v):null; }
  poly(points,color,stroke=null,alpha=1) {
    let vertices=points.map(p=>this.view(p));
    if(vertices.every(p=>p[2]>WORLD.far))return;
    const clipped=[];
    for(let i=0;i<vertices.length;i++){
      const a=vertices[i],b=vertices[(i+1)%vertices.length],ain=a[2]>1.5,bin=b[2]>1.5;
      if(ain)clipped.push(a);
      if(ain!==bin){const t=(1.5-a[2])/(b[2]-a[2]);clipped.push(a.map((v,j)=>v+(b[j]-v)*t));}
    }
    if(clipped.length<3)return;
    const ps=clipped.map(v=>this.screen(v));
    if(ps.every(v=>v.x<0)||ps.every(v=>v.x>this.w)||ps.every(v=>v.y<0)||ps.every(v=>v.y>this.h))return;
    this.polygons.push({ps,color,stroke,alpha,depth:clipped.reduce((a,b)=>a+b[2],0)/clipped.length});
  }
  box(x,y,z,w,h,d,color,roof=null) {
    const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2];
    const top=p=>[p[0],p[1]+h,p[2]], A=top(a),B=top(b),C=top(c),E=top(e);
    this.poly([a,b,B,A],color);this.poly([b,c,C,B],shade(color,.78));
    this.poly([c,e,E,C],shade(color,.87));this.poly([e,a,A,E],shade(color,.7));this.poly([A,B,C,E],shade(color,1.04));
    if(roof){
      const f=[x,y+h+Math.min(w,d)*.38,z-d/2],g=[x,y+h+Math.min(w,d)*.38,z+d/2];
      this.poly([A,E,g,f],roof);this.poly([B,C,g,f],shade(roof,.72));this.poly([A,B,f],shade(roof,.84));this.poly([E,C,g],roof);
    }
  }
  quad(points,color,alpha=1) { this.poly(points,color,null,alpha); }
  flush() {
    const c=this.ctx;
    this.polygons.sort((a,b)=>b.depth-a.depth);
    for(const p of this.polygons){
      c.globalAlpha=p.alpha;c.beginPath();p.ps.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.closePath();
      c.fillStyle=p.color;c.fill();if(p.stroke){c.strokeStyle=p.stroke;c.lineWidth=1;c.stroke();}
    }
    c.globalAlpha=1;this.polygons.length=0;
  }
  line3(a,b,color,width=1) {
    const p=this.project(a),q=this.project(b);if(!p||!q)return;
    const c=this.ctx;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();
  }
  billboard(point,size,color,opacity=.8) {
    const p=this.project(point);if(!p)return;
    const s=size*this.focal/p.depth;if(s<1)return;
    const c=this.ctx;c.globalAlpha=opacity;c.fillStyle=color;c.beginPath();c.ellipse(p.x,p.y,s,s*.32,0,0,TAU);c.fill();c.globalAlpha=1;
  }
  sky(time,world) {
    const c=this.ctx,w=this.w,h=this.h;
    const grad=c.createLinearGradient(0,0,0,h*.7);grad.addColorStop(0,COLORS.skyTop);grad.addColorStop(1,COLORS.skyLow);c.fillStyle=grad;c.fillRect(0,0,w,h);
    const sun=this.project([-2300,750,4300]);
    if(sun){const g=c.createRadialGradient(sun.x,sun.y,8,sun.x,sun.y,125);g.addColorStop(0,'#ffe4a369');g.addColorStop(1,'#ffe4a300');c.fillStyle=g;c.fillRect(sun.x-125,sun.y-125,250,250);c.fillStyle='#ffedb5';c.beginPath();c.arc(sun.x,sun.y,28,0,TAU);c.fill();}
    for(const cloud of world.clouds){
      const p=this.project([cloud.x,cloud.y,cloud.z]);if(!p||p.depth<200)continue;
      for(let i=0;i<5;i++)this.billboard([cloud.x+(i-2)*cloud.size*.45,cloud.y+Math.sin(i*2+cloud.phase)*cloud.size*.12,cloud.z],cloud.size*(.42+Math.sin(i+1)*.12),'#f3f4e0',.56);
    }
    this.poly([[-18000,-2,-18000],[18000,-2,-18000],[18000,-2,18000],[-18000,-2,18000]],COLORS.sea);
  }
  world(world,mission,time) {
    for(const t of world.terrain)this.poly(t.points,t.color);
    for(const v of world.waves){
      this.poly([[v.x,-1,v.z],[v.x+v.w,-1,v.z+2],[v.x+v.w+10,-1,v.z+6],[v.x+6,-1,v.z+4]],'#6bb7b7',null,.38);
    }
    this.flush();
    // Ground decals are composited after the terrain to avoid coplanar sorting artefacts.
    // The runway is a geometric feature, not painted into the terrain mesh.
    for(let z=-1000;z<500;z+=50){
      this.poly([[-44,8.35,z],[44,8.35,z],[44,8.35,z+50],[-44,8.35,z+50]],'#b5b89f');
      if(z>=-950&&z<450)this.poly([[-28,8.66,z],[28,8.66,z],[28,8.66,z+50],[-28,8.66,z+50]],'#455a60');
    }
    for(let z=-860;z<440;z+=95)this.box(0,8.75,z,2,.03,42,'#f4efcd');
    for(const z of [-900,400])for(const x of [-20,-12,-4,4,12,20])this.box(x,8.78,z,3,.03,35,'#f5f0d7');
    for(let z=-950;z<470;z+=60)for(const x of [-31,31])this.box(x,9,z,1.8,1,1.8,z<-850?'#9df4bb':'#ffdf94');
    this.flush();
    this.box(-105,8,-430,80,23,100,'#b8c4b9','#666f6b');
    this.box(-112,8,-300,20,46,20,'#d9ddca');this.box(-112,53,-300,30,9,28,'#437985','#394e59');
    for(const h of world.houses)this.box(h.x,h.y,h.z,h.w,h.h,h.d,h.wall,h.roof);
    // Quays, a sheltered marina and little wooden fishing boats.
    for(let z=160;z<450;z+=110){
      let shore=1200;while(world.height(shore,z)>0&&shore<1750)shore+=5;
      this.box(shore+90,1,z,200,5,16,'#bfb697');
      for(let i=0;i<3;i++){const x=shore+30+i*58;this.box(x,1,z+25,12,5,30,['#cc654e','#e9dec5','#426b86'][i]);this.box(x,5,z+26,8,6,10,'#e9e4cc');}
    }
    const l=world.lighthouse;
    this.box(l.x,l.y,l.z,23,7,23,'#dbd4b6');
    for(let i=0;i<6;i++)this.box(l.x,l.y+7+i*8,l.z,12-i*.7,8,12-i*.7,i%2?'#d46f5b':'#eee9d6');
    this.box(l.x,l.y+55,l.z,15,8,15,'#f8d77f','#bd5c49');
    for(const t of world.trees){
      this.box(t.x,t.y,t.z,2,t.h*.48,2,'#6c7354');
      const y=t.y+t.h*.32,s=t.h*.4,tip=[t.x,t.y+t.h,t.z];
      this.poly([[t.x-s,y,t.z-s],[t.x+s,y,t.z-s],tip],'#3f775d');this.poly([[t.x+s,y,t.z-s],[t.x+s,y,t.z+s],tip],'#56835d');this.poly([[t.x+s,y,t.z+s],[t.x-s,y,t.z+s],tip],'#346d58');this.poly([[t.x-s,y,t.z+s],[t.x-s,y,t.z-s],tip],'#477d60');
    }
    // A faceted dark caldera makes the distant grey island distinct.
    for(let i=0;i<16;i++){
      const a=i/16*TAU,b=(i+1)/16*TAU;
      this.poly([[-1650+Math.cos(a)*130,309,2350+Math.sin(a)*130],[-1650+Math.cos(b)*130,309,2350+Math.sin(b)*130],[-1650+Math.cos(b)*64,280,2350+Math.sin(b)*64],[-1650+Math.cos(a)*64,280,2350+Math.sin(a)*64]],'#4f6267');
    }
    if(mission.index===0||mission.showRings){
      world.rings.forEach((ring,i)=>this.ring(ring,i===mission.ring,i<mission.ring,time));
    }
    if(mission.index===1||mission.showZones)for(const zone of world.zones)this.zone(zone,time);
  }
  ring(r,next,passed,time) {
    const radius=47,thickness=next?3.1:2,co=Math.cos(r.yaw||0),si=Math.sin(r.yaw||0);
    const point=(a,rad)=>[r.x+Math.cos(a)*rad*co,r.y+Math.sin(a)*rad,r.z-Math.cos(a)*rad*si];
    for(let i=0;i<48;i++){
      const a=i/48*TAU,b=(i+1)/48*TAU;
      this.poly([point(a,radius),point(b,radius),point(b,radius-thickness),point(a,radius-thickness)],passed?'#dfc390':(i%6<3?'#ffdb80':'#d89a42'),null,passed?.3:1);
      if(next)this.poly([point(a,radius+4+Math.sin(time*3)*1.4),point(b,radius+4+Math.sin(time*3)*1.4),point(b,radius+2),point(a,radius+2)],'#ffe9a6',null,.18);
    }
  }
  zone(z,time) {
    const r=35+Math.sin(time*2)*2,color=z.done?'#96d6b1':'#ffcf7a';
    for(let i=0;i<24;i++){
      const a=i/24*TAU,b=(i+1)/24*TAU;
      this.poly([[z.x+Math.cos(a)*r,z.y+1,z.z+Math.sin(a)*r],[z.x+Math.cos(b)*r,z.y+1,z.z+Math.sin(b)*r],[z.x+Math.cos(b)*(r-3),z.y+1,z.z+Math.sin(b)*(r-3)],[z.x+Math.cos(a)*(r-3),z.y+1,z.z+Math.sin(a)*(r-3)]],color);
    }
    this.box(z.x,z.y+1,z.z,4,.2,42,color);this.box(z.x,z.y+1,z.z,42,.2,4,color);
    if(!z.done)this.poly([[z.x,z.y,z.z],[z.x,z.y+90,z.z],[z.x+5,z.y+90,z.z],[z.x+5,z.y,z.z]],'#ffda92',null,.15);
  }
}
export function shade(hex,factor) {
  const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.min(255,Math.round(v*factor)).toString(16).padStart(2,'0')).join('');
}
