import { createIsland, runSeason } from '@organism/engine';
import { expect, test } from 'vitest';
import { positionAt } from '../src/island/draw.ts';
import { creatureTowards, nearestCreature } from '../src/island/find.ts';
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
    skipped.skip(1);
    state = runSeason(state).state;
  }
  expect(watched.film.creatures).toEqual(state.creatures);
  expect(skipped.film.creatures).toEqual(state.creatures);
});

test('skipping several seasons at once leads to the same world and history', () => {
  const single = new WorldPlayer({ seed: 1 });
  const jump = new WorldPlayer({ seed: 1 });
  // Halfway through a season the next one is already prepared, which must not matter.
  jump.advance(SECONDS_PER_SEASON * 0.7, 1);
  for (let i = 0; i < 10; i++) single.skip(1);
  jump.skip(10);
  expect(jump.film.creatures).toEqual(single.film.creatures);
  expect(jump.history).toEqual(single.history);
});

test('the history adds up', () => {
  const player = new WorldPlayer({ seed: 2 });
  player.skip(30);
  expect(player.history.map(({ season }) => season)).toEqual(Array.from({ length: 31 }, (_, index) => index + 1));
  player.history.forEach((now, index) => {
    const before = player.history[index - 1];
    if (before) expect(now.creatures).toBe(before.creatures + now.born - now.died);
    for (const stats of Object.values(now.traits ?? {})) {
      expect(stats.histogram.reduce((sum, creatures) => sum + creatures, 0)).toBe(now.creatures);
    }
  });
});

test('every creature is remembered, with its children and its death', () => {
  const player = new WorldPlayer({ seed: 1 });
  player.skip(20);
  const alive = new Set(player.film.creatures.map(({ id }) => id));
  const childrenOf = new Map<number, number>();
  let died = 0;
  for (let id = 1; player.life(id); id += 3) {
    const life = player.life(id);
    if (!life) break;
    expect(life.diedIn === null).toBe(alive.has(id));
    if (life.diedIn !== null) died++;
    const { parentId } = life.creature;
    if (parentId !== 0) childrenOf.set(parentId, (childrenOf.get(parentId) ?? 0) + 1);
  }
  expect(died).toBe(player.history.reduce((sum, record) => sum + record.died, 0));
  for (const [id, children] of childrenOf) expect(player.life(id)?.children).toBe(children);
});

test('a change begins with the next season, even if that was already prepared', () => {
  const player = new WorldPlayer({ seed: 1 });
  player.advance(SECONDS_PER_SEASON * 0.7, 1);
  player.change({ temperature: 12 });
  player.change({ food: 40 });
  expect(player.conditions).toMatchObject({ temperature: 12, food: 40 });
  expect(player.history.at(-1)?.conditions).toMatchObject({ temperature: 20, food: 60 });
  player.skip(3);

  let state = runSeason(createIsland({ seed: 1 })).state;
  state = runSeason(state, { temperature: 12, food: 40 }).state;
  state = runSeason(runSeason(state).state).state;
  expect(player.history.map(({ conditions }) => conditions.temperature)).toEqual([20, 12, 12, 12]);
  player.skip(1);
  expect(player.film.creatures).toEqual(state.creatures);
});

test('parents are counted on both sides of the average', () => {
  const player = new WorldPlayer({ seed: 1 });
  expect(player.history[0]?.parents).toBeNull();
  player.skip(5);
  player.history.forEach(({ parents, born }, index) => {
    if (!parents) return;
    for (const { low, high } of Object.values(parents)) {
      expect(low.creatures + high.creatures).toBe(player.history[index - 1]?.creatures);
      expect(low.children + high.children).toBe(born);
    }
  });
});

test('a death is only told once it has been seen', () => {
  const player = new WorldPlayer({ seed: 1 });
  player.skip(1);
  const place = player.film.diedAt.findIndex((tick) => tick > 20);
  const id = player.film.creatures[place]?.id ?? 0;
  const tick = player.film.diedAt[place] ?? 0;
  player.advance(((tick - 1) / 200) * SECONDS_PER_SEASON, 1);
  expect(player.life(id)?.diedIn).toBeNull();
  expect(positionAt(player.film, place, player.progress)).not.toBeNull();
  player.advance((2 / 200) * SECONDS_PER_SEASON, 1);
  expect(player.life(id)?.diedIn).toBe(2);
  expect(positionAt(player.film, place, player.progress)).toBeNull();
});

test('arrow keys move to a creature in that direction', () => {
  const { film } = new WorldPlayer({ seed: 1 });
  const place = (id: number | null) => film.creatures.findIndex((creature) => creature.id === id);
  const start = nearestCreature(film, 0, { x: 500, y: 300 });
  const from = positionAt(film, place(start), 0);
  if (start === null || !from) throw new Error('Nobody is near the middle.');
  const to = (direction: 'up' | 'down' | 'left' | 'right') =>
    positionAt(film, place(creatureTowards(film, 0, from, direction, start)), 0);
  expect(to('right')?.x).toBeGreaterThan(from.x);
  expect(to('left')?.x).toBeLessThan(from.x);
  expect(to('down')?.y).toBeGreaterThan(from.y);
  expect(to('up')?.y).toBeLessThan(from.y);
  expect(nearestCreature(film, 0, { x: -500, y: -500 }, 20)).toBeNull();
});
