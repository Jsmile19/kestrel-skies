// Composed, immutable postcards. Simulation and animation time do not advance here.
export const SHOT_NAMES=['cover','rings','drop','landing'];
export function applyShot(name,p,m,w){
  if(!SHOT_NAMES.includes(name))return false;
  Object.assign(p,{speed:33,throttle:.62,fuel:76,damage:0,grounded:false,airborne:true,vs:-.6,gear:true,gearVisual:1,pitch:.035,roll:-.13,yaw:.1});
  Object.assign(m,{time:174,stageTime:32,noticeTime:0,scores:[2450,2180,0],index:2,ring:1,showRings:false});
  if(name==='cover'){
    Object.assign(p,{x:-160,y:125,z:-1720,roll:-.19,yaw:.08,speed:32,vs:-1.1});
    m.showRings=true;
    w.rings=[{x:-370,y:110,z:-1000,yaw:.08},{x:125,y:100,z:-950,yaw:.08}];
  }
  if(name==='rings'){
    Object.assign(p,{x:-280,y:205,z:1060,roll:.055,yaw:-.55,pitch:.015,speed:51,gear:false,gearVisual:0,vs:1.1});
    Object.assign(m,{index:0,ring:3,time:83,scores:[750,0,0]});
    // The next gate is precisely on the optical axis, with the caldera beyond.
    w.rings[3]={x:p.x+Math.sin(p.yaw)*305,y:195,z:p.z+Math.cos(p.yaw)*305,yaw:p.yaw};
  }
  if(name==='drop'){
    Object.assign(p,{x:1040,y:112,z:-100,yaw:.48,roll:.16,pitch:.025,speed:35,gear:false,gearVisual:0,vs:0});
    Object.assign(m,{index:1,zones:1,time:213,scores:[2650,820,0]});w.zones[1].done=true;
    m.crates=[{x:1080,y:82,z:130,vx:2,vz:6,vy:-7,landed:false}];
  }
  if(name==='landing'){
    Object.assign(p,{x:1.5,y:21,z:-1062,yaw:0,roll:.018,pitch:.105,speed:29,throttle:.24,vs:-.8,fuel:61});
    Object.assign(m,{time:324,ring:8,notice:'RUNWAY 00 · GEAR DOWN · GENTLE FLARE',noticeTime:4});
  }
  p.previous={x:p.x,y:p.y,z:p.z};return true;
}
