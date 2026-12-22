import type { Trait } from './traits.ts';

/** What can be seen of a creature. Gene values are in units, such as 1.4 for speed. */
export interface Visible {
  readonly speed: number;
  readonly size: number;
  readonly sensing: number;
  readonly warmth: number;
  /** Stored food as a share of the most it can store, from 0 to 1. */
  readonly stored: number;
}

/** A body for drawing. Lengths are relative to the radius of an average creature. */
export interface Body {
  readonly halfLength: number;
  readonly halfWidth: number;
  readonly tail: number;
  readonly eye: number;
  /** Length and width of the filled part, as a share of the body. */
  readonly belly: number;
  readonly color: string;
}

export const PALE = '#c9d6cf';

// Viridis from teal to yellow. Its purple end would vanish on the dark island.
const SPEED_COLORS = ['#26828e', '#1f9e89', '#35b779', '#6ece58', '#b5de2b', '#fde725'].map((hex) =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)),
);

/** Where a value lies in a range, from 0 to 1. Values outside it count as its ends. */
function share(value: number, low: number, high: number): number {
  return Math.min(1, Math.max(0, (value - low) / (high - low)));
}

// The ranges cover what usually evolves. Over the full range of each gene, everyone would look alike.
const speedShare = (speed: number) => share(speed, 0.5, 2.5);
const warmthShare = (warmth: number) => share(warmth, 8, 28);
const sightShare = (sensing: number) => share(sensing, 20, 100);

/** Genes have fixed steps, so there are only a few hundred different speeds. */
const knownColors = new Map<number, string>();

export function speedColor(speed: number): string {
  const known = knownColors.get(speed);
  if (known) return known;
  const position = speedShare(speed) * (SPEED_COLORS.length - 1);
  const index = Math.min(SPEED_COLORS.length - 2, Math.floor(position));
  const from = SPEED_COLORS[index] ?? [];
  const to = SPEED_COLORS[index + 1] ?? [];
  const mixed = from.map((value, i) => Math.round(value + ((to[i] ?? 0) - value) * (position - index)));
  const color = `rgb(${mixed.join(' ')})`;
  knownColors.set(speed, color);
  return color;
}

/** Shows the chosen traits and draws everything else the same for every creature. */
export function bodyFor(visible: Visible, shown: readonly Trait[]): Body {
  const shows = (name: Trait) => shown.includes(name);
  const size = shows('size') ? visible.size : 1;
  const length = shows('warmth') ? 1 + 2 * warmthShare(visible.warmth) : 2;
  // The area stays the same, so that a round body doesn't look bigger than a long one.
  const stretch = Math.sqrt(length);
  const halfWidth = size / stretch;
  const eye = shows('sight') ? 0.12 + 0.38 * sightShare(visible.sensing) : 0.17 * size;
  return {
    halfLength: size * stretch,
    halfWidth,
    tail: shows('speed') ? 0.6 + 2 * speedShare(visible.speed) : 1.4 * size,
    // In a small, thin body even the best eye has to fit.
    eye: Math.min(eye, halfWidth * 0.85),
    belly: shows('hunger') ? visible.stored : 1,
    color: shows('speed') ? speedColor(visible.speed) : PALE,
  };
}

const AVERAGE: Visible = { speed: 1.4, size: 1, sensing: 50, warmth: 18, stored: 1 };

/** Examples from low to high, for the key. */
export function keyExamples(trait: Trait): Visible[] {
  switch (trait) {
    case 'warmth':
      return [8, 13, 18, 23, 28].map((warmth) => ({ ...AVERAGE, warmth }));
    case 'speed':
      return [0.5, 1, 1.5, 2, 2.5].map((speed) => ({ ...AVERAGE, speed }));
    case 'size':
      return [0.6, 0.8, 1, 1.25, 1.5].map((size) => ({ ...AVERAGE, size }));
    case 'sight':
      return [20, 40, 60, 80, 100].map((sensing) => ({ ...AVERAGE, sensing }));
    case 'hunger':
      return [0, 0.2, 0.45, 0.75, 1].map((stored) => ({ ...AVERAGE, stored }));
  }
}
