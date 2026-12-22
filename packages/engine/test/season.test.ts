import { describe, expect, test } from 'vitest';
import { createIsland, GENE_NAMES, GENES, geneStats, RULES, runSeason, type IslandState } from '../src/index.ts';

function runMany(state: IslandState, seasons: number, conditions = {}): IslandState {
  for (let i = 0; i < seasons; i++) state = runSeason(state, conditions).state;
  return state;
}

describe('a season', () => {
  test('keeps every creature valid and every count consistent', () => {
    let state = createIsland({ seed: 11 });
    for (let i = 0; i < 40; i++) {
      const before = state;
      // Change conditions now and then, so that more than one situation is checked.
      const { births, deaths, foodEaten, foodPlaced, state: after } = runSeason(before, {
        food: i % 20 < 10 ? 60 : 100,
        temperature: i < 20 ? 20 : 8,
      });
      expect(after.creatures.length).toBe(before.creatures.length - deaths.length + births.length);
      expect(foodEaten).toBeLessThanOrEqual(foodPlaced);

      const parents = new Set(before.creatures.map((creature) => creature.id));
      for (const { id, parentId } of births) {
        expect(parents.has(parentId)).toBe(true);
        expect(parents.has(id)).toBe(false);
      }
      let previousId = 0;
      for (const creature of after.creatures) {
        expect(creature.id).toBeGreaterThan(previousId);
        previousId = creature.id;
        expect(creature.energy).toBeGreaterThan(0);
        expect(creature.energy).toBeLessThanOrEqual((RULES.storage * creature.genome.size) / 1000);
        expect(creature.x).toBeGreaterThanOrEqual(0);
        expect(creature.x).toBeLessThanOrEqual(RULES.islandWidth);
        expect(creature.y).toBeGreaterThanOrEqual(0);
        expect(creature.y).toBeLessThanOrEqual(RULES.islandHeight);
        for (const name of GENE_NAMES) {
          const { min, max, stepsPerUnit } = GENES[name];
          expect(Number.isInteger(creature.genome[name])).toBe(true);
          expect(creature.genome[name]).toBeGreaterThanOrEqual(min * stepsPerUnit);
          expect(creature.genome[name]).toBeLessThanOrEqual(max * stepsPerUnit);
        }
      }
      state = after;
    }
  });

  test('accounts for all energy', () => {
    const before = createIsland({ seed: 5 });
    const { state: after, energyUsed, energyEaten, deaths } = runSeason(before);
    const total = (state: IslandState) => state.creatures.reduce((sum, creature) => sum + creature.energy, 0);
    const used = energyUsed.body + energyUsed.movement + energyUsed.sensing + energyUsed.temperature;
    // The dead end slightly below zero, by less than what they use in one tick.
    const overdrawn = total(after) - (total(before) + energyEaten - used);
    expect(deaths.length).toBeGreaterThan(0);
    expect(overdrawn).toBeGreaterThanOrEqual(0);
    expect(overdrawn).toBeLessThan(deaths.length * 0.5);
  });

  test('leaves the state it was given untouched', () => {
    const state = createIsland({ seed: 2 });
    const copy = structuredClone(state);
    runSeason(state, { temperature: 10 });
    expect(state).toEqual(copy);
  });

  test('remembers changed conditions', () => {
    const changed = runSeason(createIsland({ seed: 2 }), { temperature: 12 }).state;
    expect(runSeason(changed).state.conditions).toEqual({ food: 60, temperature: 12, mutationRate: 1 });
  });

  test('without mutation, children are exact copies', () => {
    const before = createIsland({ seed: 4 });
    const genomes = new Map(before.creatures.map((creature) => [creature.id, creature.genome]));
    const { births } = runSeason(before, { mutationRate: 0 });
    expect(births.length).toBeGreaterThan(0);
    for (const birth of births) expect(birth.genome).toEqual(genomes.get(birth.parentId));
  });

  test('never lets the island grow beyond its limit', () => {
    const { state, birthsPrevented } = runSeason(createIsland({ seed: 1, founders: 500, conditions: { food: 100 } }));
    expect(state.creatures.length).toBeLessThanOrEqual(RULES.maxPopulation);
    expect(birthsPrevented).toBeGreaterThanOrEqual(0);
  });
});

describe('extinction', () => {
  test('an unliveable climate empties the island, and an empty island can continue', () => {
    const empty = runMany(createIsland({ seed: 1, founders: 20 }), 10, { temperature: 45, food: 20 });
    expect(empty.creatures).toEqual([]);
    expect(geneStats(empty.creatures, 'speed')).toBeNull();
    expect(runSeason(empty).state.season).toBe(empty.season + 1);
  });
});

describe('invalid input', () => {
  test.each([{ food: 19 }, { food: Number.NaN }, { temperature: 46 }, { mutationRate: -1 }])(
    'refuses conditions %o',
    (conditions) => {
      expect(() => createIsland({ seed: 1, conditions })).toThrow(RangeError);
      expect(() => runSeason(createIsland({ seed: 1 }), conditions)).toThrow(RangeError);
    },
  );

  test.each([{ seed: -1 }, { seed: 1.5 }, { seed: 1, island: 3 }, { seed: 1, founders: 0 }, { seed: 1, founders: 501 }])(
    'refuses setup %o',
    (setup) => {
      expect(() => createIsland(setup)).toThrow(RangeError);
    },
  );
});

test('histograms count every creature once', () => {
  const { creatures } = createIsland({ seed: 1 });
  for (const name of GENE_NAMES) {
    const total = geneStats(creatures, name)?.histogram.reduce((sum, count) => sum + count, 0);
    expect(total).toBe(creatures.length);
  }
});
