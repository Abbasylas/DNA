import type { Random } from './random.ts';
import { RULES } from './rules.ts';

const CELL = 50;
const COLUMNS = Math.ceil(RULES.islandWidth / CELL);
const ROWS = Math.ceil(RULES.islandHeight / CELL);

/** The food of one season, sorted into squares so that nearby pieces are quick to find. */
export class FoodField {
  readonly x: Float64Array;
  readonly y: Float64Array;
  /** The tick in which each piece was eaten, or -1. */
  readonly eatenAt: Int16Array;
  readonly #cells: number[][] = Array.from({ length: COLUMNS * ROWS }, () => []);

  constructor(pieces: number, random: Random) {
    this.x = new Float64Array(pieces);
    this.y = new Float64Array(pieces);
    this.eatenAt = new Int16Array(pieces).fill(-1);
    for (let piece = 0; piece < pieces; piece++) {
      const x = random() * RULES.islandWidth;
      const y = random() * RULES.islandHeight;
      this.x[piece] = x;
      this.y[piece] = y;
      this.#cells[Math.floor(y / CELL) * COLUMNS + Math.floor(x / CELL)]?.push(piece);
    }
  }

  /** The nearest uneaten piece closer than `range`, or -1. The lowest number wins a tie. */
  nearest(x: number, y: number, range: number): number {
    const firstColumn = Math.max(0, Math.floor((x - range) / CELL));
    const lastColumn = Math.min(COLUMNS - 1, Math.floor((x + range) / CELL));
    const firstRow = Math.max(0, Math.floor((y - range) / CELL));
    const lastRow = Math.min(ROWS - 1, Math.floor((y + range) / CELL));
    let best = -1;
    let bestSquared = range * range;
    for (let row = firstRow; row <= lastRow; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        for (const piece of this.#cells[row * COLUMNS + column] ?? []) {
          if (this.eatenAt[piece] !== -1) continue;
          const dx = (this.x[piece] ?? 0) - x;
          const dy = (this.y[piece] ?? 0) - y;
          const squared = dx * dx + dy * dy;
          if (squared < bestSquared || (squared === bestSquared && best !== -1 && piece < best)) {
            best = piece;
            bestSquared = squared;
          }
        }
      }
    }
    return best;
  }

  eat(piece: number, tick: number): void {
    this.eatenAt[piece] = tick;
  }
}
