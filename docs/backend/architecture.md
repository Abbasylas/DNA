# Architecture

## Services and data flow

```mermaid
flowchart LR
  subgraph browser[Browser]
    UI[Next.js app<br/>canvas and charts]
  end
  subgraph compose[Docker Compose]
    WEB[web<br/>Next.js]
    API[api<br/>NestJS: REST, WebSocket,<br/>season coordinator]
    W1[worker 1]
    W2[worker 2]
    W3[worker 3]
    PG[(PostgreSQL<br/>source of truth)]
    RD[(Redis<br/>signals, jobs, film cache)]
  end
  UI -->|pages| WEB
  UI -->|REST: commands, history, films| API
  API -->|WebSocket: season finished| UI
  API -->|"run season N" stream| RD
  RD --> W1 & W2 & W3
  W1 & W2 & W3 -->|one transaction per island-season| PG
  W1 & W2 & W3 -->|"season N done" stream, films| RD
  RD --> API
  API --> PG
```

PostgreSQL is the only source of truth. If Redis is wiped, the coordinator rebuilds its work from PostgreSQL.

## Films instead of live streaming

An island-season computes in about 7 ms but plays for 10 seconds. The worker therefore computes a whole season, stores 50 position frames as one small file and the browser plays it.

- Pause, speed and scrubbing happen in the browser with no server round trip.
- The browser asks for the next season when about 60% of the current one has played. If nobody watches, nothing runs, so idle worlds pause by themselves.
- A crashed worker is usually invisible, because the film already playing covers the recovery.
- Rewinding to season 24 replays from the nearest snapshot and produces the same film again.

The cost: a change made during season 24 can't affect season 24, and may take effect one season later if the next is already computed.

## Workspace

```
apps/
  web/        Next.js
  api/        NestJS HTTP and WebSocket app
  worker/     NestJS standalone app, no HTTP except health
packages/
  engine/     pure TypeScript simulation, no dependencies
  contracts/  Zod schemas and the film format, used by all apps
  db/         Drizzle schema and migrations
```

`engine` may not import NestJS, Node modules, the clock or `Math.random`. A lint rule and a test enforce it.

```ts
// The whole public surface of the engine
// Built
createIsland(setup): IslandState
runSeason(state, changes, { record }): { state, births, deaths, energyUsed, film, ... }
geneStats(creatures, gene): { average, spread, histogram }
hashState(state): string
encodeState(state): Uint8Array
decodeState(bytes): IslandState

// Planned: migrants (milestone 10), species (11), predators (12)
```

## NestJS modules

| App | Module | Job |
|---|---|---|
| api | `worlds` | Create, rename, delete, share |
| api | `timelines` | Advance, change conditions, fork |
| api | `history` | Statistics, species, creatures, ancestry |
| api | `films` | Serve from cache, or ask a worker to recreate |
| api | `coordinator` | Decide which season may run, and handle recovery |
| api | `live` | Socket.IO gateway |
| api | `checks` | Start 10-seed checks and report progress |
| api | `ownership` | Anonymous owner cookie |
| worker | `season-runner` | Run a season with the engine and commit it |
| worker | `jobs` | BullMQ: films, seed checks, expiry |
| both | `database`, `config`, `health`, `logging` | Shared plumbing |

The coordinator runs in one API process. Running several would need a leader lock, which this scale doesn't justify.

## Versions

Checked in the npm registry on 2026-12-22. Pin exact versions.

| Tool | Use | Note |
|---|---|---|
| Node.js | 26 LTS | |
| TypeScript | 6.0.x | 7.1.2 is current, but the NestJS command-line tool still depends on 6.0 |
| NestJS | 12.7.6 | Ships as ES modules. Its decorators accept Zod schemas, and `@nestjs/swagger` 12.2.0 converts them to OpenAPI |
| Zod | 4.6.7 | |
| Drizzle | 0.45.4 | |
| PostgreSQL | 18 | 19 came out on 2026-11-19. Nothing here needs it |
| BullMQ | 6.9.0 | Install `ioredis` explicitly. It can also run on PostgreSQL, an option if Redis is ever dropped |
| Socket.IO | 4.8.4 | |
| Pino, `nestjs-pino` | 10.4.0, 5.3.2 | |
| Vitest, Testcontainers | 5.1.2, 12.2.3 | |
| pnpm | 12.30.1 | |

The official documentation sites for NestJS, BullMQ, Socket.IO and Drizzle were blocked from the planning environment. NestJS, BullMQ and Next.js facts were checked in their published packages. Socket.IO, Redis, PostgreSQL and Drizzle facts come from search results that quote the official pages. Reread those pages at the milestone that introduces each tool.
