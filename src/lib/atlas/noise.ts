/*
 * Smooth noise in three dimensions, for bending the globe's rivers and roads as the game bends its own. Our own gradient
 * noise in the classic Perlin way, summed over octaves as the noise library the game uses sums them (each octave twice
 * the frequency and half the strength of the one before). It is not the game's exact noise: the same kind of wander,
 * never the same wiggles. Plain arithmetic, tested without a screen.
 */

/** A small fast generator of numbers from 0 to 1, the same for the same seed. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = state;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const GRADIENTS = [
  [1, 1, 0],
  [-1, 1, 0],
  [1, -1, 0],
  [-1, -1, 0],
  [1, 0, 1],
  [-1, 0, 1],
  [1, 0, -1],
  [-1, 0, -1],
  [0, 1, 1],
  [0, -1, 1],
  [0, 1, -1],
  [0, -1, -1],
];

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** One octave of gradient noise, about -1 to 1, zero at every whole-number point. */
export function makeNoise(
  seed: number,
): (x: number, y: number, z: number) => number {
  const random = seeded(seed);
  const order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = order[i & 255];
  const dot = (hash: number, x: number, y: number, z: number) => {
    const g = GRADIENTS[hash % 12];
    return g[0] * x + g[1] * y + g[2] * z;
  };
  return (x, y, z) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const xf = x - xi;
    const yf = y - yi;
    const zf = z - zi;
    const X = xi & 255;
    const Y = yi & 255;
    const Z = zi & 255;
    const u = fade(xf);
    const v = fade(yf);
    const w = fade(zf);
    const a = perm[X] + Y;
    const aa = perm[a] + Z;
    const ab = perm[a + 1] + Z;
    const b = perm[X + 1] + Y;
    const ba = perm[b] + Z;
    const bb = perm[b + 1] + Z;
    const lerp = (t: number, p: number, q: number) => p + t * (q - p);
    return lerp(
      w,
      lerp(
        v,
        lerp(u, dot(perm[aa], xf, yf, zf), dot(perm[ba], xf - 1, yf, zf)),
        lerp(
          u,
          dot(perm[ab], xf, yf - 1, zf),
          dot(perm[bb], xf - 1, yf - 1, zf),
        ),
      ),
      lerp(
        v,
        lerp(
          u,
          dot(perm[aa + 1], xf, yf, zf - 1),
          dot(perm[ba + 1], xf - 1, yf, zf - 1),
        ),
        lerp(
          u,
          dot(perm[ab + 1], xf, yf - 1, zf - 1),
          dot(perm[bb + 1], xf - 1, yf - 1, zf - 1),
        ),
      ),
    );
  };
}

/** Octaves summed: each twice the frequency and half the strength of the one before (three, as the game's). */
export function makeLayeredNoise(
  seed: number,
  octaves = 3,
): (x: number, y: number, z: number) => number {
  const layers = Array.from({ length: octaves }, (_, i) =>
    makeNoise(seed + i * 7919),
  );
  return (x, y, z) => {
    let sum = 0;
    let strength = 1;
    let scale = 1;
    for (const layer of layers) {
      sum += layer(x * scale, y * scale, z * scale) * strength;
      strength *= 0.5;
      scale *= 2;
    }
    return sum;
  };
}
