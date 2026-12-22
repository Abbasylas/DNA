import type { ConditionName } from '@organism/engine';
import type { SeasonRecord } from '../island/world-player.ts';

/** Something the user changed on the island. */
export interface Change {
  /** The first season under the new condition. */
  readonly season: number;
  readonly name: ConditionName;
  readonly from: number;
  readonly to: number;
}

const NAMES = ['temperature', 'food', 'mutationRate'] as const satisfies readonly ConditionName[];

/** Everything the user has changed so far, oldest first. */
export function changesIn(history: readonly SeasonRecord[]): Change[] {
  return history.flatMap(({ season, conditions }, index) => {
    const before = history[index - 1]?.conditions;
    if (!before) return [];
    return NAMES.filter((name) => conditions[name] !== before[name]).map((name) => ({
      season,
      name,
      from: before[name],
      to: conditions[name],
    }));
  });
}

/** The changes that began in the same season as the latest one. The most important one comes first. */
export function latestChanges(history: readonly SeasonRecord[]): Change[] {
  const changes = changesIn(history);
  const season = changes.at(-1)?.season;
  return changes.filter((change) => change.season === season);
}

/** The season that the current one is compared with. */
export function baselineOf(history: readonly SeasonRecord[]): { record: SeasonRecord | undefined; name: string } {
  const [change] = latestChanges(history);
  if (!change) return { record: history[0], name: 'in season 1' };
  return { record: history[change.season - 2], name: 'before the change' };
}

/** A few words for charts and headers, such as "8 °C colder". */
export function nameChange({ name, from, to }: Change): string {
  switch (name) {
    case 'temperature':
      return `${tidy(Math.abs(to - from))} °C ${to < from ? 'colder' : 'warmer'}`;
    case 'food':
      return `${to < from ? 'less' : 'more'} food`;
    case 'mutationRate':
      return `${to < from ? 'less' : 'more'} mutation`;
  }
}

/** A part of a sentence, such as "since it got 8 °C colder". */
export function sinceChange(changes: readonly Change[]): string {
  const parts = changes.map((change) => {
    const { name, from, to } = change;
    if (name === 'temperature') return `it got ${nameChange(change)}`;
    if (name === 'food') return `food was ${to < from ? 'cut' : 'raised'} from ${from} to ${to}`;
    return `mutation was ${to < from ? 'lowered' : 'raised'} from ${from} to ${to}`;
  });
  return `since ${parts.join(' and ')}`;
}

/** Removes the noise of decimal fractions, such as 0.30000000000000004. */
function tidy(value: number): number {
  return Math.round(value * 10) / 10;
}
