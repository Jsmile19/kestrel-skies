// Distances are metres, velocity is metres per second, angles are radians.
export const TAU = Math.PI * 2;
export const WORLD = { min: -4200, max: 4800, mesh: 150, sea: -1.5, far: 7400 };
export const FLIGHT = {
  stallSpeed: 19.55, takeoffSpeed: 22, maxSpeed: 75, engine: 6.1,
  rollRate: 1.35, pitchRate: 0.48, rudderRate: 0.3, fuelRate: 0.038,
  gearHeight: 2.1, cleanHeight: 0.85, maxBank: 1.12, maxPitch: 0.48,
};
export const MISSION = { ringRadius: 47, ringPoints: 250, timeTarget: 230, dropCeiling: 121.92, dropRadius: 85 };
export const COLORS = {
  skyTop: '#398eb7', skyLow: '#b9e3de', sea: '#238c9b', seaLight: '#379faa',
  sand: '#ddce99', grass: '#6e9c65', darkGrass: '#537c59', gold: '#ffd16c',
  white: '#f7f3da', ink: '#102b38', cyan: '#93e2db', red: '#f17861',
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const heading = a => (a * 180 / Math.PI + 360) % 360;
export const formatTime = t => `${Math.floor(t / 60).toString().padStart(2,'0')}:${Math.floor(t % 60).toString().padStart(2,'0')}`;
