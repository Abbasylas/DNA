import { expect, test } from 'vitest';
import { createIsland, FRAMES_PER_FILM, hashState, RULES, runSeason, type Film, type IslandState } from '../src/index.ts';

function filmed(state: IslandState): { film: Film; state: IslandState; deaths: number; foodEaten: number } {
  const { film, state: after, deaths, foodEaten } = runSeason(state, {}, { record: true });
  if (!film) throw new Error('No film was recorded.');
  return { film, state: after, deaths: deaths.length, foodEaten };
}

test('recording does not change what happens', () => {
  const state = createIsland({ seed: 6 });
  expect(hashState(filmed(state).state)).toBe(hashState(runSeason(state).state));
  expect(runSeason(state).film).toBeNull();
});

test('a film ends exactly where the next one begins', () => {
  const first = filmed(createIsland({ seed: 6 }));
  const second = filmed(first.state);
  const starts = new Map(second.film.creatures.map((creature, index) => [creature.id, index * FRAMES_PER_FILM]));
  let compared = 0;
  first.film.creatures.forEach((creature, index) => {
    const start = starts.get(creature.id);
    if (start === undefined) return;
    const end = index * FRAMES_PER_FILM + FRAMES_PER_FILM - 1;
    expect(second.film.x[start]).toBe(first.film.x[end]);
    expect(second.film.y[start]).toBe(first.film.y[end]);
    compared++;
  });
  expect(compared).toBe(first.film.creatures.length - first.deaths);
});

test('a film shows every death and every meal', () => {
  const { film, deaths, foodEaten } = filmed(createIsland({ seed: 6 }));
  expect(film.diedAt.filter((tick) => tick !== -1).length).toBe(deaths);
  expect(film.foodEatenAt.filter((tick) => tick !== -1).length).toBe(foodEaten);
  expect(Math.max(...film.x)).toBeLessThanOrEqual(RULES.islandWidth);
  expect(Math.min(...film.energy)).toBeGreaterThanOrEqual(0);
});
