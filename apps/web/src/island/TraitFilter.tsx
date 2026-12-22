import { TRAIT_TEXT, TRAITS, type Trait } from './traits.ts';

interface Props {
  readonly shown: readonly Trait[];
  readonly onChange: (shown: readonly Trait[]) => void;
}

/** Switches single traits on and off. Everything else on the page follows this choice. */
export function TraitFilter({ shown, onChange }: Props) {
  const all = shown.length === TRAITS.length;
  return (
    <fieldset className="flex flex-wrap items-center gap-x-1">
      <legend className="float-left mr-2 text-ink-soft max-sm:sr-only">Look at</legend>
      {TRAITS.map((trait) => (
        <label
          key={trait}
          className="flex min-h-11 items-center gap-x-1.5 pr-2.5 text-tide has-checked:text-ink max-sm:gap-x-1 max-sm:pr-1"
        >
          <input
            type="checkbox"
            checked={shown.includes(trait)}
            // Keeps the usual order, whatever was chosen first.
            onChange={() => onChange(TRAITS.filter((each) => shown.includes(each) !== (each === trait)))}
            className="size-4 accent-tide"
          />
          {TRAIT_TEXT[trait].name}
        </label>
      ))}
      <button type="button" onClick={() => onChange(all ? ['warmth'] : TRAITS)} className="min-h-11 px-1 text-tide">
        {all ? 'Only warmth' : 'Show all'}
      </button>
    </fieldset>
  );
}
