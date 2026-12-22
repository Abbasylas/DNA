import { createIsland, runSeason } from '@organism/engine';
import { expect, test } from 'vitest';
import { SECONDS_PER_SEASON, WorldPlayer } from '../src/island/world-player.ts';

test('a season lasts as long as intended, also at higher speed', () => {
  const player = new WorldPlayer({ seed: 1 });
  expect(player.advance(SECONDS_PER_SEASON * 0.99, 1)).toBe(false);
  expect(player.film.season).toBe(1);
  expect(player.advance(SECONDS_PER_SEASON * 0.02, 1)).toBe(true);
  expect(player.film.season).toBe(2);
  expect(player.progress).toBe(0);
  expect(player.advance(SECONDS_PER_SEASON / 8 + 0.01, 8)).toBe(true);
  expect(player.film.season).toBe(3);
});

test('watching, skipping and running without pictures give the same world', () => {
  const watched = new WorldPlayer({ seed: 1 });
  const skipped = new WorldPlayer({ seed: 1 });
  let state = createIsland({ seed: 1 });
  for (let i = 0; i < 5; i++) {
    while (!watched.advance(0.1, 4));
    skipped.nextSeason();
    state = runSeason(state).state;
  }
  expect(watched.film.creatures).toEqual(state.creatures);
  expect(skipped.film.creatures).toEqual(state.creatures);
});
