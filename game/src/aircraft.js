import { TAU } from './config.js';
// Original K-7 Courier: a broad-winged utility single with a glazed canopy.
// Model axes: x starboard, y up, z nose. Every surface is projected in world space.
const vertices=[
  [-.8,-.5,-4.7],[.8,-.5,-4.7],[-1.2,-.65,2.7],[1.2,-.65,2.7],
  [-.82,.8,2.4],[.82,.8,2.4],[-.48,.58,-4.7],[.48,.58,-4.7],
  [0,.15,5.7],[-.7,.9,-1],[.7,.9,-1],[-.62,1.95,1.45],[.62,1.95,1.45],
  [-8.4,.1,.7],[-8.1,.06,-1.4],[8.4,.1,.7],[8.1,.06,-1.4],
  [-2.9,.55,-4.5],[-2.8,.5,-5.6],[2.9,.55,-4.5],[2.8,.5,-5.6],
  [0,.6,-5.4],[0,3.1,-5.3],[0,2.8,-3.8],[0,.7,-3.7],
];
const faces=[
  {v:[0,1,3,2],c:'#315669'},{v:[0,2,4,6],c:'#d7ded0'},{v:[1,3,5,7],c:'#edf0d7'},
  {v:[6,7,5,4],c:'#f4eed6'},{v:[0,1,7,6],c:'#bf6b4e'},
  {v:[2,3,8],c:'#355767'},{v:[3,5,8],c:'#e5d5ad'},{v:[4,5,8],c:'#f2cf82'},{v:[2,4,8],c:'#d68854'},
  {v:[9,10,12,11],c:'#81c8cf'},{v:[9,11,4,6],c:'#326b7f'},{v:[10,12,5,7],c:'#254e63'},
  {v:[13,14,0,2],c:'#eee6c9'},{v:[15,16,1,3],c:'#fff1cd'},
  {v:[17,18,0,6],c:'#d36c4a'},{v:[19,20,1,7],c:'#ec885c'},
  {v:[21,22,23,24],c:'#ed8a55'},
];
export function transform(plane,p) {
  const cb=Math.cos(plane.roll),sb=Math.sin(plane.roll),cp=Math.cos(plane.pitch),sp=Math.sin(plane.pitch),cy=Math.cos(plane.yaw),sy=Math.sin(plane.yaw);
  const x=p[0]*cb+p[1]*sb,y=-p[0]*sb+p[1]*cb;
  const yp=y*cp+p[2]*sp,zp=p[2]*cp-y*sp;
  return [plane.x+x*cy+zp*sy,plane.y+yp,plane.z+zp*cy-x*sy];
}
export function drawAircraft(r,p,time) {
  const points=vertices.map(v=>transform(p,v));
  for(const f of faces)r.poly(f.v.map(i=>points[i]),f.c);
  const local=(pts,color,alpha=1)=>r.poly(pts.map(v=>transform(p,v)),color,null,alpha);
  // Wingtip recognition stripes and inset ailerons.
  for(const sign of [-1,1]){
    local([[sign*6.7,.12,.65],[sign*7.5,.12,.69],[sign*7.35,.13,-1.42],[sign*6.6,.13,-1.4]],'#e08052');
    local([[sign*3.2,.13,-1.13],[sign*7.4,.13,-1.28],[sign*7.35,.13,-1.44],[sign*3.2,.13,-1.44]],'#496b73');
  }
  local([[-.035,.6,-5.42],[-.035,2.7,-5.25],[-.035,2.48,-4.9],[-.035,.7,-5.05]],'#fff2ce');
  // Fine canopy frame makes the cockpit legible from chase view.
  local([[-.73,.95,-.95],[.73,.95,-.95],[.65,1.1,-.7],[-.65,1.1,-.7]],'#e7e7cb');
  const gear=p.gearVisual??(p.gear?1:0);
  if(gear>.02){
    for(const sign of [-1,1]){
      local([[sign*.8,-.4,.5],[sign*2.15,-1.85*gear,.3],[sign*2.3,-1.85*gear,.6],[sign*.95,-.4,.8]],'#8d9a95');
      const center=[sign*2.2,-1.85*gear,.5],rad=.48;
      for(let i=0;i<8;i++){
        const a=i/8*TAU,b=(i+1)/8*TAU;
        local([[center[0]-.22,center[1]+Math.cos(a)*rad,center[2]+Math.sin(a)*rad],[center[0]+.22,center[1]+Math.cos(a)*rad,center[2]+Math.sin(a)*rad],[center[0]+.22,center[1]+Math.cos(b)*rad,center[2]+Math.sin(b)*rad],[center[0]-.22,center[1]+Math.cos(b)*rad,center[2]+Math.sin(b)*rad]],'#273f48');
      }
    }
    local([[-.15,-.5,-4.6],[.15,-.5,-4.6],[.15,-1.3*gear,-4.9],[-.15,-1.3*gear,-4.9]],'#314953');
  }
  // Translucent spinning disc and two sharp blades.
  const disc=[];for(let i=0;i<32;i++)disc.push([Math.cos(i/32*TAU)*2,Math.sin(i/32*TAU)*2+.1,5.52]);
  local(disc,'#e4f4df',.14);
  for(let j=0;j<2;j++){
    const a=time*49+j*Math.PI, x=Math.cos(a),y=Math.sin(a);
    local([[-y*.13,.1+x*.13,5.6],[x*2-y*.1,.1+y*2+x*.1,5.6],[x*2+y*.1,.1+y*2-x*.1,5.6],[y*.13,.1-x*.13,5.6]],'#314d5c',.65);
  }
  if(p.damage>25||p.crashed){
    for(let i=14;i>=0;i--){
      const distance=i*3,shift=Math.sin(i*2.8+time)*1.7;
      r.billboard([p.x-Math.sin(p.yaw)*distance+shift,p.y+i*.4,p.z-Math.cos(p.yaw)*distance],1.4+i*.14,p.crashed?'#35434a':'#87928e',.36*(1-i/20));
    }
  }
}
export function drawCrate(r,crate,time) {
  const {x,y,z}=crate;
  r.box(x,y,z,3.3,3,3.3,'#b27d4a');r.box(x,y+3,z,.45,.15,3.5,'#ecd19a');r.box(x,y+3,z,3.5,.16,.45,'#ecd19a');
  if(crate.landed)return;
  const top=y+14;
  for(let i=0;i<10;i++){
    const a=i/10*TAU,b=(i+1)/10*TAU;
    r.poly([[x,top+3,z],[x+Math.cos(a)*8,top,z+Math.sin(a)*8],[x+Math.cos(b)*8,top,z+Math.sin(b)*8]],i%2?'#f4e8c4':'#df9365');
    r.poly([[x+Math.cos(a)*8,top,z+Math.sin(a)*8],[x+Math.cos(a)*.5,y+2,z+Math.sin(a)*.5],[x+Math.cos(a)*.5+.07,y+2,z+Math.sin(a)*.5],[x+Math.cos(a)*8+.07,top,z+Math.sin(a)*8]],'#dedbbd');
  }
}
