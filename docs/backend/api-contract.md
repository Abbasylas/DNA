# REST and WebSocket contract

All shapes live in `packages/contracts` as Zod schemas. NestJS validates with them and generates OpenAPI from them; the web app imports the same types.

## REST, under `/v1`

| Method and path | Purpose |
|---|---|
| `POST /worlds` | Create a world and its first timeline. Sets the owner cookie |
| `GET /worlds` | Worlds owned by this browser |
| `GET, PATCH, DELETE /worlds/:id` | Read, rename, delete |
| `POST, DELETE /worlds/:id/share` | Create or remove the share link |
| `GET /shared/:slug` | Read-only view |
| `POST /shared/:slug/copy` | Start your own world from a shared season |
| `GET /timelines/:id` | Status, conditions, last committed season |
| `POST /timelines/:id/advance` | `{ toSeason }`. Returns 202 |
| `POST /timelines/:id/conditions` | `{ island, kind, value }`. Returns the season it applies from |
| `POST /timelines/:id/forks` | `{ afterSeason, change }` |
| `GET /timelines/:id/stats?from&to&points` | Chart data, downsampled to `points` |
| `GET /timelines/:id/species` | River data, names, founders |
| `PATCH /timelines/:id/species/:branch` | Rename |
| `GET /timelines/:id/creatures/:n` | Genes, parent, birth, death |
| `GET /timelines/:id/creatures/:n/ancestors?limit` | Ancestry |
| `GET /timelines/:id/islands/:i/seasons/:s/film` | Movement, binary |
| `POST /timelines/:id/seed-checks`, `GET /seed-checks/:id` | Start and read a check |
| `GET /health/live`, `GET /health/ready` | Health |

- Every `POST` accepts an `Idempotency-Key`, so a retry can't fork twice.
- `advance` is naturally safe to repeat: it names a target season.
- Errors use one shape: `{ code, message, details? }`. `message` is written for the user.
- Copying a shared world copies its living creatures and statistics. Ancestry starts at the copy, and the page says so. The original can then be deleted safely.

## WebSocket, namespace `/live`

| Direction | Event | Payload | Size |
|---|---|---|---|
| Client → server | `timeline:join` | `{ timelineId }`; reply: status and last season | under 0.2 KB |
| Server → client | `season:committed` | Season, per-island population, births, deaths, histograms | about 2 to 4 KB (estimate) |
| Server → client | `timeline:status` | `running`, `paused`, `recovering`, `capped`, `failed` | under 0.2 KB |
| Server → client | `species:event` | Established or extinct, with name | under 0.3 KB |
| Server → client | `check:progress` | Done and total, partial results | under 1 KB |

Commands go through REST only, so there is one place to validate and rate-limit.

**Reconnection.** Socket.IO delivers at most once by default. Every event carries a season number. After a reconnect the client joins again, compares the last season with its own and fetches the gap through REST. No event replay is needed on the server.

## Film format

A binary file, compressed, cached with its state hash as the `ETag`.

| Part | Content |
|---|---|
| Header | Format version, creature count, 50 frames, island size |
| Creature table | Number, kind, branch, four genes, first and last frame, cause of death |
| Food table | Position, frame eaten |
| Tracks | Per creature: x and y in 0.1 units and stored energy, as differences between frames |

| Case | Tracks, raw | Tracks, compressed |
|---|---|---|
| 361 creatures | 88 KB | 24 KB (measured) |
| 500 creatures | 122 KB | 33 KB (measured) |

The creature and food tables add roughly 5 to 10 KB (estimate). At 8× speed with one island on screen that is about 35 KB per second. The browser blends between frames.
