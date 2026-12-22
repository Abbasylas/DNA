# Risks and open questions

## Risks

| Risk | Likelihood | What we do |
|---|---|---|
| Predators keep dying out in the full engine | High | Reeds and the catch limit; tuned last; 9 of 10 worlds in the probe, which used simplified hunting |
| Tuning the rules takes longer than coding them | High | A test decides when it is good enough. Freeze version 1 early |
| The shape change is too subtle to notice | Medium | Narrow warmth scale, chart beside the island, comprehension test in milestone 4 |
| The island is still confusing | Medium | Calm default, key, one next step; tested with people before the backend is built |
| Fork differences are mistaken for proof | Medium | Plain wording, then the seed check |
| Replay breaks after a dependency or Node update | Low | Exact arithmetic only, fixed hashes in CI |
| Drizzle 1.0 forces changes | Medium | Pin the version, use only the basic query style |
| The demo server is overloaded | Medium | Limits in the API and in the workers |
| Scope is too large for the time available | High | Milestone 8 is a complete product |

## A fair challenge to the whole design

The engine is pure TypeScript and fast enough to run in the browser, which milestones 2 to 4 rely on. A version with no server could teach the same lesson. The server earns its place through saved worlds, shared links, exact ancestry and the island containers, which are also what makes this an interesting engineering project. If time runs out, stopping at milestone 4 and publishing a static site is a good outcome.

## Open questions

| Question | Decide by | Suggestion |
|---|---|---|
| Average speed stays between about 1.2 and 1.7 in normal climates, but the gene runs from 0.2 to 4, so colours look alike | Milestone 2 | Spread the colours over 0.5 to 2.5 and check again once predators exist |
| Where do migrants go: a ring, or any island? | Milestone 10 | Any island, chosen at random |
| What happens when predators are introduced to only one island? | Milestone 12 | Allow it; it makes a good comparison |
| Which licence should the public repository have? Until one is added, nobody may reuse the code | Before milestone 8 | MIT |
| Final name for the app | Milestone 8 | |

## Not verified

- The official documentation sites for NestJS, BullMQ, Socket.IO and Drizzle couldn't be opened. See the note in [architecture](backend/architecture.md).
- Frame rate, page weight and API speed are targets, not measurements.
- Migration, crash recovery and species across several islands have not been tried.
- Exact replay is confirmed in Node.js 22, 24 and 26 and in Chromium. These all use the same JavaScript engine, V8. Firefox and Safari have not been tested.
- Predator and species results come from the probe and must be repeated in the engine.
