'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { Choice } from './Choice.tsx';
import { IslandCanvas } from './IslandCanvas.tsx';
import { TraitKey } from './TraitKey.tsx';
import { TRAIT_TEXT, TRAITS, type Trait } from './traits.ts';
import { WorldPlayer } from './world-player.ts';

const SPEEDS = [1, 4, 8] as const;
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

export function Island() {
  // The same seed gives the same world, so the server and the browser agree on every number.
  const [player] = useState(() => new WorldPlayer({ seed: 1 }));
  const [season, setSeason] = useState(() => describe(player));
  const [chosenPlaying, setPlaying] = useState<boolean | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [trait, setTrait] = useState<Trait>('warmth');
  const [whole, setWhole] = useState(false);
  const reducedMotion = useReducedMotion();
  // Runs by itself at first, unless the user prefers less motion.
  const playing = chosenPlaying ?? !reducedMotion;

  const onSeason = useCallback(() => setSeason(describe(player)), [player]);
  const step = () => {
    player.nextSeason();
    setPlaying(false);
    onSeason();
  };

  return (
    <section aria-label="Island 1" className="border border-line bg-sheet">
      <p className="flex justify-between px-4 py-2">
        <span>Island 1, {season.temperature} °C</span>
        <span>{season.creatures} creatures</span>
        <span>Season {season.number}</span>
      </p>
      <IslandCanvas
        player={player}
        playing={playing}
        speed={speed}
        trait={trait}
        whole={whole}
        season={season.number}
        still={reducedMotion}
        onSeason={onSeason}
        label={`${whole ? 'The whole island' : 'Part of the island'} in season ${season.number}, with ${season.creatures} creatures looking for food. ${TRAIT_TEXT[trait].explanation}`}
      />
      <div className="flex flex-wrap items-center justify-between px-4">
        <Choice
          legend="Look at"
          name="trait"
          options={TRAITS.map((value) => ({ value, label: TRAIT_TEXT[value].name }))}
          value={trait}
          onChange={setTrait}
        />
        <button type="button" onClick={() => setWhole(!whole)} className="min-h-11 text-tide">
          {whole ? 'Go closer' : 'See whole island'}
        </button>
      </div>
      <TraitKey trait={trait} />
      <p className="px-4 pt-3 font-notes">{TRAIT_TEXT[trait].explanation}</p>
      <div className="flex flex-wrap items-center gap-x-6 px-4 pb-1">
        <button type="button" onClick={() => setPlaying(!playing)} className="min-h-11 min-w-12 text-left text-tide">
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" onClick={step} className="min-h-11 text-tide">
          Next season
        </button>
        <Choice
          legend="Playback"
          name="playback"
          options={SPEEDS.map((value) => ({ value, label: `${value}×` }))}
          value={speed}
          onChange={setSpeed}
        />
      </div>
    </section>
  );
}

function describe(player: WorldPlayer) {
  return {
    number: player.film.season,
    creatures: player.film.creatures.length,
    temperature: player.temperature,
  };
}
