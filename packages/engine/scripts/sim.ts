import { parseArgs } from 'node:util';
import { createIsland, geneStats, hashState, runSeason, type ConditionName } from '../src/index.ts';

const HELP = `Runs one island in the terminal.

  pnpm sim [options]

  --seed <number>       Same seed, same world (default 1)
  --seasons <number>    How many seasons to run (default 48)
  --every <number>      Print every n-th season (default 4)
  --change <what>       Change a condition from a season on, such as 25:temperature=12
                        Conditions: food, temperature, mutationRate. Can be repeated.
`;

function wholeNumber(name: string, text: string, min: number): number {
  const value = Number(text);
  if (text.trim() === '' || !Number.isInteger(value) || value < min) {
    throw new Error(`--${name} needs a whole number of at least ${min}, but got "${text}".`);
  }
  return value;
}

function parseChange(text: string): { season: number; name: ConditionName; value: number } {
  const match = /^(\d+):(food|temperature|mutationRate)=(-?\d+(?:\.\d+)?)$/.exec(text);
  if (!match) throw new Error(`--change should look like 25:temperature=12, but got "${text}".`);
  return { season: Number(match[1]), name: match[2] as ConditionName, value: Number(match[3]) };
}

function main(): void {
  const { values } = parseArgs({
    options: {
      seed: { type: 'string', default: '1' },
      seasons: { type: 'string', default: '48' },
      every: { type: 'string', default: '4' },
      change: { type: 'string', multiple: true, default: [] },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  const seasons = wholeNumber('seasons', values.seasons, 1);
  const every = wholeNumber('every', values.every, 1);
  const changes = values.change.map(parseChange);
  let state = createIsland({ seed: wholeNumber('seed', values.seed, 0) });

  console.log('season  creatures  born  died   speed   size  sight  warmth  climate');
  for (let season = 1; season <= seasons; season++) {
    const now = changes.filter((change) => change.season === season);
    for (const { name, value } of now) console.log(`        -> ${name} is now ${value}`);
    const result = runSeason(state, Object.fromEntries(now.map(({ name, value }) => [name, value])));
    state = result.state;

    const extinct = state.creatures.length === 0;
    if (season % every === 0 || season === seasons || extinct) {
      const average = (name: 'speed' | 'size' | 'sensing' | 'warmth', digits: number) =>
        (geneStats(state.creatures, name)?.average.toFixed(digits) ?? '-').padStart(7);
      console.log(
        String(season).padStart(6) +
          String(state.creatures.length).padStart(11) +
          String(result.births.length).padStart(6) +
          String(result.deaths.length).padStart(6) +
          ` ${average('speed', 2)}${average('size', 2)}${average('sensing', 1)} ${average('warmth', 1)}` +
          `${state.conditions.temperature} °C`.padStart(9),
      );
    }
    if (extinct) {
      console.log('Nobody is left.');
      break;
    }
  }
  console.log(`\nFingerprint: ${hashState(state)}. The same options always give the same one.`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
