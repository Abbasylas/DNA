import { FilmRecorder, TICKS_PER_FRAME, type Film } from './film.ts';
import { FoodField } from './food.ts';
import { geneValue, mutate, type Genome } from './genes.ts';
import { idAfter, type Creature, type IslandState } from './island.ts';
import { createRandom, PURPOSE, randomDirection, type Random } from './random.ts';
import { checkConditions, RULES, RULES_VERSION, type Conditions } from './rules.ts';

export interface Birth {
  readonly id: number;
  readonly parentId: number;
  readonly genome: Genome;
}

export interface Death {
  readonly id: number;
  /** The tick in which its energy ran out. */
  readonly tick: number;
}

export interface EnergyUse {
  readonly body: number;
  readonly movement: number;
  readonly sensing: number;
  readonly temperature: number;
}

export interface SeasonResult {
  readonly state: IslandState;
  readonly births: readonly Birth[];
  readonly deaths: readonly Death[];
  readonly foodPlaced: number;
  readonly foodEaten: number;
  /** Less than the food was worth, because creatures that are nearly full waste some of it. */
  readonly energyEaten: number;
  /** Energy all creatures used together. It shows what the climate and each gene cost. */
  readonly energyUsed: EnergyUse;
  /** Births that didn't happen because the island was full. */
  readonly birthsPrevented: number;
  /** Only recorded on request. */
  readonly film: Film | null;
}

/** A creature during a season, with its genes turned into working values. */
interface Active {
  readonly creature: Creature;
  readonly speed: number;
  readonly sensing: number;
  readonly reach: number;
  readonly storage: number;
  readonly bodyCost: number;
  readonly movementCost: number;
  readonly sensingCost: number;
  readonly temperatureCost: number;
  readonly random: Random;
  energy: number;
  x: number;
  y: number;
  directionX: number;
  directionY: number;
}

/** Runs one season. The given state is left as it was. Recording a film doesn't affect the result. */
export function runSeason(
  state: IslandState,
  changes: Partial<Conditions> = {},
  { record = false }: { record?: boolean } = {},
): SeasonResult {
  if (state.rulesVersion !== RULES_VERSION) {
    throw new Error(`This world uses rules version ${state.rulesVersion}, but this engine has version ${RULES_VERSION}.`);
  }
  const conditions: Conditions = { ...state.conditions, ...changes };
  checkConditions(conditions);

  const season = state.season + 1;
  const { seed, island } = state;
  const foodPlaced = Math.round(conditions.food * RULES.foodPiecesPerUnit);
  const food = new FoodField(foodPlaced, createRandom(seed, island, season, PURPOSE.food));
  let living = state.creatures.map((creature) =>
    activate(creature, conditions, createRandom(seed, island, season, PURPOSE.wander, creature.id)),
  );

  const recorder = record ? new FilmRecorder(state.creatures, living) : null;
  recorder?.addFrame();

  const deaths: Death[] = [];
  const energyUsed = { body: 0, movement: 0, sensing: 0, temperature: 0 };
  let foodEaten = 0;
  let energyEaten = 0;

  for (let tick = 0; tick < RULES.ticksPerSeason; tick++) {
    let anyDied = false;
    for (const active of living) {
      active.energy -= active.bodyCost + active.movementCost + active.sensingCost + active.temperatureCost;
      energyUsed.body += active.bodyCost;
      energyUsed.movement += active.movementCost;
      energyUsed.sensing += active.sensingCost;
      energyUsed.temperature += active.temperatureCost;
      if (active.energy <= 0) {
        deaths.push({ id: active.creature.id, tick });
        anyDied = true;
      } else {
        const gained = act(active, food, tick);
        if (gained > 0) {
          foodEaten++;
          energyEaten += gained;
        }
      }
    }
    if (anyDied) living = living.filter((active) => active.energy > 0);
    if ((tick + 1) % TICKS_PER_FRAME === 0) recorder?.addFrame();
  }
  const film = recorder?.finish(season, deaths, food) ?? null;

  const lottery = createRandom(seed, island, season, PURPOSE.birthLottery);
  const { parents, prevented } = chooseParents(living, lottery);
  const births: Birth[] = [];
  const children: Creature[] = [];
  let nextId = state.nextId;
  for (const parent of parents) {
    const random = createRandom(seed, island, season, PURPOSE.mutation, parent.creature.id);
    const genome = mutate(parent.creature.genome, conditions.mutationRate, random);
    const direction = randomDirection(random);
    parent.energy -= RULES.birthEnergy;
    children.push({
      id: nextId,
      parentId: parent.creature.id,
      bornSeason: season,
      genome,
      energy: RULES.birthEnergy,
      x: parent.x,
      y: parent.y,
      directionX: direction.x,
      directionY: direction.y,
    });
    births.push({ id: nextId, parentId: parent.creature.id, genome });
    nextId = idAfter(nextId);
  }

  const survivors = living.map(({ creature, energy, x, y, directionX, directionY }) => ({
    ...creature,
    energy,
    x,
    y,
    directionX,
    directionY,
  }));
  return {
    state: { ...state, season, nextId, conditions, creatures: [...survivors, ...children] },
    births,
    deaths,
    foodPlaced,
    foodEaten,
    energyEaten,
    energyUsed,
    birthsPrevented: prevented,
    film,
  };
}

function activate(creature: Creature, conditions: Conditions, random: Random): Active {
  const speed = geneValue(creature.genome, 'speed');
  const size = geneValue(creature.genome, 'size');
  const sensing = geneValue(creature.genome, 'sensing');
  const mismatch = conditions.temperature - geneValue(creature.genome, 'warmth');
  return {
    creature,
    speed,
    sensing,
    // A creature also catches food that it would pass within this tick.
    reach: RULES.reach * size + speed,
    storage: RULES.storage * size,
    bodyCost: RULES.bodyCost * size,
    movementCost: RULES.movementCost * size * speed * speed,
    sensingCost: RULES.sensingCost * sensing,
    temperatureCost: RULES.temperatureCost * mismatch * mismatch,
    random,
    energy: creature.energy,
    x: creature.x,
    y: creature.y,
    directionX: creature.directionX,
    directionY: creature.directionY,
  };
}

/** Lets a creature eat or move for one tick. Returns the energy it gained. */
function act(active: Active, food: FoodField, tick: number): number {
  const piece = active.energy < active.storage ? food.nearest(active.x, active.y, active.sensing) : -1;
  if (piece !== -1) {
    const dx = (food.x[piece] ?? 0) - active.x;
    const dy = (food.y[piece] ?? 0) - active.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance <= active.reach) {
      food.eat(piece, tick);
      const gained = Math.min(RULES.energyPerFood, active.storage - active.energy);
      active.energy += gained;
      return gained;
    }
    active.directionX = dx / distance;
    active.directionY = dy / distance;
  } else if (active.random() < RULES.turnChance) {
    const direction = randomDirection(active.random);
    active.directionX = direction.x;
    active.directionY = direction.y;
  }
  active.x += active.directionX * active.speed;
  active.y += active.directionY * active.speed;
  if (active.x < 0 || active.x > RULES.islandWidth) {
    active.directionX = -active.directionX;
    active.x = Math.min(RULES.islandWidth, Math.max(0, active.x));
  }
  if (active.y < 0 || active.y > RULES.islandHeight) {
    active.directionY = -active.directionY;
    active.y = Math.min(RULES.islandHeight, Math.max(0, active.y));
  }
  return 0;
}

/** Everyone with enough energy has a child. If the island is too full, a lottery decides. */
function chooseParents(living: readonly Active[], random: Random): { parents: Active[]; prevented: number } {
  const parents = living.filter((active) => active.energy >= RULES.birthThreshold);
  const room = RULES.maxPopulation - living.length;
  const prevented = Math.max(0, parents.length - room);
  for (let i = 0; i < prevented; i++) parents.splice(Math.floor(random() * parents.length), 1);
  return { parents, prevented };
}
