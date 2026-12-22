# Security, tests, logging and Docker

## Security

| Risk | Measure |
|---|---|
| Changing someone else's world | A random 256-bit owner token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. Only its hash is stored |
| Guessing share links | Random slugs of at least 96 bits. Shared access is read-only in the API, not just hidden in the page |
| Using up the server | Limits per owner and per address, a queue cap, and limits checked again in the worker |
| Offensive names in shared worlds | 40 characters, letters, digits, spaces and basic punctuation, always shown as plain text. A share link can be disabled by the operator |
| Bad input | Zod on every body, query and WebSocket message |
| Container break-out | Non-root users, no Docker socket, PostgreSQL and Redis not published to the internet |
| Secrets | Environment variables, a committed `.env.example`, never a committed `.env` |

No names, email addresses or passwords are collected. Addresses are used for rate limiting in memory and are not stored.

### Demo limits

| Limit | Value |
|---|---|
| Worlds per browser | 3 |
| Timelines per world | 4 |
| Seasons per timeline | 500 |
| Seed checks at once | 1 per browser |
| Unused worlds | Deleted after 7 days; the date is shown on the share page |

All are configuration values; the local version turns them off.

## Tests

| Level | What | Tool |
|---|---|---|
| Engine | Rules, limits, no negative energy, no forbidden math | Vitest |
| Repeatability | Known seeds give known hashes; save and resume; unchanged fork matches | Vitest |
| Lesson | Cooling by 8 °C shifts preference in at least 19 of 20 worlds, with no extinctions | Vitest |
| Contracts | Schemas accept real output; film encodes and decodes | Vitest |
| Database | Migrations, ancestry across forks, deletes | Testcontainers with PostgreSQL |
| Crash | Kill a worker mid-season and repeat a message; hashes equal an undisturbed run, creatures counted once | Testcontainers with PostgreSQL and Redis |
| API | Ownership, limits, error shapes | Vitest and HTTP |
| Whole system | Create, cool, fork, compare | Playwright against Compose |

## Logging and health

- Pino JSON logs, each with request, timeline, season and island where they apply. Never the owner token.
- One line per committed season: duration, population, hash.
- `live` answers if the process runs. `ready` checks PostgreSQL and Redis. Workers also report the age of their last heartbeat.
- Watch: season duration, queue length, recoveries, failed timelines, disk use.

## Docker

| Service | Notes |
|---|---|
| `web` | Next.js standalone build. Copy `public` and `.next/static` as well, and set `outputFileTracingRoot` to the workspace root |
| `api` | Waits for `migrate` and healthy databases |
| `worker` | 3 replicas of one image |
| `migrate` | Runs database migrations once, then exits |
| `postgres`, `redis` | Named volumes, health checks |
| `proxy` | Demo only: HTTPS |

- Multi-stage builds, non-root, pinned base images, fonts included so builds don't fetch them.
- `docker compose up --build` is enough locally.
- Demo: the same Compose file with a production override on one server with 4 GB of memory. Search results put such servers at about €6 per month in December 2026, with some models sold out. Check the provider's own page before ordering.
- Nightly `pg_dump` kept for 3 days. Demo worlds are temporary, so this only protects against operator mistakes.
