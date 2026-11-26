import { MISSION, clamp, wrap } from './config.js';
export const BRIEFINGS=[
  {title:'Thread the coastline.',tag:'01 / RING RUN',body:'Depart runway 00. Follow eight gold gates around the Azure Coast. Carry speed, bank smoothly, and keep the next gate in sight.',tip:'W to add power · Up to rotate above 43 kt · G retracts gear',detail:'8 GATES   /   250 POINTS EACH   /   SPEED BONUS'},
  {title:'A little help from above.',tag:'02 / SUPPLY DROP',body:'Three communities are waiting for supplies. Fly low over the marked zones. Release a crate below 400 ft; your parachute drifts forward as it descends.',tip:'Space releases · Aim ahead of the marker · Missed drops can be retried',detail:'3 DELIVERIES   /   ACCURACY SCORED   /   BELOW 400 FT'},
  {title:'Bring your Kestrel home.',tag:'03 / HOME LANDING',body:'Return to runway 00 from the south. Lower the gear, line up north, and ease the throttle back. A gentle flare makes the difference.',tip:'45–75 kt · Gear down · Heading 000° · Sink less than 2 m/s',detail:'RUNWAY 00   /   AZURE FIELD   /   ELEVATION 26 FT'},
];
export function createMission(){return {index:0,ring:0,zones:0,scores:[0,0,0],time:0,stageTime:0,ringTime:0,crates:[],notice:'CLEAR FOR TAKEOFF · RUNWAY 00',noticeTime:6,grade:null,finished:false,crashTime:0,landingPending:false};}
export function notify(m,text){m.notice=text;m.noticeTime=4;}
export function targetFor(m,w,p){
  if(m.index===0)return {...w.rings[Math.min(7,m.ring)],name:`GATE ${Math.min(8,m.ring+1)} / 8`};
  if(m.index===1){const zs=w.zones.filter(z=>!z.done);return zs.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]||null;}
  return {x:0,y:30,z:-920,name:'RUNWAY 00'};
}
export function gradeLanding(t){
  if(!t.gear||!t.runway||!t.aligned||t.sink>7||t.bank>.6)return {name:'Crash',points:0};
  if(t.speed>=45&&t.speed<=75&&t.sink<=2&&t.bank<.12&&t.angle<.065)return {name:'Perfect',points:1500};
  if(t.speed>=42&&t.speed<=80&&t.sink<=4&&t.bank<.3)return {name:'Good',points:1000};
  return {name:'Rough',points:350};
}
export function releaseCrate(m,p,w,audio){
  const target=targetFor(m,w,p);
  if(p.grounded){notify(m,'AIRBORNE RELEASE ONLY');return;}
  if(p.y*3.28084>400){notify(m,'TOO HIGH · DESCEND BELOW 400 FT');return;}
  if(m.crates.some(c=>!c.landed)){notify(m,'CRATE DESCENDING · STAND BY');return;}
  m.crates.push({x:p.x,y:p.y-3,z:p.z,vx:Math.sin(p.yaw)*p.speed*.38+1.2,vz:Math.cos(p.yaw)*p.speed*.38,vy:-2,landed:false,target:target?.name});
  audio.event('drop');notify(m,'SUPPLIES AWAY · PARACHUTE DEPLOYED');
}
export function stepMission(m,p,w,dt,controls,events,audio){
  m.time+=dt;m.stageTime+=dt;m.noticeTime=Math.max(0,m.noticeTime-dt);
  let result=null;
  if(m.index===0&&!p.crashed){
    const r=w.rings[m.ring];
    if(r){
      const dx=p.x-p.previous.x,dy=p.y-p.previous.y,dz=p.z-p.previous.z;
      const normalX=Math.sin(r.yaw||0),normalZ=Math.cos(r.yaw||0);
      const before=(p.previous.x-r.x)*normalX+(p.previous.z-r.z)*normalZ;
      const after=(p.x-r.x)*normalX+(p.z-r.z)*normalZ;
      const crossing=before*after<=0&&Math.abs(before-after)>.00001;
      const t=crossing?clamp(before/(before-after),0,1):0;
      const dist=Math.hypot(p.previous.x+dx*t-r.x,p.previous.y+dy*t-r.y,p.previous.z+dz*t-r.z);
      if(crossing&&dist<MISSION.ringRadius-3){m.ring++;m.scores[0]+=MISSION.ringPoints;audio.event('ring');notify(m,`GATE ${m.ring} CLEARED   +250`);}
    }
    if(m.ring===8){m.ringTime=m.stageTime;const bonus=Math.max(0,Math.round((MISSION.timeTarget-m.stageTime)*8))+(p.damage===0?300:0);m.scores[0]+=bonus;m.index=1;m.stageTime=0;result='briefing';audio.event('success');}
  }
  if(m.index===1&&controls.drop&&!p.crashed)releaseCrate(m,p,w,audio);
  for(const crate of m.crates){
    if(crate.landed)continue;
    crate.vy=Math.max(-9,crate.vy-3.5*dt);crate.x+=crate.vx*dt;crate.z+=crate.vz*dt;crate.y+=crate.vy*dt;crate.vx*=Math.exp(-dt*.12);crate.vz*=Math.exp(-dt*.12);
    const floor=Math.max(0,w.height(crate.x,crate.z));
    if(crate.y<=floor+1){
      crate.y=floor+1;crate.landed=true;
      const zone=w.zones.filter(z=>!z.done).sort((a,b)=>Math.hypot(a.x-crate.x,a.z-crate.z)-Math.hypot(b.x-crate.x,b.z-crate.z))[0];
      const error=zone?Math.hypot(zone.x-crate.x,zone.z-crate.z):Infinity;
      if(error<MISSION.dropRadius){const points=Math.round(1000*(1-error/(MISSION.dropRadius*1.3)));zone.done=true;m.zones++;m.scores[1]+=points;audio.event('ring');notify(m,`${zone.name} SUPPLIED · ${Math.round(error)} m ERROR   +${points}`);}
      else notify(m,'DROP MISSED · CIRCLE BACK AND RETRY');
    }
  }
  if(m.index===1&&m.zones===3){m.index=2;m.stageTime=0;result='briefing';audio.event('success');}
  for(const event of events){
    if(event.type==='takeoff')notify(m,'POSITIVE CLIMB · G TO RETRACT GEAR');
    if(event.type==='touchdown'){
      audio.event('touch');
      if(m.index===2&&!p.crashed){
        const grade=gradeLanding(event.data);m.grade=grade.name;m.scores[2]=grade.points;
        if(grade.name==='Crash'){p.damage=100;p.crashed=true;audio.event('crash');}
        else {m.landingPending=true;notify(m,`${grade.name.toUpperCase()} LANDING · HOLD B TO BRAKE`);audio.event('success');}
      }
    }
    if(event.type==='crash')audio.event('crash');
  }
  if(m.landingPending&&p.grounded&&!p.crashed){p.throttle=0;if(p.speed<2){m.finished=true;result='debrief';}}
  if(p.crashed){m.crashTime+=dt;if(m.crashTime>3){m.grade='Crash';m.finished=true;result='debrief';}else result='crashed';}
  return result;
}
export function totalScore(m,p){return m.scores.reduce((a,b)=>a+b,0)+(m.grade&&m.grade!=='Crash'?Math.round(p.fuel*5+Math.max(0,100-p.damage)*3):0);}
export function rankName(m,p){const s=totalScore(m,p);return m.grade==='Crash'?'A WING & A PRAYER':s>=6500?'COAST LEGEND':s>=4800?'AZURE ACE':s>=3000?'ISLAND COURIER':'FLEDGLING';}
