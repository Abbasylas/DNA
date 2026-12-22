import type { Creature, IslandState } from './island.ts';

const FORMAT = 1;
const HEADER_BYTES = 58;
const CREATURE_BYTES = 60;
const HASH_BYTES = 8;

/** Turns an island into bytes. Numbers are kept exactly, and the last 8 bytes are a checksum. */
export function encodeState(state: IslandState): Uint8Array<ArrayBuffer> {
  const bodyBytes = HEADER_BYTES + state.creatures.length * CREATURE_BYTES;
  const bytes = new Uint8Array(bodyBytes + HASH_BYTES);
  const view = new DataView(bytes.buffer);
  view.setUint16(0, FORMAT, true);
  view.setUint32(2, state.rulesVersion, true);
  view.setUint32(6, state.seed, true);
  view.setUint32(10, state.island, true);
  view.setUint32(14, state.season, true);
  view.setUint32(18, state.nextId, true);
  view.setFloat64(22, state.conditions.food, true);
  view.setFloat64(30, state.conditions.temperature, true);
  view.setFloat64(38, state.conditions.mutationRate, true);
  view.setUint32(46, state.creatures.length, true);
  // Bytes 50 to 57 are spare.
  state.creatures.forEach((creature, index) => {
    const at = HEADER_BYTES + index * CREATURE_BYTES;
    view.setUint32(at, creature.id, true);
    view.setUint32(at + 4, creature.parentId, true);
    view.setUint32(at + 8, creature.bornSeason, true);
    view.setInt16(at + 12, creature.genome.speed, true);
    view.setInt16(at + 14, creature.genome.size, true);
    view.setInt16(at + 16, creature.genome.sensing, true);
    view.setInt16(at + 18, creature.genome.warmth, true);
    view.setFloat64(at + 20, creature.energy, true);
    view.setFloat64(at + 28, creature.x, true);
    view.setFloat64(at + 36, creature.y, true);
    view.setFloat64(at + 44, creature.directionX, true);
    view.setFloat64(at + 52, creature.directionY, true);
  });
  const [high, low] = checksum(bytes.subarray(0, bodyBytes));
  view.setUint32(bodyBytes, high, true);
  view.setUint32(bodyBytes + 4, low, true);
  return bytes;
}

export function decodeState(bytes: Uint8Array): IslandState {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < HEADER_BYTES + HASH_BYTES) throw new Error('This saved island is incomplete.');
  if (view.getUint16(0, true) !== FORMAT) throw new Error('This saved island has an unknown format.');
  const count = view.getUint32(46, true);
  const bodyBytes = HEADER_BYTES + count * CREATURE_BYTES;
  if (bytes.length !== bodyBytes + HASH_BYTES) throw new Error('This saved island is incomplete.');
  const [high, low] = checksum(bytes.subarray(0, bodyBytes));
  if (view.getUint32(bodyBytes, true) !== high || view.getUint32(bodyBytes + 4, true) !== low) {
    throw new Error('This saved island is damaged.');
  }

  const creatures = Array.from({ length: count }, (_, index): Creature => {
    const at = HEADER_BYTES + index * CREATURE_BYTES;
    return {
      id: view.getUint32(at, true),
      parentId: view.getUint32(at + 4, true),
      bornSeason: view.getUint32(at + 8, true),
      genome: {
        speed: view.getInt16(at + 12, true),
        size: view.getInt16(at + 14, true),
        sensing: view.getInt16(at + 16, true),
        warmth: view.getInt16(at + 18, true),
      },
      energy: view.getFloat64(at + 20, true),
      x: view.getFloat64(at + 28, true),
      y: view.getFloat64(at + 36, true),
      directionX: view.getFloat64(at + 44, true),
      directionY: view.getFloat64(at + 52, true),
    };
  });
  return {
    rulesVersion: view.getUint32(2, true),
    seed: view.getUint32(6, true),
    island: view.getUint32(10, true),
    season: view.getUint32(14, true),
    nextId: view.getUint32(18, true),
    conditions: {
      food: view.getFloat64(22, true),
      temperature: view.getFloat64(30, true),
      mutationRate: view.getFloat64(38, true),
    },
    creatures,
  };
}

/** A short fingerprint. Two islands with the same fingerprint have the same state. */
export function hashState(state: IslandState): string {
  const bytes = encodeState(state);
  return Array.from(bytes.subarray(bytes.length - HASH_BYTES), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Detects accidental differences. It offers no protection against deliberate tampering.
function checksum(bytes: Uint8Array): [number, number] {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (const byte of bytes) {
    a = Math.imul(a ^ byte, 0x9e3779b1);
    b = Math.imul(b ^ byte, 0x5f356495);
    a ^= a >>> 15;
    b ^= b >>> 13;
  }
  a = Math.imul(a ^ (b >>> 16), 0x85ebca6b);
  b = Math.imul(b ^ (a >>> 13), 0xc2b2ae35);
  return [(a ^ (a >>> 16)) >>> 0, (b ^ (b >>> 16)) >>> 0];
}
