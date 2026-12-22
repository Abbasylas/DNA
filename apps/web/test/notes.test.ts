import { expect, test } from 'vitest';
import { TRAITS } from '../src/island/traits.ts';
import { WorldPlayer, type Life, type SeasonRecord } from '../src/island/world-player.ts';
import { compare, describeLife, describeSeason, describeTrait, ordinal } from '../src/notebook/notes.ts';
import { archiveSeasons, binsOf, shownRange } from '../src/notebook/trait-bins.ts';

const world = new WorldPlayer({ seed: 1 });
const [start] = world.history;
const [creature] = world.film.creatures;
if (!start?.traits || !creature) throw new Error('The world is empty.');
const { traits } = start;

const season = (change: Partial<SeasonRecord>): SeasonRecord => ({ ...start, ...change });
const warmer = (average: number) =>
  season({ season: 25, traits: { ...traits, warmth: { ...traits.warmth, average } } });

test('a season is told in plain words, with correct singular and plural', () => {
  expect(describeSeason([start])).toBe('240 creatures start out here. No two are exactly alike.');
  expect(describeSeason([start, season({ season: 2, creatures: 238, born: 41, died: 43 })])).toBe(
    'In season 1, 43 creatures ran out of energy and died. Then 41 creatures were born, so there are 2 fewer now.',
  );
  expect(describeSeason([start, season({ season: 2, creatures: 241, born: 2, died: 1 })])).toBe(
    'In season 1, 1 creature ran out of energy and died. Then 2 creatures were born, so there is 1 more now.',
  );
  expect(describeSeason([start, season({ season: 2, born: 1, died: 1 })])).toContain(
    '1 creature was born, so there are as many',
  );
  expect(describeSeason([start, season({ season: 2, creatures: 0, died: 240, traits: null })])).toContain(
    'Nobody is left',
  );
});

test('small wandering is not called a change', () => {
  expect(describeTrait([start], 'warmth')).toMatch(/^On average, they like \d+\.\d °C\.$/);
  expect(describeTrait([start, warmer(traits.warmth.average + 0.5)], 'warmth')).toContain(
    'about the same as in season 1',
  );
  const changed = describeTrait([start, warmer(15)], 'warmth');
  expect(changed).toContain('they like 15.0 °C. In season 1 it was');
  expect(changed).toContain('No creature changed');
});

test('hunger is never described as something creatures are born with', () => {
  const full = season({ season: 9, traits: { ...traits, hunger: { ...traits.hunger, average: 0.95 } } });
  expect(describeTrait([start, full], 'hunger')).toBe('On average, they began this season 95% full.');
});

test('creatures are compared with their climate and with each other', () => {
  expect(compare('warmth', 20.4, [], 20)).toBe('just right for this island');
  expect(compare('warmth', 24, [], 20)).toBe('this island is 4 °C colder');
  expect(compare('warmth', 15, [], 20)).toBe('this island is 5 °C warmer');
  expect(compare('speed', 0.2, world.film.creatures, 20)).toBe('slower than most');
  expect(compare('speed', traits.speed.average, world.film.creatures, 20)).toBe('about average');
  expect(compare('speed', 4, world.film.creatures, 20)).toBe('faster than most');
});

test('a life is told while it lasts and when it is over', () => {
  const life: Life = { creature: { ...creature, parentId: 7, bornSeason: 4 }, children: 1, diedIn: null };
  expect(describeLife(life, 6)).toBe('First seen in season 5. This is its 2nd season, and it has 1 child so far.');
  expect(describeLife({ ...life, children: 0, diedIn: 7 }, 30)).toBe(
    'First seen in season 5. It ran out of energy in season 7, its 3rd, and left no children.',
  );
  expect(describeLife({ creature, children: 2, diedIn: null }, 1)).toContain('Here since the start.');
  expect([1, 2, 3, 4, 11, 12, 13, 21, 112].map(ordinal)).toEqual([
    '1st',
    '2nd',
    '3rd',
    '4th',
    '11th',
    '12th',
    '13th',
    '21st',
    '112th',
  ]);
});

test.each(TRAITS)('the chart for %s shows everyone, however far they evolve', (trait) => {
  const count = (record: SeasonRecord, history: SeasonRecord[]) =>
    record.traits
      ? binsOf(record.traits[trait], trait, shownRange(history, trait)).reduce((sum, bin) => sum + bin.creatures, 0)
      : 0;
  expect(count(start, [start])).toBe(240);
  const { histogram } = traits[trait];
  const extreme = histogram.map((_, index) => (index === 0 || index === histogram.length - 1 ? 5 : 0));
  const later = season({
    season: 2,
    creatures: 10,
    traits: { ...traits, [trait]: { ...traits[trait], histogram: extreme } },
  });
  expect(count(later, [start, later])).toBe(10);
});

test('the archive shows a handful of seasons, always with the first and the current one', () => {
  expect(archiveSeasons(1)).toEqual([1]);
  expect(archiveSeasons(2)).toEqual([1, 2]);
  expect(archiveSeasons(48)).toEqual([1, 12, 24, 36, 48]);
  for (let current = 1; current <= 2000; current++) {
    const seasons = archiveSeasons(current);
    expect(seasons.length).toBeLessThanOrEqual(9);
    expect(seasons[0]).toBe(1);
    expect(seasons.at(-1)).toBe(current);
    expect(new Set(seasons).size).toBe(seasons.length);
  }
});
