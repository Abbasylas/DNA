import type { Film } from '@organism/engine';
import { positionAt, type Point } from './draw.ts';

export type Direction = 'up' | 'down' | 'left' | 'right';

/** The living creature nearest to a point, if one is within reach. */
export function nearestCreature(film: Film, progress: number, from: Point, reach = Infinity): number | null {
  return closest(film, progress, from, reach, () => true);
}

/** The nearest creature in a direction, or null if there is none. */
export function creatureTowards(
  film: Film,
  progress: number,
  from: Point,
  direction: Direction,
  except: number,
): number | null {
  return closest(film, progress, from, Infinity, (dx, dy, id) => {
    if (id === except) return false;
    const [ahead, aside] = direction === 'left' || direction === 'right' ? [dx, dy] : [dy, dx];
    const forward = direction === 'right' || direction === 'down' ? ahead : -ahead;
    return forward > 0 && forward >= Math.abs(aside);
  });
}

function closest(
  film: Film,
  progress: number,
  from: Point,
  reach: number,
  accepts: (dx: number, dy: number, id: number) => boolean,
): number | null {
  let found: number | null = null;
  let best = reach;
  film.creatures.forEach(({ id }, index) => {
    const position = positionAt(film, index, progress);
    if (!position) return;
    const dx = position.x - from.x;
    const dy = position.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= best && accepts(dx, dy, id)) {
      found = id;
      best = distance;
    }
  });
  return found;
}
