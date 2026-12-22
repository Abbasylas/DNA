import { expect, test } from 'vitest';
import { CONDITION_LIMITS, createIsland, runSeason } from '../src/index.ts';

// On a full island almost nothing is born and evolution stalls, so food has to be the limit.
test('even the most food never fills the island', () => {
  for (let seed = 1; seed <= 5; seed++) {
    let state = createIsland({ seed, conditions: { food: CONDITION_LIMITS.food.max } });
    for (let i = 0; i < 100; i++) {
      const result = runSeason(state);
      expect(result.birthsPrevented).toBe(0);
      state = result.state;
    }
    expect(state.creatures.length).toBeGreaterThan(300);
  }
});
