import assert from 'node:assert/strict';
import {createWorld,groundHeight} from '../game/src/world.js';
import {createPlane,stepPhysics} from '../game/src/physics.js';
import {createMission,stepMission,releaseCrate,gradeLanding,totalScore} from '../game/src/missions.js';
const neutral={roll:0,pitch:0,rudder:0,throttle:0,wheel:0,brake:false,gear:false,drop:false};
const audio={events:[],event(name){this.events.push(name);}};
const w=createWorld(1);const p=createPlane();const m=createMission();const dt=1/60;
assert.equal(JSON.stringify(w.terrain),JSON.stringify(createWorld(1).terrain));
assert.notEqual(JSON.stringify(w.houses),JSON.stringify(createWorld(2).houses));
for(let i=0;i<600&&!p.airborne;i++)stepPhysics(p,{...neutral,throttle:1,pitch:i>260?.35:0},dt,w);
assert(p.airborne,'Aircraft must rotate and lift from runway using ordinary controls');
assert(p.y>10.1,'Takeoff must gain height');
console.log('PASS seeded world, controllable runway takeoff');
const stalled={...createPlane(),y:250,z:0,speed:13,grounded:false,airborne:true,throttle:0,pitch:.2};
for(let i=0;i<120;i++)stepPhysics(stalled,neutral,dt,w);
assert(stalled.stall&&stalled.vs<0&&stalled.pitch<.2);
const turned={...stalled,speed:45,stall:false,y:300,throttle:.8,roll:.45,yaw:0};
stepPhysics(turned,{...neutral,rudder:1},dt,w);assert(turned.yaw>0);
const oldThrottle=turned.throttle;stepPhysics(turned,{...neutral,throttle:1,gear:true},dt,w);assert(turned.throttle>oldThrottle&&!turned.gear);
console.log('PASS stall nose drop, coordinated turn, rudder, power and gear');
let state;
for(let i=0;i<8;i++){
 const r=w.rings[i];Object.assign(p,{x:r.x,y:r.y,z:r.z+2,speed:42,damage:0,grounded:false,previous:{x:r.x,y:r.y,z:r.z-2}});
 state=stepMission(m,p,w,dt,neutral,[],audio);
}
assert.equal(m.index,1);assert.equal(state,'briefing');assert.equal(m.ring,8);assert(m.scores[0]>=2000);
console.log('PASS eight sequential gates, swept crossing, score, supply briefing');
const altitude={...p,y:130};releaseCrate(m,altitude,w,audio);assert.equal(m.crates.length,0);
for(const zone of w.zones){
 const startY=Math.max(zone.y+36,70);Object.assign(p,{x:zone.x-4,y:startY,z:zone.z,speed:0,grounded:false,yaw:0});
 releaseCrate(m,p,w,audio);
 assert(m.crates.some(c=>!c.landed));
 for(let i=0;i<1200&&m.crates.some(c=>!c.landed);i++)state=stepMission(m,p,w,dt,neutral,[],audio);
}
assert.equal(m.zones,3);assert.equal(m.index,2);assert.equal(state,'briefing');assert(m.scores[1]>2000);
console.log('PASS drop ceiling, parachute gravity/drift, accuracy scoring, landing briefing');
const flare=createPlane();Object.assign(flare,{z:-800,y:10.14,speed:29,vs:-1.1,pitch:.015,grounded:false,airborne:true,throttle:.18});
let touchdown;
for(let i=0;i<120;i++){
 const events=stepPhysics(flare,neutral,dt,w);state=stepMission(m,flare,w,dt,neutral,events,audio);touchdown=events.find(e=>e.type==='touchdown');if(touchdown)break;
}
assert(touchdown,'Landing should contact surface');assert.equal(m.grade,'Perfect');assert(m.landingPending);
for(let i=0;i<1200&&state!=='debrief';i++){const events=stepPhysics(flare,{...neutral,brake:true},dt,w);state=stepMission(m,flare,w,dt,neutral,events,audio);}
assert.equal(state,'debrief');assert.equal(m.scores[2],1500);assert(totalScore(m,flare)>6500);
assert.equal(gradeLanding({...touchdown.data,sink:3}).name,'Good');
assert.equal(gradeLanding({...touchdown.data,sink:5}).name,'Rough');
assert.equal(gradeLanding({...touchdown.data,gear:false}).name,'Crash');
console.log('PASS actual touchdown, Perfect / Good / Rough / Crash grading, brake, debrief');
const water={...createPlane(),x:-3000,z:0,y:2.12,speed:40,vs:-2,grounded:false,airborne:true};
const crashMission=createMission();
for(let i=0;i<240;i++){const events=stepPhysics(water,neutral,dt,w);state=stepMission(crashMission,water,w,dt,neutral,events,audio);if(state==='debrief')break;}
assert(water.crashed);assert.equal(water.damage,100);assert.equal(state,'debrief');assert.equal(crashMission.grade,'Crash');
console.log('PASS water impact, damage 100, crash tumble delay, crash debrief');
console.log('ALL FLIGHT & SORTIE TESTS PASSED');

// Exercise the real game state machine and real input edge handling without a DOM library.
const listeners={};
globalThis.window={innerWidth:1280,innerHeight:800,addEventListener(type,fn){(listeners[type]??=[]).push(fn);}};
const {Game}=await import('../game/src/game.js');
const canvas={getContext(){return {};},addEventListener(type,fn){(listeners['canvas:'+type]??=[]).push(fn);}};
const game=new Game(canvas,{seed:1});
const press=code=>{game.input.edges.add(code);game.update(dt);game.input.finish();};
assert.equal(game.state,'title');press('Enter');assert.equal(game.state,'briefing');press('Space');assert.equal(game.state,'flying');
const beforePause=game.mission.time;press('KeyP');assert.equal(game.state,'paused');game.update(1);assert.equal(game.mission.time,beforePause);
press('Enter');assert.equal(game.state,'flying');press('KeyR');assert.equal(game.state,'briefing');assert.equal(game.plane.speed,0);
press('Enter');game.plane.fuel=0;game.plane.throttle=.9;game.update(dt);assert.equal(game.plane.throttle,0);
game.input.down.add('ArrowUp');game.input.down.add('KeyW');assert.equal(game.input.controls().pitch,1);assert.equal(game.input.controls().throttle,1);game.input.down.clear();
listeners['canvas:mousedown'][0]({button:0,clientX:200,clientY:200});
listeners.mousemove[0]({clientX:265,clientY:135});assert.equal(game.input.stick.x,.5);assert.equal(game.input.stick.y,.5);
listeners.mouseup[0]();assert.equal(game.input.stick.held,false);
for(const shot of ['cover','rings','drop','landing']){
 const scene=new Game(canvas,{seed:1,shot});assert(scene.frozen&&scene.state==='flying');assert(scene.plane.y>0);assert.equal(scene.error,null);
}
console.log('PASS title, briefing, start, pause, resume, restart, fuel exhaustion, keyboard, mouse, frozen scenes');
