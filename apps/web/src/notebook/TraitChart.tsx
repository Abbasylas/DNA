import type { Creature } from '@organism/engine';
import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useState } from 'react';
import { TRAIT_SCALE, TRAIT_TEXT, traitValue, type Trait } from '../island/traits.ts';
import type { SeasonRecord } from '../island/world-player.ts';
import { Bars } from './bars.tsx';
import { baselineOf } from './changes.ts';
import { capitalize, count } from './notes.ts';
import { binsOf, shownRange, type Bin } from './trait-bins.ts';
import { useWidth } from './use-width.ts';

const TOP = 10;
/** Room for the numbers below the axis. */
const AXIS = 24;

interface Props {
  readonly history: readonly SeasonRecord[];
  readonly trait: Trait;
  readonly selected: Creature | null;
  /** Lower, for when several charts stand below each other. */
  readonly small?: boolean;
  readonly legend?: boolean;
}

/** How a trait is spread over everyone alive, compared with an earlier season. */
export function TraitChart({ history, trait, selected, small = false, legend = true }: Props) {
  const bottom = small ? 62 : 100;
  const fullHeight = bottom + AXIS;
  const [ref, width] = useWidth<HTMLDivElement>();
  const [pointed, setPointed] = useState<number | null>(null);
  const now = history.at(-1);
  const stats = now?.traits?.[trait];
  if (!now || !stats) return null;

  const { format, short, gene } = TRAIT_SCALE[trait];
  const range = shownRange(history, trait);
  const bins = binsOf(stats, trait, range);
  const baseline = baselineOf(history);
  // Hunger goes up and down by itself, so comparing single seasons would mislead.
  const first = gene && baseline.record !== now ? baseline.record?.traits?.[trait] : undefined;
  const firstBins = first ? binsOf(first, trait, range) : [];
  const tallest = Math.max(...bins.map(({ share }) => share), ...firstBins.map(({ share }) => share));

  const x = scaleLinear(range, [0, width]);
  const height = scaleLinear([0, tallest], [0, bottom - TOP]);
  // Leaves out the empty ends, but still comes down to the axis.
  const outline = line<Bin>()
    .defined((_, index) => firstBins.slice(Math.max(0, index - 1), index + 2).some(({ creatures }) => creatures > 0))
    .x(({ from, to }) => x((from + to) / 2))
    .y(({ share }) => bottom - height(share));
  const ticks = x.ticks(5).filter((tick) => x(tick) > 14 && x(tick) < width - 14);
  const selectedX = selected ? x(traitValue(selected, trait)) : null;
  const pointedBin = pointed === null ? undefined : bins[pointed];

  return (
    <figure>
      <figcaption>
        <p className="flex flex-wrap justify-between gap-x-4">
          <span>{TRAIT_TEXT[trait].name}, all creatures</span>
          <span className="text-ink-soft">
            {pointedBin
              ? `${format(pointedBin.from)} to ${format(pointedBin.to)}: ${count(pointedBin.creatures, 'creature')}`
              : `Average ${format(stats.average)}`}
          </span>
        </p>
        <p className={`flex flex-wrap gap-x-4 text-sm text-ink-soft ${legend ? '' : 'hidden'}`}>
          <span>
            <span className="mr-1.5 inline-block size-2.5 bg-tide" />
            Now
          </span>
          {first && (
            <span>
              <span className="mr-1.5 inline-block w-5 border-t-2 border-dashed border-ink-soft align-middle" />
              {capitalize(baseline.name.replace(/^in /, ''))}
            </span>
          )}
          {selected && (
            <span>
              <span className="mr-1.5 inline-block size-2.5 rounded-full bg-ink" />
              Creature {selected.id}
            </span>
          )}
        </p>
      </figcaption>
      <div ref={ref} style={{ height: fullHeight }}>
        {width > 0 && (
          <svg
            width={width}
            height={fullHeight}
            role="img"
            aria-label={`${TRAIT_TEXT[trait].name} of ${count(now.creatures, 'creature')}. The average is ${format(stats.average)}, and most are between ${format(stats.average - stats.spread)} and ${format(stats.average + stats.spread)}.`}
            onPointerMove={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              const value = x.invert(event.clientX - box.left);
              const index = bins.findIndex(({ from, to }) => value >= from && value < to);
              setPointed(index === -1 ? null : index);
            }}
            onPointerLeave={() => setPointed(null)}
          >
            <Bars bins={bins} x={x} height={height} bottom={bottom} />
            {first && (
              <path
                d={outline(firstBins) ?? ''}
                className="fill-none stroke-ink-soft"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            )}
            {selectedX !== null && (
              <g>
                <line x1={selectedX} x2={selectedX} y1={TOP} y2={bottom} className="stroke-sheet" strokeWidth={4} />
                <line x1={selectedX} x2={selectedX} y1={TOP} y2={bottom} className="stroke-ink" strokeWidth={1.5} />
                <circle cx={selectedX} cy={TOP} r={5} className="fill-ink stroke-sheet" strokeWidth={2} />
              </g>
            )}
            <line x1={0} x2={width} y1={bottom + 0.5} y2={bottom + 0.5} className="stroke-line" />
            {ticks.map((tick) => (
              <text key={tick} x={x(tick)} y={fullHeight - 6} textAnchor="middle" className="fill-ink-soft text-sm">
                {short(tick)}
              </text>
            ))}
          </svg>
        )}
      </div>
    </figure>
  );
}
