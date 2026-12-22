# Digital Organism Lab

An evolution simulator for curious people learning alone. You watch a small population, change one thing and see what follows. The idea to take away: **creatures don't change, populations do.**

The simulation runs in the terminal today. The [plan](docs/README.md) describes what comes next, and the [milestones](docs/milestones.md) show where the project stands.

## Try it

You need [Node.js](https://nodejs.org) 22.18 or newer (26 is recommended) and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm sim --change 25:temperature=12
```

This runs one island for 48 seasons and makes it 8 °C colder from season 25. Watch the `warmth` column, which is the temperature the creatures prefer on average. It follows the climate, although no single creature ever changes.

Run `pnpm sim --help` for seeds, longer runs and other changes.

## Work on it

| Command | Does |
|---|---|
| `pnpm check` | Everything below, as CI does |
| `pnpm lint` | Checks the code, including the rules that keep replays exact |
| `pnpm typecheck` | Checks types |
| `pnpm test` | Runs the tests, about 10 seconds |

| Folder | Holds |
|---|---|
| `packages/engine` | The simulation. Plain TypeScript with no dependencies |
| `docs` | Plan and decisions |

If a test in `replay.test.ts` fails, a change has altered the results of existing worlds. See [exact replay](docs/backend/migration-and-determinism.md#exact-replay) before touching it.
