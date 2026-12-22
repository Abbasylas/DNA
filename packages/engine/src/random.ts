/**
 * What a random sequence is used for. Every purpose has its own sequence, so using more
 * random numbers in one place never shifts the results in another. That keeps two forked
 * timelines comparable: food lands in the same places in both.
 *
 * These numbers are part of the rules. Changing one changes every world.
 */
export const PURPOSE = {
  founders: 1,
  food: 2,
  wander: 3,
  mutation: 4,
  birthLottery: 5,
} as const;

export type Purpose = (typeof PURPOSE)[keyof typeof PURPOSE];

/** Returns the next number in a sequence, at least 0 and below 1. */
export type Random = () => number;

function mix(hash: number, value: number): number {
  let h = Math.imul(hash ^ value, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca77);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae3d);
  return h ^ (h >>> 16);
}

/** The sequence for one purpose, in one season, on one island, for one creature. */
export function createRandom(
  seed: number,
  island: number,
  season: number,
  purpose: Purpose,
  creatureId = 0,
): Random {
  const key = [seed, island, season, purpose, creatureId];
  const lane = (start: number) => key.reduce((hash, value) => mix(hash, value | 0), start);

  // sfc32, which only uses exact 32-bit integer operations.
  let a = lane(0x243f6a88);
  let b = lane(0x85a308d3);
  let c = lane(0x13198a2e);
  let counter = 1;
  const next = () => {
    const sum = (((a + b) | 0) + counter) | 0;
    counter = (counter + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + sum) | 0;
    return (sum >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

/**
 * A bell-shaped random number with average 0 and spread 1, never beyond about 4.2.
 * It adds six plain random numbers, because the usual formulas need inexact math.
 */
export function bellCurve(random: Random): number {
  let sum = 0;
  for (let i = 0; i < 6; i++) sum += random();
  return (sum - 3) * Math.sqrt(2);
}

/** A random direction of length 1, found without sine or cosine. */
export function randomDirection(random: Random): { x: number; y: number } {
  for (;;) {
    const x = random() * 2 - 1;
    const y = random() * 2 - 1;
    const squared = x * x + y * y;
    if (squared > 0.01 && squared <= 1) {
      const length = Math.sqrt(squared);
      return { x: x / length, y: y / length };
    }
  }
}
