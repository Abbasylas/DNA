import { CONDITION_LIMITS, type Conditions } from '@organism/engine';
import { expect, test } from 'vitest';
import { WorldPlayer } from '../src/island/world-player.ts';
import { baselineOf, changesIn, nameChange } from '../src/notebook/changes.ts';
import { FIRST_EXPERIMENT, nextStep, SEASONS_TO_SEE, tellStory } from '../src/notebook/guide.ts';

function play(changes: Partial<Conditions>, { seed = 1, wait = 1, seasons = SEASONS_TO_SEE } = {}) {
  const player = new WorldPlayer({ seed });
  // A change begins with the season after the current one.
  player.skip(wait - 1);
  player.change(changes);
  player.skip(1 + seasons);
  return player.history;
}
const colder = { temperature: CONDITION_LIMITS.temperature.normal + FIRST_EXPERIMENT };

test('there is always exactly one next step, and it fits what has happened', () => {
  const start = new WorldPlayer({ seed: 1 }).history;
  expect(nextStep(start, null)).toBe('cool');
  expect(nextStep(play(colder, { seasons: 0 }), null)).toBe('wait');
  expect(nextStep(play(colder, { seasons: SEASONS_TO_SEE - 1 }), null)).toBe('wait');
  const done = play(colder);
  expect(nextStep(done, null)).toBe('look');
  expect(nextStep(done, 2)).toBe('try');
  // A later change starts the same steps again.
  expect(nextStep(play(colder, { wait: 5 }), 2)).toBe('look');
});

test('the story leads from the question to the result', () => {
  expect(tellStory(new WorldPlayer({ seed: 1 }).history)).toMatch(
    /^240 creatures start .* What happens if .* colder\?$/,
  );
  expect(tellStory(play(colder, { seasons: 0 }))).toBe(
    'It is 12 °C now, but on average they like 19.9 °C. Living far from that costs energy.',
  );
  expect(tellStory(play(colder, { seasons: 3 }))).toMatch(/costs energy\. In season 4, \d+ creatures ran out/);
  expect(tellStory(play(colder))).toMatch(
    /^24 seasons have passed since it got 8 °C colder\. Before, they liked 19\.9 °C on average\. Now they like 15\.4 °C\. No creature changed\. Those that like it colder had \d+% more children/,
  );
});

test.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])('the first experiment gives a clear result in world %i', (seed) => {
  // Whether they start at once or look around first.
  for (const wait of [1, 9]) {
    const story = tellStory(play(colder, { seed, wait }));
    expect(story).toContain('No creature changed. Those that like it colder had');
  }
});

test('a cause is only named if it was measured', () => {
  const history = play(colder);
  const even = { low: { creatures: 100, children: 20 }, high: { creatures: 100, children: 20 } };
  const story = tellStory(
    history.map((record) => ({ ...record, parents: { warmth: even, speed: even, size: even, sight: even } })),
  );
  expect(story).toContain('No creature changed.');
  expect(story).not.toContain('more children');
});

test('a small change is not presented as a result', () => {
  const story = tellStory(play({ temperature: 21 }));
  expect(story).toContain('since it got 1 °C warmer');
  expect(story).toContain('is about the same as before');
  expect(story).not.toContain('No creature changed');
});

test('food and mutation have their own words', () => {
  expect(tellStory(play({ food: 30 }, { seasons: 0 }))).toContain('less food now: 30 units every season instead of 60');
  expect(tellStory(play({ food: 30 }))).toMatch(/since food was cut from 60 to 30\. There were \d+ creatures, and now/);
  expect(tellStory(play({ mutationRate: 0 }, { seasons: 0 }))).toBe('Children are now exact copies of their parents.');
  expect(tellStory(play({ mutationRate: 2 }))).toContain('since mutation was raised from 1 to 2');
  expect(tellStory(play({ temperature: 12, food: 30 }))).toContain(
    'since it got 8 °C colder and food was cut from 60 to 30',
  );
});

test('extinction is explained, also when time goes on afterwards', () => {
  const { temperature, food } = CONDITION_LIMITS;
  const history = play({ temperature: temperature.max, food: food.min }, { seasons: 100 });
  expect(history.at(-1)?.creatures).toBe(0);
  expect(nextStep(history, null)).toBe('restart');
  expect(tellStory(history)).toMatch(
    /^Nobody is left\. The last creatures ran out of energy in season \d+, \d+ seasons? since it got \d+ °C warmer and food was cut/,
  );
});

test('changes are compared with the season just before them', () => {
  const history = play(colder, { wait: 6 });
  const [change] = changesIn(history);
  expect(change).toEqual({ season: 7, name: 'temperature', from: 20, to: 12 });
  expect(change && nameChange(change)).toBe('8 °C colder');
  expect(baselineOf(history)).toMatchObject({ record: { season: 6 }, name: 'before the change' });
});
