import type { FoodField } from './food.ts';
import type { Creature } from './island.ts';
import { RULES } from './rules.ts';

export const TICKS_PER_FRAME = 4;
/** One picture at the start and one after every 4 ticks. The last one is the start of the next season. */
export const FRAMES_PER_FILM = RULES.ticksPerSeason / TICKS_PER_FRAME + 1;

/**
 * The movement of one season, for drawing. It has no influence on the simulation.
 * Values for creature `c` in frame `f` are at index `c * FRAMES_PER_FILM + f`.
 * After a creature dies, its last values repeat.
 */
export interface Film {
  readonly season: number;
  /** The creatures as they were when the season began. */
  readonly creatures: readonly Creature[];
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly directionX: Float32Array;
  readonly directionY: Float32Array;
  readonly energy: Float32Array;
  /** The tick in which each creature died, or -1. */
  readonly diedAt: Int16Array;
  readonly foodX: Float64Array;
  readonly foodY: Float64Array;
  /** The tick in which each piece was eaten, or -1. */
  readonly foodEatenAt: Int16Array;
}

interface Filmed {
  readonly creature: { readonly id: number };
  readonly x: number;
  readonly y: number;
  readonly directionX: number;
  readonly directionY: number;
  readonly energy: number;
}

export class FilmRecorder {
  readonly #creatures: readonly Creature[];
  readonly #everyone: readonly Filmed[];
  readonly #x: Float32Array;
  readonly #y: Float32Array;
  readonly #directionX: Float32Array;
  readonly #directionY: Float32Array;
  readonly #energy: Float32Array;
  #frame = 0;

  /** `everyone` holds the creatures that the season goes on to change, in the same order. */
  constructor(creatures: readonly Creature[], everyone: readonly Filmed[]) {
    this.#creatures = creatures;
    this.#everyone = everyone;
    const length = creatures.length * FRAMES_PER_FILM;
    this.#x = new Float32Array(length);
    this.#y = new Float32Array(length);
    this.#directionX = new Float32Array(length);
    this.#directionY = new Float32Array(length);
    this.#energy = new Float32Array(length);
  }

  addFrame(): void {
    this.#everyone.forEach((filmed, index) => {
      const at = index * FRAMES_PER_FILM + this.#frame;
      this.#x[at] = filmed.x;
      this.#y[at] = filmed.y;
      this.#directionX[at] = filmed.directionX;
      this.#directionY[at] = filmed.directionY;
      this.#energy[at] = Math.max(0, filmed.energy);
    });
    this.#frame++;
  }

  finish(season: number, deaths: readonly { id: number; tick: number }[], food: FoodField): Film {
    const tickOfDeath = new Map(deaths.map(({ id, tick }) => [id, tick]));
    return {
      season,
      creatures: this.#creatures,
      x: this.#x,
      y: this.#y,
      directionX: this.#directionX,
      directionY: this.#directionY,
      energy: this.#energy,
      diedAt: Int16Array.from(this.#creatures, ({ id }) => tickOfDeath.get(id) ?? -1),
      foodX: food.x,
      foodY: food.y,
      foodEatenAt: food.eatenAt,
    };
  }
}
