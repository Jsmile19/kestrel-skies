import { clamp } from './config.js';
export class Input {
  constructor(canvas, gesture) {
    this.down = new Set(); this.edges = new Set();
    this.stick = { x: 0, y: 0, held: false }; this.wheel = 0;
    const blocked = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
    window.addEventListener('keydown', e => {
      if (blocked.includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.edges.add(e.code);
      this.down.add(e.code); gesture();
    });
    window.addEventListener('keyup', e => this.down.delete(e.code));
    window.addEventListener('blur', () => { this.down.clear(); this.stick.held = false; });
    canvas.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      gesture(); this.stick.held = true; this.origin = {x:e.clientX,y:e.clientY};
      this.edges.add('Click');
    });
    window.addEventListener('mouseup', () => { this.stick.held=false; this.stick.x=0; this.stick.y=0; });
    window.addEventListener('mousemove', e => {
      if (!this.stick.held) return;
      this.stick.x=clamp((e.clientX-this.origin.x)/130,-1,1);
      this.stick.y=clamp((this.origin.y-e.clientY)/130,-1,1);
    });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.wheel -= Math.sign(e.deltaY)*0.055; gesture(); }, {passive:false});
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  held(key) { return this.down.has(key); }
  pressed(key) { return this.edges.has(key); }
  controls() {
    return {
      roll: Number(this.held('ArrowRight'))-Number(this.held('ArrowLeft'))+this.stick.x,
      pitch: Number(this.held('ArrowUp'))-Number(this.held('ArrowDown'))+this.stick.y,
      rudder: Number(this.held('KeyD'))-Number(this.held('KeyA')),
      throttle: Number(this.held('KeyW'))-Number(this.held('KeyS')),
      wheel: this.wheel, brake: this.held('KeyB'), gear: this.pressed('KeyG'), drop: this.pressed('Space'),
    };
  }
  finish() { this.edges.clear(); this.wheel=0; }
}
