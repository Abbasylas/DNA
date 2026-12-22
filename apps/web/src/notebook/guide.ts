import { TRAIT_SCALE, type GeneTrait } from '../island/traits.ts';
import type { SeasonRecord } from '../island/world-player.ts';
import { baselineOf, latestChanges, sinceChange, type Change } from './changes.ts';
import { count, describeSeason } from './notes.ts';

/** How much colder the first experiment makes the island. It shifted the population in every test world. */
export const FIRST_EXPERIMENT = -8;
/** How long a change needs before its result is clear. */
export const SEASONS_TO_SEE = 24;

/** The one thing we suggest next. */
export type Step = 'cool' | 'wait' | 'look' | 'try' | 'restart';

/** Chooses the next step from what has happened. `seen` is the change whose result the user has looked at. */
export function nextStep(history: readonly SeasonRecord[], seen: number | null): Step {
  if (history.at(-1)?.creatures === 0) return 'restart';
  const [change] = latestChanges(history);
  if (!change) return 'cool';
  if (seasonsSince(history, change) < SEASONS_TO_SEE) return 'wait';
  return seen === change.season ? 'try' : 'look';
}

/** Complete seasons that have passed under a change. */
export function seasonsSince(history: readonly SeasonRecord[], change: Change): number {
  return history.length - change.season;
}

/** The trait that shows a change best, or null if any may do. */
export function traitToWatch({ name }: Change): GeneTrait | null {
  if (name === 'temperature') return 'warmth';
  return name === 'food' ? 'sight' : null;
}

/** The text at the top of the notes. Like all notes, it only says what the numbers show. */
export function tellStory(history: readonly SeasonRecord[]): string {
  const now = history.at(-1);
  if (!now) return '';
  if (now.creatures === 0) {
    const last = history.findIndex(({ creatures }) => creatures === 0);
    const changes = latestChanges(history.slice(0, last));
    const [change] = changes;
    const when = change ? `, ${count(last + 1 - change.season, 'season')} ${sinceChange(changes)}` : '';
    return `Nobody is left. The last creatures ran out of energy in season ${last}${when}.`;
  }

  const changes = latestChanges(history);
  const [change] = changes;
  if (!change) {
    const question = 'What happens if their island gets colder?';
    if (history.length > 1) return `${describeSeason(history)} ${question}`;
    return `${count(now.creatures, 'creature')} start out here, and no two are exactly alike. Some like it colder, some warmer. ${question}`;
  }
  const since = seasonsSince(history, change);
  if (since === 0) return changes.map((each) => describeStart(each, now)).join(' ');
  if (since < SEASONS_TO_SEE) return `${describeStart(change, now)} ${describeSeason(history)}`;
  return describeResult(history, changes);
}

function describeStart({ name, from, to }: Change, { traits }: SeasonRecord): string {
  switch (name) {
    case 'temperature': {
      const liked = traits?.warmth.average ?? to;
      const { format } = TRAIT_SCALE.warmth;
      if (Math.abs(liked - to) < 2) return `It is ${to} °C now, close to what they like.`;
      return `It is ${to} °C now, but on average they like ${format(liked)}. Living far from that costs energy.`;
    }
    case 'food':
      return `There is ${to < from ? 'less' : 'more'} food now: ${to} units every season instead of ${from}.`;
    case 'mutationRate':
      if (to === 0) return 'Children are now exact copies of their parents.';
      return `Children now differ ${to < from ? 'less' : 'more'} from their parents.`;
  }
}

const SHIFT: Readonly<Record<GeneTrait, (before: string, now: string) => string>> = {
  warmth: (before, now) => `Before, they liked ${before} on average. Now they like ${now}`,
  sight: (before, now) => `Average sight went from ${before} to ${now}`,
  speed: (before, now) => `Average speed went from ${before} to ${now}`,
  size: (before, now) => `Average size went from ${before} to ${now}`,
};

const GROUPS: Readonly<Record<GeneTrait, readonly [low: string, high: string]>> = {
  warmth: ['like it colder', 'like it warmer'],
  sight: ['see less far', 'see farther'],
  speed: ['are slower', 'are faster'],
  size: ['are smaller', 'are larger'],
};

function describeResult(history: readonly SeasonRecord[], changes: readonly Change[]): string {
  const [change] = changes;
  const now = history.at(-1);
  const { record: before } = baselineOf(history);
  if (!change || !now?.traits || !before?.traits) return '';

  const sentences = [`${count(seasonsSince(history, change), 'season')} have passed ${sinceChange(changes)}.`];
  if (changes.some(({ name }) => name === 'food')) {
    sentences.push(`There were ${before.creatures} creatures, and now there are ${now.creatures}.`);
  }
  const trait = traitToWatch(change);
  if (!trait) return `${sentences.join(' ')} Look at any trait to see whether the creatures differ more or less.`;

  const from = before.traits[trait];
  const to = now.traits[trait];
  const shift = to.average - from.average;
  if (Math.abs(shift) < from.spread / 2) {
    const { name } = change;
    sentences.push(`Their ${name === 'food' ? 'sight' : 'preferred temperature'} is about the same as before.`);
    return sentences.join(' ');
  }
  const { format } = TRAIT_SCALE[trait];
  sentences.push(`${SHIFT[trait](format(from.average), format(to.average))}. No creature changed.`);
  const lead = moreChildren(history, change, trait, shift < 0 ? 'low' : 'high');
  if (lead >= 5) {
    const [low, high] = GROUPS[trait];
    sentences.push(
      `Those that ${shift < 0 ? low : high} had ${lead}% more children, and children take after their parents.`,
    );
  }
  return sentences.join(' ');
}

/** How many percent more children one half of the population had than the other since a change. */
function moreChildren(
  history: readonly SeasonRecord[],
  change: Change,
  trait: GeneTrait,
  half: 'low' | 'high',
): number {
  const sums = { low: { creatures: 0, children: 0 }, high: { creatures: 0, children: 0 } };
  // Each record tells about the season before it, so the first one after the change comes a season later.
  for (const { parents } of history.slice(change.season)) {
    for (const side of ['low', 'high'] as const) {
      sums[side].creatures += parents?.[trait][side].creatures ?? 0;
      sums[side].children += parents?.[trait][side].children ?? 0;
    }
  }
  const perCreature = ({ creatures, children }: { creatures: number; children: number }) =>
    children / Math.max(1, creatures);
  const other = perCreature(sums[half === 'low' ? 'high' : 'low']);
  return other === 0 ? 0 : Math.round((perCreature(sums[half]) / other - 1) * 100);
}
