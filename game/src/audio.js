import { clamp } from './config.js';
export class AudioEngine {
  constructor() { this.ctx=null; this.muted=false; this.lastWarning=0; }
  start() {
    if (this.ctx) { if(this.ctx.state==='suspended') this.ctx.resume(); return; }
    const AC=window.AudioContext||window.webkitAudioContext;
    if (!AC) return;
    const c=this.ctx=new AC();
    this.master=c.createGain(); this.master.gain.value=.32; this.master.connect(c.destination);
    this.engine=c.createOscillator(); this.engine.type='sawtooth';
    this.engineGain=c.createGain(); this.engineGain.gain.value=0;
    const filter=c.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=420;
    this.engine.connect(filter); filter.connect(this.engineGain); this.engineGain.connect(this.master); this.engine.start();
    const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate), data=buffer.getChannelData(0);
    let v=13; for(let i=0;i<data.length;i++){v=(Math.imul(v,1664525)+1013904223)|0;data[i]=(v/2147483648)*.6;}
    this.noise=c.createBufferSource(); this.noise.buffer=buffer; this.noise.loop=true;
    this.wind=c.createGain(); this.wind.gain.value=0;
    const windFilter=c.createBiquadFilter(); windFilter.type='lowpass';windFilter.frequency.value=900;
    this.noise.connect(windFilter); windFilter.connect(this.wind); this.wind.connect(this.master); this.noise.start();
  }
  mute() { this.muted=!this.muted; if(this.ctx)this.master.gain.setTargetAtTime(this.muted?0:.32,this.ctx.currentTime,.05); }
  tone(freq,duration=.18,type='sine',volume=.25,delay=0) {
    if(!this.ctx)return;
    const c=this.ctx, t=c.currentTime+delay, o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration+.02);
  }
  event(name) {
    if(name==='ring') [659,880,1318].forEach((n,i)=>this.tone(n,.32,'sine',.28,i*.065));
    if(name==='drop'){this.tone(110,.2,'triangle',.5);this.tone(480,.08,'square',.12,.06);}
    if(name==='success') [523,659,784,1047].forEach((n,i)=>this.tone(n,.45,'triangle',.3,i*.13));
    if(name==='crash'){this.tone(55,1.8,'sawtooth',.8);this.tone(37,1.1,'square',.35);}
    if(name==='touch')this.tone(80,.28,'triangle',.45);
  }
  update(plane,active) {
    if(!this.ctx)return;
    const c=this.ctx,t=c.currentTime, power=active&&!plane.crashed&&plane.fuel>0;
    this.engine.frequency.setTargetAtTime(36+plane.throttle*68+plane.speed*.32,t,.1);
    this.engineGain.gain.setTargetAtTime(power?.08+plane.throttle*.13:0,t,.15);
    this.wind.gain.setTargetAtTime(active?clamp(plane.speed/500,0,.14):0,t,.2);
    if(active&&plane.stall&&t-this.lastWarning>1.1){this.tone(780,.16,'square',.1);this.lastWarning=t;}
  }
}
