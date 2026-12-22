import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useState, type PointerEvent } from 'react';
import type { SeasonRecord } from '../island/world-player.ts';
import { changesIn, nameChange } from './changes.ts';
import { count } from './notes.ts';
import { useWidth } from './use-width.ts';

const HEIGHT = 118;
const TOP = 24;
const BOTTOM = 94;
/** Room for the name of a change. */
const LABEL_WIDTH = 96;
const LEFT = 36;
const RIGHT = 44;

/** How many creatures there were in every season. Point at a season, or use the arrow keys, to read it. */
export function Timeline({ history }: { history: readonly SeasonRecord[] }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [chosen, setChosen] = useState<number | null>(null);
  const current = history.length;
  const shown = history[Math.min(current, chosen ?? current) - 1];
  if (!shown) return null;

  const x = scaleLinear([1, Math.max(24, current)], [LEFT, Math.max(LEFT + 1, width - RIGHT)]);
  const most = Math.max(...history.map(({ creatures }) => creatures));
  const y = scaleLinear([0, Math.max(100, most)], [BOTTOM, TOP]).nice(2);
  const path = line<SeasonRecord>()
    .x(({ season }) => x(season))
    .y(({ creatures }) => y(creatures));
  const seasonTicks = [1, ...x.ticks(6)].filter((tick, index) => Number.isInteger(tick) && (index === 0 || tick > 2));

  const changes = changesIn(history);
  // Names only the changes that have enough room before the next one.
  const named = changes.filter((change, index) => {
    const next = changes[index + 1];
    return !next || x(next.season) - x(change.season) > LABEL_WIDTH;
  });

  // Choosing the current season means following along again.
  const choose = (season: number) => {
    const inside = Math.min(current, Math.max(1, Math.round(season)));
    setChosen(inside === current ? null : inside);
  };
  const point = (event: PointerEvent<HTMLInputElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    choose(x.invert(event.clientX - box.left));
  };

  const born =
    shown.season === 1
      ? ''
      : `, ${shown.born} of them newborn. ${count(shown.died, 'creature')} died the season before`;
  const began = changes
    .filter(({ season }) => season === shown.season)
    .map((change) => ` Since this season: ${nameChange(change)}.`);
  const reading = `Season ${shown.season}: ${count(shown.creatures, 'creature')}${born}.${began.join('')}`;

  return (
    <section aria-labelledby="timeline" className="border-t border-line px-4 pt-2">
      <div className="flex flex-wrap items-baseline gap-x-4 max-sm:min-h-18">
        <h2 id="timeline" className="font-notes text-lg">
          Creatures
        </h2>
        <p className="text-ink-soft">{reading}</p>
      </div>
      <div
        ref={ref}
        style={{ height: HEIGHT }}
        className="relative has-focus-visible:outline-3 has-focus-visible:outline-tide"
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {y.ticks(2).map((tick) => (
              <g key={tick}>
                <line x1={LEFT} x2={width - RIGHT} y1={y(tick)} y2={y(tick)} className="stroke-line" />
                <text x={LEFT - 6} y={y(tick)} dy="0.35em" textAnchor="end" className="fill-ink-soft text-sm">
                  {tick}
                </text>
              </g>
            ))}
            {seasonTicks.map((tick) => (
              <text key={tick} x={x(tick)} y={HEIGHT - 6} textAnchor="middle" className="fill-ink-soft text-sm">
                {tick}
              </text>
            ))}
            {changes.map(({ season, name }) => (
              <line
                key={`${season} ${name}`}
                x1={x(season)}
                x2={x(season)}
                y1={TOP - 6}
                y2={BOTTOM}
                className="stroke-iron"
                strokeWidth={1.5}
              />
            ))}
            {named.map((change) => {
              const fits = x(change.season) + LABEL_WIDTH < width;
              return (
                <text
                  key={`${change.season} ${change.name}`}
                  x={x(change.season) + (fits ? -2 : 2)}
                  y={12}
                  textAnchor={fits ? 'start' : 'end'}
                  className="fill-iron text-sm"
                >
                  {nameChange(change)}
                </text>
              );
            })}
            {chosen !== null && (
              <line x1={x(shown.season)} x2={x(shown.season)} y1={TOP} y2={BOTTOM} className="stroke-ink-soft" />
            )}
            <path
              d={path(history) ?? ''}
              className="fill-none stroke-tide"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle
              cx={x(shown.season)}
              cy={y(shown.creatures)}
              r={5}
              className="fill-tide stroke-sheet"
              strokeWidth={2}
            />
            {chosen === null && (
              <text x={x(shown.season) + 10} y={y(shown.creatures)} dy="0.35em" className="fill-ink text-sm">
                {shown.creatures}
              </text>
            )}
          </svg>
        )}
        {/* A real slider gives us the keyboard, and screen readers read every season aloud. */}
        <input
          type="range"
          aria-label="Season to read"
          aria-valuetext={reading}
          min={1}
          max={current}
          value={shown.season}
          onChange={(event) => choose(event.currentTarget.valueAsNumber)}
          onPointerDown={(event) => {
            event.preventDefault();
            point(event);
          }}
          onPointerMove={point}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setChosen(null);
          }}
          onBlur={() => setChosen(null)}
          className="absolute inset-0 h-full w-full cursor-crosshair touch-pan-y opacity-0"
        />
      </div>
    </section>
  );
}
