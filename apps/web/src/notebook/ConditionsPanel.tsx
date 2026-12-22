import { CONDITION_LIMITS, type ConditionName, type Conditions } from '@organism/engine';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';

const FIELDS: readonly { name: ConditionName; label: string; unit: string; step: number; help: string }[] = [
  {
    name: 'temperature',
    label: 'Temperature',
    unit: '°C',
    step: 1,
    help: 'Creatures use more energy the further it is from what they like.',
  },
  { name: 'food', label: 'Food', unit: 'units a season', step: 1, help: 'More food keeps more creatures alive.' },
  {
    name: 'mutationRate',
    label: 'Mutation',
    unit: '',
    step: 0.1,
    help: 'How much children differ from their parents. At 0 they are exact copies.',
  },
];

interface Props {
  readonly conditions: Conditions;
  readonly onApply: (changes: Partial<Conditions>) => void;
  readonly onRestart: () => void;
  readonly onClose: () => void;
}

/** Lets the user change the island. Show it only while it is open, so that it starts with current values. */
export function ConditionsPanel({ conditions, onApply, onRestart, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Kept as text, because a half-typed number such as "-" is not a number yet.
  const [drafts, setDrafts] = useState<Record<ConditionName, string>>({
    temperature: String(conditions.temperature),
    food: String(conditions.food),
    mutationRate: String(conditions.mutationRate),
  });

  // Closes before the panel leaves the page, so that the browser returns the focus to where it was.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const apply = (event: FormEvent) => {
    event.preventDefault();
    const changed = FIELDS.filter(({ name }) => Number(drafts[name]) !== conditions[name]);
    onApply(Object.fromEntries(changed.map(({ name }) => [name, Number(drafts[name])])));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="conditions"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-full max-w-md bg-sheet text-ink backdrop:bg-ink/50 max-sm:mb-0 max-sm:max-w-none"
    >
      <form onSubmit={apply} className="px-5 pt-4 pb-3">
        <h2 id="conditions" className="font-notes text-lg">
          Change the island
        </h2>
        {FIELDS.map(({ name, label, unit, step, help }) => {
          const { min, max, normal } = CONDITION_LIMITS[name];
          const change = (value: string) => setDrafts({ ...drafts, [name]: value });
          return (
            <fieldset key={name} className="mt-4">
              <legend className="font-bold">{label}</legend>
              <p id={`${name}-help`} className="text-ink-soft">
                {help} Normal is {normal}.
              </p>
              <div className="flex items-center gap-x-3">
                <input
                  type="range"
                  aria-label={label}
                  aria-describedby={`${name}-help`}
                  aria-valuetext={`${drafts[name]} ${unit}`.trim()}
                  min={min}
                  max={max}
                  step={step}
                  value={Number(drafts[name])}
                  onChange={(event) => change(event.currentTarget.value)}
                  className="h-11 min-w-0 grow accent-iron"
                />
                <input
                  type="number"
                  aria-label={`${label}, typed`}
                  required
                  min={min}
                  max={max}
                  step={step}
                  value={drafts[name]}
                  onChange={(event) => change(event.currentTarget.value)}
                  className="h-11 w-18 border border-ink-soft bg-sheet px-2 text-right"
                />
                <span className="w-14 text-sm text-ink-soft">{unit}</span>
              </div>
            </fieldset>
          );
        })}
        <div className="mt-5 flex items-center gap-x-5">
          <button type="submit" className="min-h-11 bg-iron px-4 text-sheet">
            Change it
          </button>
          <button type="button" onClick={onClose} className="min-h-11 text-tide">
            Cancel
          </button>
        </div>
        <div className="mt-3 border-t border-line pt-1">
          <button type="button" onClick={onRestart} className="min-h-11 text-iron">
            Start again from season 1
          </button>
        </div>
      </form>
    </dialog>
  );
}
