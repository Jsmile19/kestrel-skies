import { FLIGHT as F, clamp, wrap, lerp } from './config.js';
export function createPlane() {
  return {x:0,y:10.1,z:-790,yaw:0,pitch:0,roll:0,speed:0,vs:0,throttle:.7,
    fuel:100,damage:0,gear:true,gearVisual:1,grounded:true,airborne:false,stall:false,crashed:false,
    previous:{x:0,y:10.1,z:-790},lastTouchdown:null,contactCooldown:0,distance:0};
}
export function stepPhysics(p,c,dt,world) {
  const events=[];p.previous={x:p.x,y:p.y,z:p.z};p.contactCooldown=Math.max(0,p.contactCooldown-dt);
  if(p.crashed){p.roll+=dt*2;p.pitch-=dt*.7;p.y=Math.max(world.height(p.x,p.z)+1,p.y+p.vs*dt);p.vs-=9*dt;p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;p.speed*=Math.exp(-dt*.8);return events;}
  p.throttle=clamp(p.throttle+c.throttle*dt*.28+(c.wheel||0),0,1);
  if(c.gear&&!p.grounded)p.gear=!p.gear;
  p.gearVisual=lerp(p.gearVisual,p.gear?1:0,Math.min(1,dt*4));
  if(p.fuel<=0)p.throttle=0;
  p.fuel=Math.max(0,p.fuel-dt*(.006+p.throttle*F.fuelRate));
  const rollInput=clamp(c.roll,-1,1),pitchInput=clamp(c.pitch,-1,1);
  p.roll=clamp(p.roll+rollInput*F.rollRate*dt,-F.maxBank,F.maxBank);
  if(!rollInput)p.roll*=Math.exp(-dt*.38);
  p.pitch=clamp(p.pitch+pitchInput*F.pitchRate*dt,-F.maxPitch,F.maxPitch);
  if(!pitchInput)p.pitch*=Math.exp(-dt*.16);
  if(p.grounded)p.pitch=clamp(p.pitch,0,.16);
  const drag=.00165*p.speed*p.speed+(p.gear?.43:0)+(p.grounded?.8:0)+Math.abs(p.roll)*.12;
  const thrust=p.throttle*F.engine*(1-p.damage*.003);
  p.speed=clamp(p.speed+(thrust-drag-Math.sin(p.pitch)*3.5)*dt,0,F.maxSpeed);
  if(p.grounded&&c.brake)p.speed=Math.max(0,p.speed-10*dt);
  p.stall=!p.grounded&&p.speed<F.stallSpeed;
  const turn=p.grounded?c.rudder*.38:Math.tan(p.roll)*9.81/Math.max(18,p.speed)+c.rudder*F.rudderRate;
  p.yaw=wrap(p.yaw+turn*dt);
  if(p.grounded){p.roll*=Math.exp(-dt*6);p.yaw=wrap(p.yaw+rollInput*.18*dt);}
  let lift=Math.sin(p.pitch)*p.speed+clamp((p.speed-25)*.075,-4,.65)-Math.abs(p.roll)*.6;
  if(p.stall){lift-=clamp((F.stallSpeed-p.speed)*.7,0,9);p.pitch=Math.max(-.4,p.pitch-dt*.12);}
  if(p.grounded&&p.speed<F.takeoffSpeed)lift=Math.min(0,lift);
  const wasGround=p.grounded;
  if(p.grounded&&p.speed>=F.takeoffSpeed&&p.pitch>.045){p.grounded=false;p.airborne=true;events.push({type:'takeoff'});}
  p.vs=lerp(p.vs,lift,1-Math.exp(-dt*2));
  p.x+=Math.sin(p.yaw)*p.speed*dt;p.z+=Math.cos(p.yaw)*p.speed*dt;
  if(!p.grounded)p.y+=p.vs*dt;
  const ground=world.height(p.x,p.z),water=world.isWater(p.x,p.z),clearance=p.gear?F.gearHeight:F.cleanHeight;
  const floor=Math.max(0,ground)+clearance;
  if(p.y<=floor+.000001){
    if(!p.grounded&&p.contactCooldown===0){
      const sink=-p.vs,runway=world.onRunway(p.x,p.z),angle=Math.abs(wrap(p.yaw));
      const touchdown={speed:p.speed*1.94384,sink,aligned:angle<.18,angle,bank:Math.abs(p.roll),gear:p.gear,runway,water};
      p.lastTouchdown=touchdown;events.push({type:'touchdown',data:touchdown});
      const catastrophic=(water&&p.speed>10)||(!runway&&p.speed>19)||sink>9||Math.abs(p.roll)>.8||(!p.gear&&p.speed>20);
      p.damage=clamp(p.damage+(catastrophic?100:(!p.gear?42:Math.max(0,sink-2)*9)+(runway?0:24)),0,100);
      p.contactCooldown=2;
      if(p.damage>=100){p.crashed=true;events.push({type:'crash'});}
    }
    p.y=floor;p.grounded=true;p.vs=0;
    if(!wasGround)p.pitch=Math.max(0,p.pitch*.4);
    else if(pitchInput<=0)p.pitch=Math.max(0,p.pitch-dt*.25);
    if(water&&!p.crashed){p.damage=Math.min(100,p.damage+dt*24);p.speed*=Math.exp(-dt*1.2);}
  }else if(wasGround&&ground+clearance<p.y-.5){p.grounded=false;p.airborne=true;}
  if(p.grounded&&!p.crashed&&(!world.onRunway(p.x,p.z))&&p.speed>19){p.damage=100;p.crashed=true;events.push({type:'crash'});}
  if(p.damage>=100&&!p.crashed){p.crashed=true;events.push({type:'crash'});}
  p.distance+=p.speed*dt;
  return events;
}
