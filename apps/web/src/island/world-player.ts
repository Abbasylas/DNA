import {
  createIsland,
  RULES,
  runSeason,
  type Creature,
  type Film,
  type GeneStats,
  type IslandSetup,
  type IslandState,
  type SeasonResult,
} from '@organism/engine';
import { traitStats, type Trait } from './traits.ts';

/** How long one season takes to watch at normal speed. */
export const SECONDS_PER_SEASON = 10;
/** The next season is worked out once this much of the current one has been shown. */
const PREPARE_AT = 0.6;

/** What an island was like when a season began. */
export interface SeasonRecord {
  readonly season: number;
  readonly temperature: number;
  readonly creatures: number;
  /** Creatures born just before this season began. */
  readonly born: number;
  /** Creatures that died during the season before. */
  readonly died: number;
  /** Null if nobody is left. */
  readonly traits: Readonly<Record<Trait, GeneStats>> | null;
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
  #history: readonly SeasonRecord[] = [];
  readonly #lives = new Map<number, Life>();

  constructor(setup: IslandSetup) {
    const start = createIsland(setup);
    this.#step = run(start, true);
    this.#remember(start.creatures);
    this.#history = [describe(this.#step.before, 0, 0)];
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

  /** Moves on by the given time. Returns whether a new season began. */
  advance(seconds: number, speed: number): boolean {
    this.#progress += (seconds * speed) / SECONDS_PER_SEASON;
    if (this.#progress >= PREPARE_AT) this.#next ??= run(this.#step.result.state, true);
    if (this.#progress < 1) return false;
    this.skip(1);
    return true;
  }

  /** Jumps ahead to the start of a later season. */
  skip(seasons: number): void {
    for (let left = seasons; left > 0; left--) {
      const { births, deaths, state } = this.#step.result;
      for (const { id } of deaths) this.#update(id, { diedIn: state.season });
      for (const { parentId } of births) {
        this.#update(parentId, { children: (this.#lives.get(parentId)?.children ?? 0) + 1 });
      }
      // The newborn are always last.
      this.#remember(state.creatures.slice(state.creatures.length - births.length));

      // Only the last season is shown, so only that one needs a film.
      this.#step = this.#next ?? run(state, left === 1);
      this.#next = null;
      this.#history = [...this.#history, describe(this.#step.before, births.length, deaths.length)];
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

function run(before: IslandState, record: boolean): Step {
  return { before, result: runSeason(before, {}, { record }) };
}

function filmOf({ result }: Step): Film {
  if (!result.film) throw new Error('The engine did not record the season.');
  return result.film;
}

function placesIn(film: Film): ReadonlyMap<number, number> {
  return new Map(film.creatures.map(({ id }, index) => [id, index]));
}

function describe({ season, creatures, conditions }: IslandState, born: number, died: number): SeasonRecord {
  const warmth = traitStats(creatures, 'warmth');
  const speed = traitStats(creatures, 'speed');
  const size = traitStats(creatures, 'size');
  const sight = traitStats(creatures, 'sight');
  const hunger = traitStats(creatures, 'hunger');
  return {
    // The state counts completed seasons, and this one is about to begin.
    season: season + 1,
    temperature: conditions.temperature,
    creatures: creatures.length,
    born,
    died,
    traits: warmth && speed && size && sight && hunger ? { warmth, speed, size, sight, hunger } : null,
  };
}
