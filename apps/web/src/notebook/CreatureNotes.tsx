import type { Creature } from '@organism/engine';
import type { RefObject } from 'react';
import { visibleTraits } from '../island/draw.ts';
import { TRAIT_SCALE, TRAIT_TEXT, TRAITS, traitValue } from '../island/traits.ts';
import type { Life } from '../island/world-player.ts';
import { compare, describeLife } from './notes.ts';
import { Portrait } from './Portrait.tsx';

interface Props {
  readonly life: Life;
  /** The creature as it was when this season began, or null if it had died by then. */
  readonly current: Creature | null;
  readonly everyone: readonly Creature[];
  readonly temperature: number;
  readonly season: number;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly onSelect: (id: number | null) => void;
  readonly onOpenParent: (id: number) => void;
}

export function CreatureNotes(props: Props) {
  const { life, current, everyone, temperature, season, headingRef, onSelect, onOpenParent } = props;
  const alive = life.diedIn === null && current !== null;
  const creature = current ?? life.creature;
  const { parentId } = creature;
  const shown = alive ? TRAITS : TRAITS.filter((trait) => trait !== 'hunger');

  return (
    <article aria-labelledby="creature">
      <div className="flex items-center justify-between">
        <h3 id="creature" ref={headingRef} tabIndex={-1} className="font-notes text-lg">
          Creature {creature.id}
        </h3>
        <button type="button" onClick={() => onSelect(null)} className="-mr-2 min-h-11 px-2 text-tide">
          Stop following
        </button>
      </div>
      <Portrait {...visibleTraits(creature, alive ? creature.energy : 0)} />
      <p className="mt-2 font-notes">{describeLife(life, season)}</p>
      <dl className="mt-2">
        {shown.map((trait) => {
          const value = traitValue(creature, trait);
          return (
            <div key={trait} className="flex gap-x-2">
              <dt className="w-16 shrink-0 text-ink-soft">{TRAIT_TEXT[trait].name}</dt>
              <dd>
                {TRAIT_SCALE[trait].format(value)}, {compare(trait, value, everyone, temperature)}
              </dd>
            </div>
          );
        })}
      </dl>
      {parentId !== 0 && (
        <button type="button" onClick={() => onOpenParent(parentId)} className="min-h-11 text-tide">
          See its parent, creature {parentId}
        </button>
      )}
    </article>
  );
}
