import { Renderer } from './render3d.js';
import { createWorld } from './world.js';
import { createPlane, stepPhysics } from './physics.js';
import { createMission, stepMission } from './missions.js';
import { drawAircraft, drawCrate } from './aircraft.js';
import { drawHud, drawOverlay } from './hud.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';
export class Game {
  constructor(canvas,{seed=1,shot=null}={}){
    this.renderer=new Renderer(canvas);this.seed=seed;this.audio=new AudioEngine();
    this.input=new Input(canvas,()=>this.audio.start());this.world=createWorld(seed);
    this.plane=createPlane();this.mission=createMission();this.state='title';this.time=0;this.shot=shot;
    this.frozen=applyShot(shot,this.plane,this.mission,this.world);
    if(this.frozen){this.state='flying';this.time=42;}
    else this.titlePose();
    this.accumulator=0;this.last=0;this.frames=0;this.error=null;
    this.frame=this.frame.bind(this);
  }
  titlePose(){Object.assign(this.plane,{x:-220,y:155,z:-1440,yaw:.18,pitch:.04,roll:-.12,speed:35,gear:true,gearVisual:1,grounded:false});}
  reset(){this.world=createWorld(this.seed);this.plane=createPlane();this.mission=createMission();this.time=0;this.state='briefing';}
  update(dt){
    const input=this.input;
    if(input.pressed('KeyM'))this.audio.mute();
    if(input.pressed('KeyR')){this.reset();return;}
    const confirm=input.pressed('Enter')||input.pressed('Space')||input.pressed('Click');
    if(this.state==='title'&&confirm){this.reset();return;}
    if(this.state==='briefing'&&confirm){this.state='flying';return;}
    if(this.state==='debrief'&&confirm){this.reset();return;}
    if(this.state==='paused'&&(input.pressed('KeyP')||confirm)){this.state='flying';return;}
    if(this.state==='flying'&&input.pressed('KeyP')){this.state='paused';return;}
    if(this.state==='flying'||this.state==='crashed'){
      const controls=input.controls();
      const events=stepPhysics(this.plane,controls,dt,this.world);
      const next=stepMission(this.mission,this.plane,this.world,dt,controls,events,this.audio);
      if(next)this.state=next;
      this.time+=dt;
    }
  }
  render(){
    const r=this.renderer;r.resize();r.camera(this.plane,this.state==='title'?'title':'normal');
    r.sky(this.time,this.world);r.world(this.world,this.mission,this.time);
    for(const crate of this.mission.crates)drawCrate(r,crate,this.time);
    drawAircraft(r,this.plane,this.time);r.flush();
    // Smoke is screen-space billboarding, composed after opaque terrain and aircraft.
    if(this.plane.damage>25){for(let i=1;i<12;i++)r.billboard([this.plane.x-Math.sin(this.plane.yaw)*i*3,this.plane.y+i*.8,this.plane.z-Math.cos(this.plane.yaw)*i*3],1+i*.18,'#3a4c52',.21);}
    if(this.state!=='title')drawHud(r,this.plane,this.mission,this.world,this.state,this.audio,this.input);
    if(['title','briefing','paused','debrief'].includes(this.state))drawOverlay(r,this.state,this.mission,this.plane);
  }
  frame(timestamp){
    const dt=this.last?Math.min(.1,(timestamp-this.last)/1000):0;this.last=timestamp;
    if(!this.frozen){
      this.accumulator+=dt;
      let first=true;
      while(this.accumulator>=1/60){this.update(1/60);this.accumulator-=1/60;if(first){this.input.finish();first=false;}}
      this.audio.update(this.plane,this.state==='flying'||this.state==='crashed');
    }
    this.render();this.frames++;requestAnimationFrame(this.frame);
  }
  start(){this.render();requestAnimationFrame(this.frame);}
}
