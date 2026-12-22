import { Choice } from '../island/Choice.tsx';

export const SPEEDS = [1, 4, 8] as const;
export type Speed = (typeof SPEEDS)[number];
const SKIP = 10;

interface Props {
  readonly playing: boolean;
  readonly speed: Speed;
  readonly onPlaying: (playing: boolean) => void;
  readonly onSpeed: (speed: Speed) => void;
  readonly onNext: () => void;
  readonly onSkip: (seasons: number) => void;
  /** Not possible once nobody is left. */
  readonly onChange: (() => void) | null;
}

/** Stays at the bottom of the screen, so that time can be stopped from anywhere on the page. */
export function PlaybackBar({ playing, speed, onPlaying, onSpeed, onNext, onSkip, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label="Time"
      className="sticky bottom-0 flex items-center gap-x-6 border-t border-line bg-sheet px-4 whitespace-nowrap max-sm:justify-between max-sm:gap-x-1 max-sm:px-2"
    >
      <button type="button" onClick={() => onPlaying(!playing)} className="min-h-11 min-w-12 text-left text-tide">
        {playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" onClick={onNext} className="min-h-11 min-w-11 text-tide">
        Next<span className="max-sm:sr-only"> season</span>
      </button>
      <button type="button" onClick={() => onSkip(SKIP)} className="min-h-11 text-tide">
        Skip {SKIP}
        <span className="max-sm:sr-only"> seasons</span>
      </button>
      <div className="shrink-0">
        <Choice
          legend="Playback"
          name="playback"
          options={SPEEDS.map((value) => ({ value, label: `${value}×` }))}
          value={speed}
          onChange={onSpeed}
        />
      </div>
      {/* On phones this button is next to the island, because there is no room here. */}
      {onChange && (
        <button type="button" onClick={onChange} className="ml-auto min-h-11 text-iron max-sm:hidden">
          Change the island
        </button>
      )}
    </div>
  );
}
