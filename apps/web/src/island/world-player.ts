import {
  createIsland,
  RULES,
  runSeason,
  type Conditions,
  type Creature,
  type Film,
  type GeneStats,
  type IslandSetup,
  type IslandState,
  type SeasonResult,
} from '@organism/engine';
import { traitStats, traitValue, type GeneTrait, type Trait } from './traits.ts';

/** How long one season takes to watch at normal speed. */
export const SECONDS_PER_SEASON = 10;
/** The next season is worked out once this much of the current one has been shown. */
const PREPARE_AT = 0.6;

/** What an island was like when a season began. */
export interface SeasonRecord {
  readonly season: number;
  readonly conditions: Conditions;
  readonly creatures: number;
  /** Creatures born just before this season began. */
  readonly born: number;
  /** Creatures that died during the season before. */
  readonly died: number;
  /** Null if nobody is left. */
  readonly traits: Readonly<Record<Trait, GeneStats>> | null;
  /** Who had children in the season before. Null in the first season. */
  readonly parents: Readonly<Record<GeneTrait, ParentCounts>> | null;
}

export interface Group {
  readonly creatures: number;
  readonly children: number;
}

/** Creatures below and above the average of a trait, and how many children each group had. */
export interface ParentCounts {
  readonly low: Group;
  readonly high: Group;
}

/** What we remember about every creature that ever lived. */
export interface Life {
  /** As it was in the first season it lived through. */
  readonly creature: Creature;
  readonly children: number;
  /** Null while it is alive. */
  readonly diedIn: number | null;
}

interface Step {
  readonly before: IslandState;
  readonly result: SeasonResult;
}

/** Runs the simulation in the browser, plays its seasons one after another and remembers what happened. */
export class WorldPlayer {
  #step: Step;
  #film: Film;
  #places: ReadonlyMap<number, number>;
  #next: Step | null = null;
  #progress = 0;
  /** Changes that wait for the next season to begin. */
  #changes: Partial<Conditions> = {};
  #history: readonly SeasonRecord[] = [];
  readonly #lives = new Map<number, Life>();

  constructor(setup: IslandSetup) {
    const start = createIsland(setup);
    this.#step = run(start, true, {});
    this.#remember(start.creatures);
    this.#history = [describe(this.#step, null)];
    this.#film = filmOf(this.#step);
    this.#places = placesIn(this.#film);
  }

  get film(): Film {
    return this.#film;
  }

  /** How much of the current season has been shown, from 0 to 1. */
  get progress(): number {
    return this.#progress;
  }

  /** One entry per season, up to the current one. */
  get history(): readonly SeasonRecord[] {
    return this.#history;
  }

  /** The place of a creature in the film, or -1 if it doesn't appear. */
  placeOf(id: number): number {
    return this.#places.get(id) ?? -1;
  }

  /** Looks up any creature that has ever lived. Its death only shows once it has been seen. */
  life(id: number): Life | null {
    const life = this.#lives.get(id);
    if (!life || life.diedIn !== null) return life ?? null;
    const diedAt = this.#film.diedAt[this.placeOf(id)] ?? -1;
    const seen = diedAt !== -1 && diedAt < this.#progress * RULES.ticksPerSeason;
    return seen ? { ...life, diedIn: this.#film.season } : life;
  }

  /** What the island will be like from the next season on. */
  get conditions(): Conditions {
    return { ...this.#step.result.state.conditions, ...this.#changes };
  }

  /** Changes the island from the next season on. */
  change(changes: Partial<Conditions>): void {
    this.#changes = { ...this.#changes, ...changes };
    // It may have been worked out already, but under the old conditions.
    this.#next = null;
  }

  /** Moves on by the given time. Returns whether a new season began. */
  advance(seconds: number, speed: number): boolean {
    this.#progress += (seconds * speed) / SECONDS_PER_SEASON;
    if (this.#progress >= PREPARE_AT) this.#next ??= run(this.#step.result.state, true, this.#changes);
    if (this.#progress < 1) return false;
    this.skip(1);
    return true;
  }

  /** Jumps ahead to the start of a later season. */
  skip(seasons: number): void {
    for (let left = seasons; left > 0; left--) {
      const previous = this.#step;
      const { births, deaths, state } = previous.result;
      for (const { id } of deaths) this.#update(id, { diedIn: state.season });
      for (const { parentId } of births) {
        this.#update(parentId, { children: (this.#lives.get(parentId)?.children ?? 0) + 1 });
      }
      // The newborn are always last.
      this.#remember(state.creatures.slice(state.creatures.length - births.length));

      // Only the last season is shown, so only that one needs a film.
      this.#step = this.#next ?? run(state, left === 1, this.#changes);
      this.#next = null;
      this.#changes = {};
      this.#history = [...this.#history, describe(this.#step, previous)];
    }
    this.#film = filmOf(this.#step);
    this.#places = placesIn(this.#film);
    this.#progress = 0;
  }

  #remember(creatures: readonly Creature[]): void {
    for (const creature of creatures) this.#lives.set(creature.id, { creature, children: 0, diedIn: null });
  }

  #update(id: number, change: Partial<Life>): void {
    const life = this.#lives.get(id);
    if (life) this.#lives.set(id, { ...life, ...change });
  }
}

function run(before: IslandState, record: boolean, changes: Partial<Conditions>): Step {
  return { before, result: runSeason(before, changes, { record }) };
}

function filmOf({ result }: Step): Film {
  if (!result.film) throw new Error('The engine did not record the season.');
  return result.film;
}

function placesIn(film: Film): ReadonlyMap<number, number> {
  return new Map(film.creatures.map(({ id }, index) => [id, index]));
}

function describe({ before, result }: Step, previous: Step | null): SeasonRecord {
  const { season, creatures } = before;
  const warmth = traitStats(creatures, 'warmth');
  const speed = traitStats(creatures, 'speed');
  const size = traitStats(creatures, 'size');
  const sight = traitStats(creatures, 'sight');
  const hunger = traitStats(creatures, 'hunger');
  return {
    // The state counts completed seasons, and this one is about to begin.
    season: season + 1,
    // The season's own conditions, including what was changed just before it.
    conditions: result.state.conditions,
    creatures: creatures.length,
    born: previous?.result.births.length ?? 0,
    died: previous?.result.deaths.length ?? 0,
    traits: warmth && speed && size && sight && hunger ? { warmth, speed, size, sight, hunger } : null,
    parents: previous && {
      warmth: countParents(previous, 'warmth'),
      speed: countParents(previous, 'speed'),
      size: countParents(previous, 'size'),
      sight: countParents(previous, 'sight'),
    },
  };
}

function countParents({ before, result }: Step, trait: GeneTrait): ParentCounts {
  const low = { creatures: 0, children: 0 };
  const high = { creatures: 0, children: 0 };
  const average = traitStats(before.creatures, trait)?.average ?? 0;
  const groupOf = new Map<number, typeof low>();
  for (const creature of before.creatures) {
    const group = traitValue(creature, trait) < average ? low : high;
    group.creatures++;
    groupOf.set(creature.id, group);
  }
  for (const { parentId } of result.births) {
    const group = groupOf.get(parentId);
    if (group) group.children++;
  }
  return { low, high };
}
