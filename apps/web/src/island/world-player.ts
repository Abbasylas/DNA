import { createIsland, runSeason, type Film, type IslandSetup, type IslandState } from '@organism/engine';

/** How long one season takes to watch at normal speed. */
export const SECONDS_PER_SEASON = 10;
/** The next season is worked out once this much of the current one has been shown. */
const PREPARE_AT = 0.6;

/** Runs the simulation in the browser and plays its seasons one after another. */
export class WorldPlayer {
  #state: IslandState;
  #film: Film;
  #next: { state: IslandState; film: Film } | null = null;
  #progress = 0;

  constructor(setup: IslandSetup) {
    const first = filmSeason(createIsland(setup));
    this.#state = first.state;
    this.#film = first.film;
  }

  get film(): Film {
    return this.#film;
  }

  /** How much of the current season has been shown, from 0 to 1. */
  get progress(): number {
    return this.#progress;
  }

  get temperature(): number {
    return this.#state.conditions.temperature;
  }

  /** Moves on by the given time. Returns whether a new season began. */
  advance(seconds: number, speed: number): boolean {
    this.#progress += (seconds * speed) / SECONDS_PER_SEASON;
    if (this.#progress >= PREPARE_AT) this.#next ??= filmSeason(this.#state);
    if (this.#progress < 1) return false;
    this.nextSeason();
    return true;
  }

  /** Jumps to the start of the next season. */
  nextSeason(): void {
    const { state, film } = this.#next ?? filmSeason(this.#state);
    this.#state = state;
    this.#film = film;
    this.#next = null;
    this.#progress = 0;
  }
}

function filmSeason(state: IslandState): { state: IslandState; film: Film } {
  const { state: after, film } = runSeason(state, {}, { record: true });
  if (!film) throw new Error('The engine did not record the season.');
  return { state: after, film };
}
