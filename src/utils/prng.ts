export type RngFn = () => number;

/**
 * Hash a string seed into a 32-bit unsigned integer using FNV-1a.
 */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG when seed is provided; Math.random otherwise.
 */
export function createRng(seed?: string): RngFn {
  const trimmed = (seed ?? '').trim();
  if (!trimmed) {
    return Math.random;
  }
  let state = hashSeed(trimmed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(rng: RngFn, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickRandom<T>(rng: RngFn, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}
