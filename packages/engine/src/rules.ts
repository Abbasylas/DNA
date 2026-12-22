/** Raise this whenever a change alters any result, even slightly. Old worlds then can't be replayed. */
export const RULES_VERSION = 1;

export const RULES = {
  islandWidth: 1000,
  islandHeight: 600,
  ticksPerSeason: 200,
  maxPopulation: 500,

  /** Pieces of food that one unit of the food setting puts on the island each season. */
  foodPiecesPerUnit: 4,
  energyPerFood: 40,

  /** Energy used in each tick. */
  bodyCost: 0.06,
  movementCost: 0.05,
  sensingCost: 0.0006,
  temperatureCost: 0.0009,

  /** Most energy a creature of size 1 can store. */
  storage: 120,
  /** How far a creature of size 1 can reach for food without moving. */
  reach: 6,
  founderEnergy: 60,
  birthThreshold: 70,
  /** Energy the parent gives to its child. */
  birthEnergy: 40,
  /** Chance per tick that a creature without food in sight turns. */
  turnChance: 0.03,
} as const;

/** What the user can change. */
export interface Conditions {
  /** Food units per season. */
  readonly food: number;
  /** Degrees Celsius. */
  readonly temperature: number;
  /** 1 is normal and 0 means children are exact copies. */
  readonly mutationRate: number;
}

export type ConditionName = keyof Conditions;

export const CONDITION_LIMITS: Readonly<Record<ConditionName, { min: number; max: number; normal: number }>> = {
  food: { min: 20, max: 100, normal: 60 },
  temperature: { min: -5, max: 45, normal: 20 },
  mutationRate: { min: 0, max: 3, normal: 1 },
};

export function checkConditions(conditions: Conditions): void {
  for (const name of ['food', 'temperature', 'mutationRate'] as const) {
    const { min, max } = CONDITION_LIMITS[name];
    const value = conditions[name];
    if (!(value >= min && value <= max)) {
      throw new RangeError(`${name} must be from ${min} to ${max}, but it is ${value}.`);
    }
  }
}
