interface Props<Value extends string | number> {
  readonly legend: string;
  readonly name: string;
  readonly options: readonly { value: Value; label: string }[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}

/** A row of options of which exactly one is chosen. Arrow keys move between them. */
export function Choice<Value extends string | number>({ legend, name, options, value, onChange }: Props<Value>) {
  return (
    <fieldset className="flex flex-wrap items-center gap-x-1 max-sm:gap-x-0">
      <legend className="float-left mr-2 text-ink-soft max-sm:sr-only">{legend}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="flex min-h-11 min-w-11 items-center justify-center px-2 max-sm:px-1.5 text-tide has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:-outline-offset-2 has-focus-visible:outline-tide"
        >
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="peer sr-only"
          />
          <span className="border-b-2 border-transparent peer-checked:border-ink">{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
