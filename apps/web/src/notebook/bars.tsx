import type { ScaleLinear } from 'd3-scale';
import type { Bin } from './trait-bins.ts';

/** The columns of a histogram: side by side, with a rounded top. The bottom of the drawing is at `bottom`. */
export function Bars({
  bins,
  x,
  height,
  bottom,
}: {
  bins: readonly Bin[];
  x: ScaleLinear<number, number>;
  /** From a share of the population to pixels. */
  height: (share: number) => number;
  bottom: number;
}) {
  const path = bins
    .filter(({ creatures }) => creatures > 0)
    .map(({ from, to, share }) => {
      const slot = x(to) - x(from);
      const width = slot - (slot < 8 ? 1 : 2);
      const left = x(from) + (slot - width) / 2;
      // Even a single creature stays visible.
      const tall = Math.max(1.5, height(share));
      const round = Math.min(4, width / 2, tall);
      return (
        `M${left} ${bottom}v${round - tall}q0 ${-round} ${round} ${-round}` +
        `h${width - 2 * round}q${round} 0 ${round} ${round}v${tall - round}z`
      );
    })
    .join('');
  return <path d={path} className="fill-tide" />;
}
