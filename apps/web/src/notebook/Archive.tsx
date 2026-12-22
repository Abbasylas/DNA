import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useState, type RefObject } from 'react';
import { TRAIT_SCALE, TRAIT_TEXT, type Trait } from '../island/traits.ts';
import type { SeasonRecord } from '../island/world-player.ts';
import { Bars } from './bars.tsx';
import { BodyScale } from './BodyScale.tsx';
import { count, describeTrait } from './notes.ts';
import { archiveSeasons, binsOf, shownRange } from './trait-bins.ts';
import { useWidth } from './use-width.ts';

const TOP = 24;
const AXIS = 28;

interface Props {
  readonly history: readonly SeasonRecord[];
  readonly trait: Trait;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly onClose: () => void;
}

/** One row per season, on the same scale, so that a shift of the whole population shows. */
export function Archive({ history, trait, headingRef, onClose }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [pointed, setPointed] = useState<string | null>(null);
  const { format, short } = TRAIT_SCALE[trait];
  const range = shownRange(history, trait);
  const rows = archiveSeasons(history.length).flatMap((season) => {
    const record = history[season - 1];
    const stats = record?.traits?.[trait];
    return record && stats ? [{ season, stats, bins: binsOf(stats, trait, range) }] : [];
  });

  const narrow = width < 480;
  const rowHeight = narrow ? 44 : 52;
  const left = 40;
  const right = trait === 'hunger' ? 76 : 64;
  // Leaves room for half a body at both ends.
  const x = scaleLinear(range, [left + 12, Math.max(left + 13, width - right - 12)]);
  const tallest = Math.max(0.01, ...rows.flatMap(({ bins }) => bins.map(({ share }) => share)));
  const height = scaleLinear([0, tallest], [0, rowHeight - 8]);
  const bottomOf = (row: number) => TOP + (row + 1) * rowHeight;
  const chartHeight = TOP + rows.length * rowHeight + AXIS;
  const averages = line<(typeof rows)[number]>()
    .x(({ stats }) => x(stats.average))
    .y((_, index) => bottomOf(index));
  const path = averages(rows) ?? '';
  const { name } = TRAIT_TEXT[trait];

  return (
    <section aria-labelledby="archive" className="border-t border-line px-4 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="archive" ref={headingRef} tabIndex={-1} className="font-notes text-lg">
          {name}, season by season
        </h2>
        <button type="button" onClick={onClose} className="min-h-11 text-tide">
          Back to the island
        </button>
      </div>
      <p className="max-w-prose font-notes">{describeTrait(history, trait)}</p>
      <p className="mt-2 flex min-h-12 flex-wrap items-center gap-x-4 text-ink-soft">
        {pointed ?? (
          <>
            <span>
              <span className="mr-1.5 inline-block size-2.5 bg-tide" />
              Share of all creatures
            </span>
            <span>
              <span className="mr-1.5 inline-block size-2.5 rounded-full bg-ink" />
              Average
            </span>
          </>
        )}
      </p>
      <div ref={ref} className="max-w-4xl" style={{ minHeight: chartHeight + 48 }}>
        {width > 0 && (
          <>
            <svg
              width={width}
              height={chartHeight}
              role="img"
              aria-label={`${name} in ${count(rows.length, 'season')}. Averages: ${rows.map(({ season, stats }) => `season ${season}, ${format(stats.average)}`).join('; ')}.`}
              onPointerMove={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                const row = rows[Math.floor((event.clientY - box.top - TOP) / rowHeight)];
                const value = x.invert(event.clientX - box.left);
                const bin = row?.bins.find(({ from, to }) => value >= from && value < to);
                setPointed(
                  row && bin
                    ? `Season ${row.season}, ${format(bin.from)} to ${format(bin.to)}: ${count(bin.creatures, 'creature')}, ${(bin.share * 100).toFixed(0)}%`
                    : null,
                );
              }}
              onPointerLeave={() => setPointed(null)}
            >
              <text x={0} y={14} className="fill-ink-soft text-sm">
                Season
              </text>
              <text x={width} y={14} textAnchor="end" className="fill-ink-soft text-sm">
                Average
              </text>
              {rows.map(({ season, stats, bins }, index) => (
                <g key={season}>
                  <line
                    x1={left}
                    x2={width - right}
                    y1={bottomOf(index) + 0.5}
                    y2={bottomOf(index) + 0.5}
                    className="stroke-line"
                  />
                  <text x={0} y={bottomOf(index)} className="fill-ink text-sm">
                    {season}
                  </text>
                  <Bars bins={bins} x={x} height={height} bottom={bottomOf(index)} />
                  <text x={width} y={bottomOf(index)} textAnchor="end" className="fill-ink text-sm">
                    {format(stats.average)}
                  </text>
                </g>
              ))}
              <path d={path} className="fill-none stroke-sheet" strokeWidth={5} />
              <path d={path} className="fill-none stroke-ink" strokeWidth={1.5} />
              {rows.map(({ season, stats }, index) => (
                <circle
                  key={season}
                  cx={x(stats.average)}
                  cy={bottomOf(index)}
                  r={5}
                  className="fill-ink stroke-sheet"
                  strokeWidth={2}
                />
              ))}
              {x.ticks(narrow ? 4 : 8).map((tick) => (
                <text key={tick} x={x(tick)} y={chartHeight - 8} textAnchor="middle" className="fill-ink-soft text-sm">
                  {short(tick)}
                </text>
              ))}
            </svg>
            <BodyScale trait={trait} x={x} />
          </>
        )}
      </div>
    </section>
  );
}
