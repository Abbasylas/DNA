import { founderGenome, type Genome } from './genes.ts';
import { createRandom, PURPOSE, randomDirection } from './random.ts';
import { checkConditions, CONDITION_LIMITS, RULES, RULES_VERSION, type Conditions } from './rules.ts';

export const MAX_ISLANDS = 3;

export interface Creature {
  readonly id: number;
  /** 0 for the creatures a world starts with. */
  readonly parentId: number;
  readonly bornSeason: number;
  readonly genome: Genome;
  readonly energy: number;
  readonly x: number;
  readonly y: number;
  readonly directionX: number;
  readonly directionY: number;
}

/** Everything needed to continue an island. The same state always leads to the same future. */
export interface IslandState {
  readonly rulesVersion: number;
  readonly seed: number;
  /** 0, 1 or 2. */
  readonly island: number;
  /** Seasons completed so far. */
  readonly season: number;
  readonly nextId: number;
  readonly conditions: Conditions;
  /** Always ordered by id. */
  readonly creatures: readonly Creature[];
}

export interface IslandSetup {
  readonly seed: number;
  readonly island?: number;
  readonly founders?: number;
  readonly conditions?: Partial<Conditions>;
}

export function createIsland({ seed, island = 0, founders = 240, conditions = {} }: IslandSetup): IslandState {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError(`The seed must be a whole number from 0 to 4294967295, but it is ${seed}.`);
  }
  if (!Number.isInteger(island) || island < 0 || island >= MAX_ISLANDS) {
    throw new RangeError(`The island must be 0, 1 or 2, but it is ${island}.`);
  }
  if (!Number.isInteger(founders) || founders < 1 || founders > RULES.maxPopulation) {
    throw new RangeError(`An island starts with 1 to ${RULES.maxPopulation} creatures, but ${founders} were requested.`);
  }
  const allConditions: Conditions = {
    food: conditions.food ?? CONDITION_LIMITS.food.normal,
    temperature: conditions.temperature ?? CONDITION_LIMITS.temperature.normal,
    mutationRate: conditions.mutationRate ?? CONDITION_LIMITS.mutationRate.normal,
  };
  checkConditions(allConditions);

  const creatures: Creature[] = [];
  let nextId = firstId(island);
  for (let i = 0; i < founders; i++) {
    const random = createRandom(seed, island, 0, PURPOSE.founders, nextId);
    const genome = founderGenome(random);
    const x = random() * RULES.islandWidth;
    const y = random() * RULES.islandHeight;
    const direction = randomDirection(random);
    creatures.push({
      id: nextId,
      parentId: 0,
      bornSeason: 0,
      genome,
      energy: RULES.founderEnergy,
      x,
      y,
      directionX: direction.x,
      directionY: direction.y,
    });
    nextId = idAfter(nextId);
  }
  return { rulesVersion: RULES_VERSION, seed, island, season: 0, nextId, conditions: allConditions, creatures };
}

// Each island counts in steps of 3 from its own start, so ids never clash between islands.
function firstId(island: number): number {
  return island + 1;
}

export function idAfter(id: number): number {
  return id + MAX_ISLANDS;
}
