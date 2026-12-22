import { TRAIT_SCALE, traitValue, type Trait } from '../island/traits.ts';
import type { Creature } from '@organism/engine';
import type { Life, SeasonRecord } from '../island/world-player.ts';

// Every sentence only says what the numbers show. A cause is named only if the engine measured it.

export function count(number: number, one: string, many = `${one}s`): string {
  return `${number} ${number === 1 ? one : many}`;
}

/** What happened between the season before and this one. */
export function describeSeason(history: readonly SeasonRecord[]): string {
  const now = history.at(-1);
  if (!now) return '';
  const before = history.at(-2);
  if (!before) return `${count(now.creatures, 'creature')} start out here. No two are exactly alike.`;
  if (now.creatures === 0) return 'Nobody is left. The last creatures ran out of energy.';
  const difference = now.creatures - before.creatures;
  const result =
    difference === 0
      ? 'so there are as many creatures as before'
      : `so there ${Math.abs(difference) === 1 ? 'is' : 'are'} ${Math.abs(difference)} ${difference > 0 ? 'more' : 'fewer'} now`;
  const births = `${count(now.born, 'creature was', 'creatures were')} born`;
  return `In season ${before.season}, ${count(now.died, 'creature')} ran out of energy and died. Then ${births}, ${result}.`;
}

const ON_AVERAGE: Readonly<Record<Trait, (value: string) => string>> = {
  warmth: (value) => `On average, they like ${value}`,
  speed: (value) => `Their average speed is ${value}`,
  size: (value) => `Their average size is ${value}`,
  sight: (value) => `Their average sight is ${value}`,
  hunger: (value) => `On average, they began this season ${value}`,
};

/** How a trait compares with the first season. */
export function describeTrait(history: readonly SeasonRecord[], trait: Trait): string {
  const first = history[0]?.traits?.[trait];
  const now = history.at(-1)?.traits?.[trait];
  if (!first || !now) return '';
  const { format, gene } = TRAIT_SCALE[trait];
  const sentence = ON_AVERAGE[trait](format(now.average));
  if (!gene || history.length === 1) return `${sentence}.`;
  // Averages always wander a little. In unchanged worlds they stay within half of the first spread.
  if (Math.abs(now.average - first.average) < first.spread / 2) return `${sentence}, about the same as in season 1.`;
  return `${sentence}. In season 1 it was ${format(first.average)}. No creature changed: those alive today were born this way.`;
}

const COMPARED: Readonly<Record<Exclude<Trait, 'warmth'>, readonly [low: string, high: string]>> = {
  speed: ['slower than most', 'faster than most'],
  size: ['smaller than most', 'larger than most'],
  sight: ['sees less far than most', 'sees farther than most'],
  hunger: ['hungrier than most', 'fuller than most'],
};

/** Compares one creature with its climate or with everyone else. */
export function compare(trait: Trait, value: number, everyone: readonly Creature[], temperature: number): string {
  if (trait === 'warmth') {
    const difference = Math.round(temperature - value);
    if (Math.abs(difference) <= 1) return 'just right for this island';
    return `this island is ${Math.abs(difference)} °C ${difference > 0 ? 'warmer' : 'colder'}`;
  }
  const below = everyone.filter((other) => traitValue(other, trait) < value).length / Math.max(1, everyone.length);
  const [low, high] = COMPARED[trait];
  if (below < 1 / 3) return low;
  return below > 2 / 3 ? high : 'about average';
}

/** The life of one creature so far. */
export function describeLife({ creature, children, diedIn }: Life, season: number): string {
  // A creature born at the end of season 4 first moves in season 5.
  const firstSeason = creature.bornSeason + 1;
  const age = (diedIn ?? season) - firstSeason + 1;
  const start = creature.parentId === 0 ? 'Here since the start' : `First seen in season ${firstSeason}`;
  const offspring = children === 0 ? 'no children' : count(children, 'child', 'children');
  if (diedIn === null) return `${start}. This is its ${ordinal(age)} season, and it has ${offspring} so far.`;
  return `${start}. It ran out of energy in season ${diedIn}, its ${ordinal(age)}, and left ${offspring}.`;
}

export function ordinal(number: number): string {
  const lastTwo = number % 100;
  const suffix = lastTwo >= 11 && lastTwo <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][number % 10] ?? 'th');
  return `${number}${suffix}`;
}
