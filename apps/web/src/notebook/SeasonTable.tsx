import { useState } from 'react';
import { TRAIT_SCALE, TRAIT_TEXT, type Trait } from '../island/traits.ts';
import type { SeasonRecord } from '../island/world-player.ts';

/** The numbers behind the charts. */
export function SeasonTable({ history, shown }: { history: readonly SeasonRecord[]; shown: readonly Trait[] }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="border-t border-line px-4" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-11 w-fit cursor-pointer items-center text-tide">
        {open ? 'Hide the numbers' : 'Show the numbers'}
      </summary>
      {open && (
        <div role="region" aria-label="Numbers for every season" tabIndex={0} className="mb-4 max-h-72 overflow-auto">
          <table className="w-full max-w-2xl text-right">
            <thead className="sticky top-0 bg-sheet text-ink-soft">
              <tr>
                {['Season', 'Creatures', 'Born', 'Died', ...shown.map((trait) => TRAIT_TEXT[trait].name)].map(
                  (title) => (
                    <th key={title} scope="col" className="py-1 pl-2 font-normal first:pl-0 first:text-left">
                      {title}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {history.toReversed().map(({ season, creatures, born, died, traits }) => (
                <tr key={season} className="border-t border-line">
                  <th scope="row" className="py-1 text-left font-normal">
                    {season}
                  </th>
                  <td>{creatures}</td>
                  <td>{born}</td>
                  <td>{died}</td>
                  {shown.map((trait) => (
                    <td key={trait} className="pl-2 whitespace-nowrap">
                      {traits ? TRAIT_SCALE[trait].format(traits[trait].average) : ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="py-2 text-ink-soft">
            Born and died count what happened just before each season.
            {shown.length > 0 && ' Traits are averages.'}
          </p>
        </div>
      )}
    </details>
  );
}
