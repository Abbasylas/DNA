# Milestones

One order for frontend and backend. Each step ends with something you can run, and adds at most one unfamiliar tool. Don't start a step until the previous one meets its criteria.

**Status:** 0 to 3 are built and pass locally. 4 is built too, but its criteria need people: run the [test with five newcomers](frontend/newcomer-test.md). The CI workflow is written but GitHub has not run it yet. For 2, the frame rate still has to be confirmed on a real phone and laptop, see [measurements](frontend/quality.md#measured-in-milestone-2). Next is 5, once the test has passed.

| # | Milestone | New tool | Done when |
|---|---|---|---|
| 0 | **Workspace** | pnpm workspaces | `pnpm test` and `pnpm lint` pass, locally and in CI. Other apps and packages are added when a milestone needs them |
| 1 | **Engine in the terminal** | None | Same seed gives the same hashes; save and resume match; forbidden math fails the lint; cooling by 8 °C shifts preference in at least 19 of 20 worlds without extinction; the food limit keeps islands below 500. Rules version 1 is frozen |
| 2 | **Creatures on screen** | Canvas | The browser runs the engine, plays a season and shows one trait with its key. Frame rate measured at 500 and 2,000 creatures |
| 3 | **The notebook** | D3 scales | Notes, creature selection, population chart and trait archive work at 360, 768 and 1440 px, with keyboard only |
| 4 | **The guided start** | None | A newcomer reaches "make it colder" without help. 4 of 5 testers answer the comprehension question correctly |
| 5 | **An API** | NestJS | The same page runs from the server. API documentation is generated. Swapping the adapter needs no component changes |
| 6 | **Memory** | PostgreSQL, Drizzle | Worlds survive a restart. Any past season replays to its stored hash. Ancestry works |
| 7 | **Fork and compare** | None | An unchanged fork matches exactly. Split view compares two runs on one clock |
| 8 | **Share and first demo** | Server, HTTPS | A share link opens on a phone. Limits, idle pause and 7-day expiry work |
| 9 | **Island workers** | Redis Streams | 3 workers run 3 islands. Killing any worker mid-season gives the same hashes as an undisturbed run |
| 10 | **Migration** | None | Migrants are counted exactly once in the crash test. The migration map shows who moved |
| 11 | **Species and the river** | None | A stable world keeps one species; a cooled world grows new ones. Names can be changed |
| 12 | **Predators and reeds** | None | Both kinds survive 60 seasons in at least 8 of 10 test worlds. Predator extinction has its own explanation |
| 13 | **"Does it hold?"** | BullMQ | 10 repeats run in the background with progress and a plain-language result |

**Milestone 8 is the first public version.** It already teaches the main idea, so everything after it can be cut or delayed without leaving the project unfinished.

Until milestone 9 the API runs the engine itself. The coordinator talks to an interface from the start, so moving the work to other containers doesn't change the rest.
