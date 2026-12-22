import { createIsland, runSeason, type Film } from '@organism/engine';

/**
 * One season with a chosen number of creatures. Only for measuring how fast we draw.
 * An island holds at most 500, so larger crowds are several islands on top of each other.
 */
export function filmCrowd(creatures: number): Film {
  const films: Film[] = [];
  for (let left = creatures; left > 0; left -= 500) {
    const island = createIsland({ seed: films.length + 1, founders: Math.min(500, left), conditions: { food: 100 } });
    const { film } = runSeason(island, {}, { record: true });
    if (film) films.push(film);
  }
  const floats = (pick: (film: Film) => ArrayLike<number>) =>
    Float32Array.from(films.flatMap((film) => Array.from(pick(film))));
  const ticks = (pick: (film: Film) => ArrayLike<number>) =>
    Int16Array.from(films.flatMap((film) => Array.from(pick(film))));
  return {
    season: 1,
    creatures: films.flatMap((film) => film.creatures),
    x: floats((film) => film.x),
    y: floats((film) => film.y),
    directionX: floats((film) => film.directionX),
    directionY: floats((film) => film.directionY),
    energy: floats((film) => film.energy),
    // Nobody disappears, so the whole crowd is drawn in every frame.
    diedAt: ticks((film) => film.diedAt).fill(-1),
    foodX: Float64Array.from(films.flatMap((film) => Array.from(film.foodX))),
    foodY: Float64Array.from(films.flatMap((film) => Array.from(film.foodY))),
    foodEatenAt: ticks((film) => film.foodEatenAt),
  };
}
