# Backend decisions

Settled in the planning interview unless marked **Proposed**. Proposed items came out of research or the feasibility probe and need approval with this plan.

## Product and biology

| Topic | Decision | Alternatives | Reason |
|---|---|---|---|
| Starting code | Design the rules from scratch | Recover the old `sim.js` | The repository held no code |
| Product | Sandbox with one guided first experiment | Lessons, pure sandbox, game | A clear start, then freedom |
| Main idea | Creatures don't change; populations do | Chance, isolation | Works with one island |
| Genes | Speed, size, sensing distance, preferred temperature | One, two or six or more genes | Climate has something to act on, and each gene can be drawn |
| Time | Seasons; one season is one generation | Continuous life, full replacement | Gives a clean moment to save, fork and migrate |
| Food and death | Energy budget; zero energy means death | Food count, old age | Explains why a creature died |
| Inheritance | One parent, small mutations | Big jumps, two parents | A clean family tree |
| Predators | Separate kind, introduced by the user, evolve with the same genes | From the start, fixed traits | Keeps the first lesson simple |
| Predator balance | **Proposed:** reeds hide grazers on about half the map; each predator makes at most 2 catches per season | Plain chase rules | Plain rules ended in extinction in almost every test world |
| Species | Genetic distance from the founder, lasting several seasons with enough members | Lineage, visible clusters | Repeatable. The threshold is our choice, and the app says so |
| Conditions | Food, temperature, mutation rate, predators, migration | Fewer | Users can test every rule |

## Technical

| Topic | Decision | Alternatives | Reason |
|---|---|---|---|
| Replay | Exact within one rules version | Forever, approximate | Fork differences must come from the user's change |
| Containers | Pool of 3 identical island workers | One container per island | Forks double the islands. Starting containers on demand would give a public app control of Docker |
| Migration | In step, between seasons | Any time, logged or not | Keeps replay exact |
| Crash | Pause, recover, continue | Carry on, stop | No migrant lost or duplicated |
| Fork luck | One fork at once, plus an optional check over about 10 seeds | A note only, always many | Honest without overwhelming beginners |
| History | Every creature's genes and parent; no movement | Summaries, everything | Movement can be recreated by replay |
| Users | Anonymous, with read-only share links | Accounts, live shared worlds | No personal data to protect |
| Scale | 3 islands, 500 creatures each | Larger, smaller | Runs on a laptop and a small server |
| Demo | Pause idle worlds, delete after 7 unused days, cap long runs | 24 hours, keep shared | Predictable cost |
| Movement delivery | **Proposed:** compute a whole season, then send it as one small "film" the browser plays | Stream positions live | Pause and speed work instantly, and reconnecting is trivial. See [architecture](architecture.md) |
| Database library | **Proposed:** Drizzle `0.45.4`, pinned | Prisma `7.10.1` | Reads like SQL, and nothing is hidden. See below |
| Migration transport | **Proposed:** creatures move inside PostgreSQL transactions; Redis Streams only signals | Creature data inside Redis messages | One source of truth, so nothing can be lost between two |
| Zod in NestJS | **Proposed:** NestJS 12's built-in schema support | `nestjs-zod` | `nestjs-zod` 5.6.0 doesn't list NestJS 12 as supported, and the feature is now built in |
| Tests | **Proposed:** Vitest everywhere | Jest | One runner for engine, server and web |

### Drizzle or Prisma

| | Drizzle | Prisma |
|---|---|---|
| Stable version | `0.45.4`; 1.0 is a release candidate | `7.10.1`; 8 is a release candidate |
| Style | Queries look like SQL | Own schema language and query style |
| Learning | Teaches SQL as you go | Easier first week, SQL stays hidden |
| Ancestry queries | Raw SQL | Raw SQL |
| Main risk | Changes when 1.0 arrives | A plain `prisma` install currently fetches a version 8 release candidate |

Choose Drizzle and avoid its relational query API, which is the part most likely to change in 1.0. If you'd rather have a gentler start than learn SQL, Prisma 7 is a sound second choice, and the schema doesn't change.

### Streams or pub/sub

Redis describes pub/sub as at-most-once: a worker that is offline misses the message for good. Streams with consumer groups deliver at least once and keep unacknowledged work so another worker can claim it. Season work must not vanish, so it uses Streams. Because films replaced live position streaming, nothing in this plan needs pub/sub.
