'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Choice } from '../island/Choice.tsx';
import { IslandCanvas } from '../island/IslandCanvas.tsx';
import { TraitKey } from '../island/TraitKey.tsx';
import { TRAIT_TEXT, TRAITS, type Trait } from '../island/traits.ts';
import { usePlayback } from '../island/use-playback.ts';
import { WorldPlayer } from '../island/world-player.ts';
import { Archive } from './Archive.tsx';
import { CreatureNotes } from './CreatureNotes.tsx';
import { count, describeSeason, describeTrait } from './notes.ts';
import { PlaybackBar, type Speed } from './PlaybackBar.tsx';
import { SeasonTable } from './SeasonTable.tsx';
import { Timeline } from './Timeline.tsx';
import { TraitChart } from './TraitChart.tsx';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

type Focus = 'archive' | 'archive button' | 'creature';

export function Notebook() {
  // The same seed gives the same world, so the server and the browser agree on every number.
  const [player] = useState(() => new WorldPlayer({ seed: 1 }));
  const [history, setHistory] = useState(() => player.history);
  const [selected, setSelected] = useState<number | null>(null);
  const [life, setLife] = useState(() => (selected === null ? null : player.life(selected)));
  const [chosenPlaying, setPlaying] = useState<boolean | null>(null);
  const [speed, setSpeed] = useState<Speed>(1);
  const [trait, setTrait] = useState<Trait>('warmth');
  const [whole, setWhole] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  // Runs by itself at first, unless the user prefers less motion.
  const playing = chosenPlaying ?? !reducedMotion;

  const archiveRef = useRef<HTMLHeadingElement>(null);
  const archiveButtonRef = useRef<HTMLButtonElement>(null);
  const creatureRef = useRef<HTMLHeadingElement>(null);
  const [focus, setFocus] = useState<{ on: Focus } | null>(null);
  useEffect(() => {
    if (focus?.on === 'archive') archiveRef.current?.focus();
    if (focus?.on === 'archive button') archiveButtonRef.current?.focus();
    if (focus?.on === 'creature') creatureRef.current?.focus();
  }, [focus]);

  const select = (id: number | null) => {
    setSelected(id);
    setLife(id === null ? null : player.life(id));
  };
  const refresh = useCallback(() => {
    setHistory(player.history);
    setLife(selected === null ? null : player.life(selected));
  }, [player, selected]);
  const { diedIn } = life ?? { diedIn: null };
  const onFrame = useCallback(
    (newSeason: boolean) => {
      // Tells the notes about a death in the moment it is seen.
      const died = selected !== null && diedIn === null && player.life(selected)?.diedIn !== null;
      if (newSeason || died) refresh();
    },
    [player, selected, diedIn, refresh],
  );
  usePlayback(player, { playing, speed, onFrame });

  const now = history.at(-1);
  if (!now) return null;
  const { creatures: everyone } = player.film;
  const current = selected === null ? null : (everyone[player.placeOf(selected)] ?? null);
  const traitChoice = (
    <Choice
      legend="Look at"
      name="trait"
      options={TRAITS.map((value) => ({ value, label: TRAIT_TEXT[value].name }))}
      value={trait}
      onChange={setTrait}
    />
  );

  const timeline = <Timeline history={history} />;

  return (
    <div className="border border-line bg-sheet">
      <p className="flex justify-between gap-x-2 px-4 py-2 whitespace-nowrap max-sm:text-sm">
        <span>Island 1, {now.temperature} °C</span>
        <span>{count(now.creatures, 'creature')}</span>
        <span>Season {now.season}</span>
      </p>

      {archiveOpen ? (
        <>
          <div className="border-t border-line px-4">{traitChoice}</div>
          <Archive
            history={history}
            trait={trait}
            headingRef={archiveRef}
            onClose={() => {
              setArchiveOpen(false);
              setFocus({ on: 'archive button' });
            }}
          />
        </>
      ) : (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div>
            <section aria-label="Island 1">
              {/* The key below must stay in sight, so the island takes only the height that is left. */}
              <div className="relative h-[clamp(14rem,calc(100dvh-27rem),36rem)] sm:h-[clamp(16rem,calc(100dvh-22rem),40rem)]">
                <IslandCanvas
                  player={player}
                  playing={playing}
                  trait={trait}
                  whole={whole}
                  season={now.season}
                  selected={selected}
                  still={reducedMotion}
                  onSelect={select}
                  onOpen={() => setFocus({ on: 'creature' })}
                  label={`Island with ${count(now.creatures, 'creature')}. Use the arrow keys to select one, Enter to read about it and Escape to let it go.`}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between px-4">
                {traitChoice}
                <button type="button" onClick={() => setWhole(!whole)} className="min-h-11 text-tide">
                  {whole ? 'Go closer' : 'See whole island'}
                </button>
                {/* On narrow screens the notes are further down, out of sight. */}
                {selected !== null && (
                  <button
                    type="button"
                    onClick={() => setFocus({ on: 'creature' })}
                    className="min-h-11 text-tide lg:hidden"
                  >
                    About creature {selected}
                  </button>
                )}
              </div>
              <TraitKey trait={trait} />
              <p className="px-4 py-3 font-notes">{TRAIT_TEXT[trait].explanation}</p>
            </section>
            {timeline}
          </div>

          <section
            aria-labelledby="notes"
            className="flex flex-col gap-y-4 border-line px-4 py-3 max-lg:border-t sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:gap-x-8 lg:border-l"
          >
            <div className="col-span-full">
              <h2 id="notes" className="font-notes text-lg">
                Field notes
              </h2>
              {/* At higher speed, a screen reader couldn't keep up. */}
              <p aria-live={speed === 1 ? 'polite' : 'off'} className="mt-1 font-notes lg:min-h-18">
                {describeSeason(history)}
              </p>
            </div>
            <div className="border-t border-line pt-3">
              <TraitChart history={history} trait={trait} selected={life?.creature ?? null} />
              <p className="mt-2 font-notes">{describeTrait(history, trait)}</p>
              <button
                ref={archiveButtonRef}
                type="button"
                onClick={() => {
                  setArchiveOpen(true);
                  setFocus({ on: 'archive' });
                }}
                className="min-h-11 text-tide"
              >
                Compare the seasons
              </button>
            </div>
            <div className="border-t border-line pt-2">
              {life ? (
                <CreatureNotes
                  life={life}
                  current={current}
                  everyone={everyone}
                  temperature={now.temperature}
                  season={now.season}
                  headingRef={creatureRef}
                  onSelect={select}
                  onOpenParent={(id) => {
                    select(id);
                    setFocus({ on: 'creature' });
                  }}
                />
              ) : (
                <p className="pt-2 text-ink-soft">
                  Select a creature on the island to follow its life.
                  <span className="pointer-coarse:hidden">
                    {' '}
                    With the keyboard, move to the island and press an arrow key.
                  </span>
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {archiveOpen && timeline}
      <SeasonTable history={history} trait={trait} />
      <PlaybackBar
        playing={playing}
        speed={speed}
        onPlaying={setPlaying}
        onSpeed={setSpeed}
        onNext={() => {
          player.skip(1);
          setPlaying(false);
          refresh();
        }}
        onSkip={(seasons) => {
          player.skip(seasons);
          refresh();
        }}
      />
      <p role="status" className="sr-only">
        {selected === null ? '' : `Creature ${selected} selected.`}
      </p>
    </div>
  );
}
