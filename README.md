# Digital Organism Lab

An evolution simulator for curious people learning alone. You watch a small population, change one thing and see what follows. The idea to take away: **creatures don't change, populations do.**

One island runs in your browser today, without a server. You can follow single creatures, and see how each trait is spread and how it changes over the seasons. The [plan](docs/README.md) describes what comes next, and the [milestones](docs/milestones.md) show where the project stands.

## Try it

You need [Node.js](https://nodejs.org) 22.18 or newer (26 is recommended) and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm dev
```

Then open http://localhost:3000. Choose under "Look at" which trait the creatures show, and select a creature to read about its life.

You can't change the island in the browser yet, but you can in the terminal:

```sh
pnpm sim --change 25:temperature=12
```

This runs one island for 48 seasons and makes it 8 °C colder from season 25. Watch the `warmth` column, which is the temperature the creatures prefer on average. It follows the climate, although no single creature ever changes.

Run `pnpm sim --help` for seeds, longer runs and other changes.

## Work on it

| Command | Does |
|---|---|
| `pnpm dev` | Starts the website and reloads it when you edit |
| `pnpm build` | Builds the website for production |
| `pnpm check` | Lint, types and tests. CI also builds the website and runs the browser tests |
| `pnpm lint` | Checks the code, including the rules that keep replays exact |
| `pnpm typecheck` | Checks types |
| `pnpm test:browser` | Builds the website and uses it in a real browser. The first time, run `pnpm --filter @organism/web exec playwright install chromium` |
| `pnpm test` | Runs the tests, about 15 seconds |

| Folder | Holds |
|---|---|
| `apps/web` | The website, built with Next.js |
| `packages/engine` | The simulation. Plain TypeScript with no dependencies |
| `docs` | Plan and decisions |

If a test in `replay.test.ts` fails, a change has altered the results of existing worlds. See [exact replay](docs/backend/migration-and-determinism.md#exact-replay) before touching it.
