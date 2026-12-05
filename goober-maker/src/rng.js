// Seeded random numbers: the same seed string always gives the same sequence,
// so a short "goober seed" can be shared and rebuilt exactly.

// TASK: turn any seed (string or number) into a 32-bit integer.
export function hashSeed(seed) {
  let h = 2166136261; // FNV-1a starting value
  // Loop: mix in every character of the seed, one at a time
  for (const ch of String(seed)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0; // force an unsigned 32-bit result
}

// TASK: build a random generator (mulberry32) from a seed.
export function makeRng(seed) {
  let a = hashSeed(seed);
  // next() returns a number from 0 (inclusive) to 1 (exclusive)
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // pick() chooses one random item from a list
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}
