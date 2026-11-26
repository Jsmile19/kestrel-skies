// One stream per world. Rendering never consumes the random stream.
export function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let n = Math.imul(value ^ value >>> 15, value | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
export const between = (rng, a, b) => a + (b - a) * rng();
export const choose = (rng, choices) => choices[Math.floor(rng() * choices.length)];
export function hash2(x, z, seed = 1) {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 17.3) * 43758.5453;
  return n - Math.floor(n);
}
