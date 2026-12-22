import { describe, expect, test } from 'vitest';
import { createIsland, decodeState, encodeState, hashState, runSeason, type IslandState } from '../src/index.ts';

function run(state: IslandState, seasons: number): IslandState {
  for (let i = 0; i < seasons; i++) state = runSeason(state).state;
  return state;
}

/** A world that is cooled after season 24, as in the guided start. */
function guidedWorld(seed: number): IslandState {
  const warm = run(createIsland({ seed }), 24);
  return run(runSeason(warm, { temperature: 12 }).state, 23);
}

describe('exact replay', () => {
  // If one of these changes, every saved world would replay differently.
  // Raise RULES_VERSION on purpose, then update them. Never update them just to pass.
  test.each([
    [1, 'd7dda2c0a38fe2ab'],
    [2, 'b4c5a8d011300332'],
    [4294967295, '44c2fdae4bade559'],
  ])('seed %i always ends in the same world', (seed, expected) => {
    expect(hashState(guidedWorld(seed))).toBe(expected);
  });

  test('a saved world continues exactly like one that never stopped', () => {
    const halfway = run(createIsland({ seed: 7 }), 30);
    const restored = decodeState(encodeState(halfway));
    expect(restored).toEqual(halfway);
    expect(hashState(run(restored, 30))).toBe(hashState(run(halfway, 30)));
  });

  test('a fork without a change matches the original, and one with a change does not', () => {
    const start = run(createIsland({ seed: 3 }), 10);
    const original = hashState(run(start, 5));
    expect(hashState(run(runSeason(start, {}).state, 4))).toBe(original);
    expect(hashState(run(runSeason(start, { temperature: 12 }).state, 4))).not.toBe(original);
  });

  test('islands of one world are different and never share an id', () => {
    const islands = [0, 1, 2].map((island) => run(createIsland({ seed: 1, island }), 10));
    const ids = islands.flatMap((state) => state.creatures.map((creature) => creature.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(islands.map(hashState)).size).toBe(3);
  });
});

describe('saved islands', () => {
  test('damage is noticed', () => {
    const bytes = encodeState(createIsland({ seed: 1 }));
    for (const position of [3, 60, 5000, bytes.length - 1]) {
      const damaged = bytes.slice();
      damaged[position] = (damaged[position] ?? 0) ^ 1;
      expect(() => decodeState(damaged)).toThrow(/damaged/);
    }
    expect(() => decodeState(bytes.slice(0, -1))).toThrow(/incomplete/);
    expect(() => decodeState(new Uint8Array(3))).toThrow(/incomplete/);
  });

  test('worlds from other rules are refused', () => {
    expect(() => runSeason({ ...createIsland({ seed: 1 }), rulesVersion: 99 })).toThrow(/rules version 99/);
  });
});
