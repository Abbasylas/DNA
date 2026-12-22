'use client';

import type { Conditions } from '@organism/engine';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IslandCanvas } from '../island/IslandCanvas.tsx';
import { TraitFilter } from '../island/TraitFilter.tsx';
import { TraitKeys } from '../island/TraitKey.tsx';
import { explainTraits, TRAITS, type Trait } from '../island/traits.ts';
import { usePlayback } from '../island/use-playback.ts';
import { WorldPlayer } from '../island/world-player.ts';
import { Archive } from './Archive.tsx';
import { latestChanges, nameChange } from './changes.ts';
import { ConditionsPanel } from './ConditionsPanel.tsx';
import { CreatureNotes } from './CreatureNotes.tsx';
import {
  FIRST_EXPERIMENT,
  nextStep,
  SEASONS_TO_SEE,
  seasonsSince,
  tellStory,
  traitToWatch,
  type Step,
} from './guide.ts';
import { count, describeTrait, keepUnits } from './notes.ts';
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

/** Time that passes quickly by itself, up to the start of a season. */
interface Rush {
  readonly until: number;
  readonly speed: number;
  /** So fast that moving creatures would only flicker. Shows one picture per season instead. */
  readonly still: boolean;
}

const newWorld = () => new WorldPlayer({ seed: 1 });

type Focus = 'archive' | 'archive button' | 'creature';

export function Notebook() {
  // The same seed gives the same world, so the server and the browser agree on every number.
  const [player, setPlayer] = useState(newWorld);
  const [history, setHistory] = useState(() => player.history);
  const [selected, setSelected] = useState<number | null>(null);
  const [life, setLife] = useState(() => (selected === null ? null : player.life(selected)));
  const [chosenPlaying, setPlaying] = useState<boolean | null>(null);
  const [speed, setSpeed] = useState<Speed>(1);
  /** Starts calm, with a single trait. The user can show any of them, or all at once. */
  const [shown, setShown] = useState<readonly Trait[]>(['warmth']);
  const [whole, setWhole] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [chosenRush, setRush] = useState<Rush | null>(null);
  /** The season of the change whose result the user has looked at. */
  const [seen, setSeen] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();
  // Runs by itself at first, unless the user prefers less motion.
  const extinct = history.at(-1)?.creatures === 0;
  const rush = extinct ? null : chosenRush;
  const playing = !extinct && (rush !== null || (chosenPlaying ?? !reducedMotion));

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
      if (newSeason && rush && player.history.length >= rush.until) setRush(null);
    },
    [player, selected, diedIn, refresh, rush],
  );
  usePlayback(player, { playing, speed: rush?.speed ?? speed, onFrame });

  const now = history.at(-1);
  if (!now) return null;
  const changes = latestChanges(history);
  const [change] = changes;
  const step = nextStep(history, seen);

  /** Lets time pass quickly, or jumps straight there if the user prefers less motion. */
  const hurryTo = (season: number, how: Omit<Rush, 'until'>) => {
    if (reducedMotion) {
      player.skip(season - now.season);
      refresh();
    } else {
      setRush({ until: season, ...how });
    }
  };
  const changeIsland = (conditions: Partial<Conditions>) => {
    if (Object.keys(conditions).length === 0) return;
    player.change(conditions);
    // The next step is in the notes, next to the island.
    setArchiveOpen(false);
    // Changes begin with the next season, so we don't let the user wait for it.
    hurryTo(now.season + 1, { speed: 8, still: false });
  };
  const restart = () => {
    const world = newWorld();
    setPlayer(world);
    setHistory(world.history);
    select(null);
    setSeen(null);
    setRush(null);
    setArchiveOpen(false);
  };
  /** Adds the trait that a step is about, and leaves the user's own choice as it is. */
  const alsoShow = (trait: Trait | null) => {
    if (trait) setShown(TRAITS.filter((each) => each === trait || shown.includes(each)));
  };
  const openArchive = () => {
    if (step === 'look' && change) {
      setSeen(change.season);
      alsoShow(traitToWatch(change));
    }
    setArchiveOpen(true);
    setFocus({ on: 'archive' });
  };

  const waited = change ? seasonsSince(history, change) : 0;
  const steps: Readonly<Record<Step, { label: string; run: () => void }>> = {
    cool: {
      label: `Make it ${-FIRST_EXPERIMENT} °C colder`,
      run: () => {
        alsoShow('warmth');
        changeIsland({ temperature: now.conditions.temperature + FIRST_EXPERIMENT });
      },
    },
    wait: {
      label: waited === 0 ? `Let ${SEASONS_TO_SEE} seasons pass` : `Let ${SEASONS_TO_SEE - waited} more pass`,
      run: () => hurryTo(now.season + SEASONS_TO_SEE - waited, { speed: 20, still: true }),
    },
    look: { label: 'See how they shifted', run: openArchive },
    try: { label: 'Try your own change', run: () => setPanelOpen(true) },
    restart: { label: 'Start again', run: restart },
  };
  // While time rushes by, the same button stops it. It stays in place, so that it keeps the focus.
  const suggestion = rush ? { label: 'Stop here', run: () => setRush(null) } : steps[step];
  const story =
    rush?.still && change
      ? `Season ${waited} of ${SEASONS_TO_SEE} after the change. Watch the chart.`
      : tellStory(history);

  const { creatures: everyone } = player.film;
  const current = selected === null ? null : (everyone[player.placeOf(selected)] ?? null);
  const [only] = shown.length === 1 ? shown : [];
  // When the notes above explain this very trait, saying it twice would only be noise.
  const told = change !== undefined && waited >= SEASONS_TO_SEE && only === traitToWatch(change);
  const traitFilter = <TraitFilter shown={shown} onChange={setShown} />;

  const timeline = <Timeline history={history} />;

  return (
    <div className="border border-line bg-sheet">
      <p className="flex justify-between gap-x-2 px-4 py-2 whitespace-nowrap max-sm:text-sm">
        <span>
          Island 1,{' '}
          {change?.name === 'temperature' ? (
            <span className="text-iron">
              {now.conditions.temperature} °C
              <span className="max-sm:hidden">
                , {nameChange(change)} since season {change.season}
              </span>
            </span>
          ) : (
            `${now.conditions.temperature} °C`
          )}
        </span>
        <span>{count(now.creatures, 'creature')}</span>
        <span>Season {now.season}</span>
      </p>

      {archiveOpen ? (
        <>
          <div className="border-t border-line px-4">{traitFilter}</div>
          <Archive
            history={history}
            shown={shown}
            headingRef={archiveRef}
            onClose={() => {
              setArchiveOpen(false);
              setFocus({ on: 'archive button' });
            }}
          />
        </>
      ) : (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:grid-rows-[auto_1fr]">
          <section aria-labelledby="notes" className="border-line px-4 pt-1 pb-3 lg:col-start-2 lg:border-l lg:pt-3">
            <h2 id="notes" className="font-notes text-lg">
              Field notes
            </h2>
            {/* At higher speed, a screen reader couldn't keep up. */}
            <p
              aria-live={speed === 1 && !rush ? 'polite' : 'off'}
              className="mt-1 mb-3 min-h-24 max-w-prose font-notes sm:min-h-18 lg:min-h-36"
            >
              {keepUnits(story)}
            </p>
            <button type="button" onClick={suggestion.run} className="min-h-11 bg-iron px-4 text-sheet">
              {suggestion.label}
            </button>
          </section>

          <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <section aria-label="Island 1">
              {/* The key below must stay in sight, so the island takes only the height that is left. */}
              <div className="relative h-[clamp(12rem,calc(100dvh-36rem),36rem)] sm:h-[clamp(16rem,calc(100dvh-31rem),40rem)] lg:h-[clamp(16rem,calc(100dvh-22rem),40rem)]">
                <IslandCanvas
                  player={player}
                  playing={playing}
                  shown={shown}
                  whole={whole}
                  season={now.season}
                  selected={selected}
                  still={reducedMotion || rush?.still === true}
                  onSelect={select}
                  onOpen={() => setFocus({ on: 'creature' })}
                  label={`Island with ${count(now.creatures, 'creature')}. Use the arrow keys to select one, Enter to read about it and Escape to let it go.`}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between px-4">
                {traitFilter}
                <button type="button" onClick={() => setWhole(!whole)} className="min-h-11 text-tide">
                  {whole ? 'Go closer' : 'See whole island'}
                </button>
                {!extinct && (
                  <button type="button" onClick={() => setPanelOpen(true)} className="min-h-11 text-iron sm:hidden">
                    Change the island
                  </button>
                )}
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
              <TraitKeys shown={shown} />
              <p className="px-4 py-3 font-notes">{explainTraits(shown)}</p>
            </section>
            {timeline}
          </div>

          <section
            aria-label="Traits and creatures"
            className="flex flex-col gap-y-4 border-line px-4 pb-3 max-lg:border-t max-lg:pt-3 lg:col-start-2 sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:gap-x-8 lg:border-l"
          >
            <div className={`border-line lg:border-t lg:pt-3 ${only ? '' : 'col-span-full'}`}>
              <div className={`grid gap-x-8 gap-y-3 ${only ? '' : 'sm:max-lg:grid-cols-2'}`}>
                {shown.map((trait, index) => (
                  <TraitChart
                    key={trait}
                    history={history}
                    trait={trait}
                    selected={life?.creature ?? null}
                    small={!only}
                    legend={index === 0}
                  />
                ))}
              </div>
              {only && !told && <p className="mt-2 font-notes">{keepUnits(describeTrait(history, only))}</p>}
              <button ref={archiveButtonRef} type="button" onClick={openArchive} className="min-h-11 text-tide">
                Compare the seasons
              </button>
            </div>
            <div
              className={`border-t border-line pt-2 ${only ? 'sm:max-lg:border-t-0 sm:max-lg:pt-0' : 'col-span-full'}`}
            >
              {life ? (
                <CreatureNotes
                  life={life}
                  current={current}
                  everyone={everyone}
                  temperature={now.conditions.temperature}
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
      <SeasonTable history={history} shown={shown} />
      <PlaybackBar
        playing={playing}
        speed={speed}
        onPlaying={(play) => {
          setRush(null);
          setPlaying(play);
        }}
        onSpeed={setSpeed}
        onNext={() => {
          setRush(null);
          player.skip(1);
          setPlaying(false);
          refresh();
        }}
        onSkip={(seasons) => {
          setRush(null);
          player.skip(seasons);
          refresh();
        }}
        onChange={extinct ? null : () => setPanelOpen(true)}
      />
      {panelOpen && (
        <ConditionsPanel
          conditions={player.conditions}
          onClose={() => setPanelOpen(false)}
          onApply={(conditions) => {
            setPanelOpen(false);
            changeIsland(conditions);
          }}
          onRestart={() => {
            setPanelOpen(false);
            restart();
          }}
        />
      )}
      <p role="status" className="sr-only">
        {selected === null ? '' : `Creature ${selected} selected.`}
      </p>
    </div>
  );
}
