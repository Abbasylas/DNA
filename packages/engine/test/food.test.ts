import { expect, test } from 'vitest';
import { FoodField } from '../src/food.ts';
import { createRandom, PURPOSE } from '../src/random.ts';

const foodRandom = () => createRandom(3, 0, 1, PURPOSE.food);

test('nearest finds the same piece as checking every piece', () => {
  const field = new FoodField(240, foodRandom());
  const next = createRandom(9, 0, 1, PURPOSE.wander);
  const eaten = new Set<number>();
  let found = 0;
  for (let i = 0; i < 2000; i++) {
    // Includes the exact edges of the island, where creatures often end up.
    const x = i % 10 === 0 ? 1000 : next() * 1000;
    const y = i % 15 === 0 ? 600 : next() * 600;
    const range = 10 + next() * 140;
    let expected = -1;
    let best = range;
    for (let piece = 0; piece < 240; piece++) {
      const distance = Math.hypot((field.x[piece] ?? 0) - x, (field.y[piece] ?? 0) - y);
      if (!eaten.has(piece) && distance < best) {
        expected = piece;
        best = distance;
      }
    }
    expect(field.nearest(x, y, range)).toBe(expected);
    if (expected !== -1) found++;
    if (expected !== -1 && i % 20 === 0) {
      field.eat(expected, 0);
      eaten.add(expected);
    }
  }
  expect(found).toBeGreaterThan(500);
  expect(eaten.size).toBeGreaterThan(20);
});

test('more food adds pieces without moving the others', () => {
  const some = new FoodField(100, foodRandom());
  const more = new FoodField(200, foodRandom());
  expect(more.x.slice(0, 100)).toEqual(some.x);
  expect(more.y.slice(0, 100)).toEqual(some.y);
});
