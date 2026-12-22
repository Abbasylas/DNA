import { expect, test } from 'vitest';
import { bellCurve, createRandom, PURPOSE, randomDirection } from '../src/random.ts';

const take = (count: number, next: () => number) => Array.from({ length: count }, next);

test('the same key gives the same sequence', () => {
  const sequence = () => take(5, createRandom(7, 1, 3, PURPOSE.food));
  expect(sequence()).toEqual(sequence());
});

test('changing any part of the key gives another sequence', () => {
  const firsts = [
    createRandom(7, 1, 3, PURPOSE.food, 5),
    createRandom(8, 1, 3, PURPOSE.food, 5),
    createRandom(7, 2, 3, PURPOSE.food, 5),
    createRandom(7, 1, 4, PURPOSE.food, 5),
    createRandom(7, 1, 3, PURPOSE.wander, 5),
    createRandom(7, 1, 3, PURPOSE.food, 6),
  ].map((next) => next());
  expect(new Set(firsts).size).toBe(firsts.length);
});

test('numbers are spread evenly, also across neighbouring creatures', () => {
  // One first number from each of 20,000 creatures. Weak key mixing would show up here.
  const values = Array.from({ length: 20_000 }, (_, id) => createRandom(1, 0, 1, PURPOSE.wander, id)());
  const tenths = new Array<number>(10).fill(0);
  for (const value of values) {
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
    const tenth = Math.floor(value * 10);
    tenths[tenth] = (tenths[tenth] ?? 0) + 1;
  }
  for (const count of tenths) expect(Math.abs(count - 2000)).toBeLessThan(200);
});

test('the bell curve has average 0 and spread 1', () => {
  const next = createRandom(1, 0, 1, PURPOSE.mutation);
  const values = take(20_000, () => bellCurve(next));
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / values.length;
  expect(average).toBeCloseTo(0, 1);
  expect(Math.sqrt(variance)).toBeCloseTo(1, 1);
});

test('directions have length 1', () => {
  const next = createRandom(1, 0, 1, PURPOSE.wander);
  for (let i = 0; i < 1000; i++) {
    const { x, y } = randomDirection(next);
    expect(Math.hypot(x, y)).toBeCloseTo(1, 12);
  }
});
