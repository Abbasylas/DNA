# PostgreSQL schema

```mermaid
erDiagram
  WORLD ||--o{ TIMELINE : has
  TIMELINE ||--o{ TIMELINE : "forks into"
  TIMELINE ||--o{ CONDITION_CHANGE : records
  TIMELINE ||--o{ CREATURE : "born in"
  TIMELINE ||--o{ DEATH : records
  TIMELINE ||--o{ BRANCH : "species branches"
  BRANCH ||--o{ BRANCH_EVENT : "established, extinct"
  TIMELINE ||--o{ ISLAND_COMMIT : "island-season done"
  TIMELINE ||--o{ SEASON_STAT : summarises
  TIMELINE ||--o{ MIGRANT : moves
  TIMELINE ||--o{ SNAPSHOT : saves
  TIMELINE ||--o{ SEED_CHECK : "compared by"
```

## Tables

| Table | Key | Holds |
|---|---|---|
| `world` | `id`, `public_id` | Owner token hash, share slug, name, last opened |
| `timeline` | `id`, `public_id` | World, parent timeline, forked after season, seed, rules version, status, last committed season |
| `condition_change` | timeline, season, sequence | Island, kind, value. With the seed this is enough to recreate a run |
| `creature` | timeline, id | Parent, branch, birth season, island, kind, four genes as whole numbers. Never updated |
| `death` | timeline, creature | Season, cause, island. Never updated |
| `branch` | timeline, id | Parent branch, founder creature |
| `branch_event` | timeline, branch, season, kind | Established or extinct |
| `species_name` | world, origin timeline, branch | Automatic name and the user's name |
| `island_commit` | timeline, season, island | State hash. Its presence means the season is done |
| `season_stat` | timeline, season, island, kind | Population, births, deaths by cause, 40-bin histogram per gene |
| `migrant` | timeline, season, from island, sequence | Destination, creature, full state while travelling |
| `snapshot` | timeline, season, island | Encoded state, hash, rules version |
| `seed_check` | `id` | Two timelines, seeds, progress, results |

### Why deaths have their own table

After a fork, a creature alive at the split has one row but two fates: it may die in season 30 in one timeline and season 41 in the other. If death were a column on `creature`, one timeline would overwrite the other.

### Creature numbers

Each island numbers its own births: `island + 3 × counter`. No coordination is needed and replays give the same numbers. A fork continues the counters, so **both timelines reuse the same numbers for different creatures**. Every lookup must include the timeline.

## Core definitions

```sql
CREATE TABLE timeline (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  public_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  world_id bigint NOT NULL REFERENCES world ON DELETE CASCADE,
  parent_id bigint REFERENCES timeline,
  forked_after int,
  seed bigint NOT NULL,
  rules_version text NOT NULL,
  island_count smallint NOT NULL CHECK (island_count BETWEEN 1 AND 3),
  committed_season int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'paused'
    CHECK (status IN ('running','paused','recovering','capped','failed')),
  CHECK ((parent_id IS NULL) = (forked_after IS NULL))
);

CREATE TABLE creature (
  timeline_id bigint NOT NULL REFERENCES timeline ON DELETE CASCADE,
  id int NOT NULL,
  parent_id int,
  branch_id int NOT NULL,
  born_season int NOT NULL,
  speed_milli smallint NOT NULL,
  size_milli smallint NOT NULL,
  sense_deci smallint NOT NULL,
  warmth_centi smallint NOT NULL,
  island smallint NOT NULL,
  kind smallint NOT NULL,
  PRIMARY KEY (timeline_id, id)
);

CREATE TABLE death (
  timeline_id bigint NOT NULL REFERENCES timeline ON DELETE CASCADE,
  creature_id int NOT NULL,
  season int NOT NULL,
  cause smallint NOT NULL,
  island smallint NOT NULL,
  PRIMARY KEY (timeline_id, creature_id)
);
```

`death.creature_id` has no foreign key, because the creature may have been born in a parent timeline.

## Indexes

| Index | Serves |
|---|---|
| Primary keys above | Lookups, ancestry, season ranges |
| `creature (timeline_id, parent_id)` | Children and descendants |
| `timeline (world_id)`, `timeline (parent_id)` | Loading a world, forks |
| `world (last_opened_at)` | Expiry |
| `world (owner_hash)` | "My worlds" |

## Ancestry across forks

`path` lists the timeline and its ancestors, with the last season visible in each. `line` then walks from child to parent.

```sql
WITH RECURSIVE path AS (
  SELECT id, parent_id, forked_after, 2147483647 AS visible_to
  FROM timeline WHERE id = $1
  UNION ALL
  SELECT t.id, t.parent_id, t.forked_after, least(p.visible_to, p.forked_after)
  FROM timeline t JOIN path p ON t.id = p.parent_id
), line AS (
  SELECT c.*, 0 AS depth
  FROM path p JOIN creature c
    ON c.timeline_id = p.id AND c.id = $2 AND c.born_season <= p.visible_to
  UNION ALL
  SELECT c.*, l.depth + 1
  FROM line l CROSS JOIN path p JOIN creature c
    ON c.timeline_id = p.id AND c.id = l.parent_id AND c.born_season <= p.visible_to
)
SELECT * FROM line ORDER BY depth LIMIT $3;
```

## Measured

Tested on PostgreSQL 16 with generated rows: 1,000 seasons, 3 islands, 195 births per season, plus a fork at season 600. The test covered `world`, `timeline`, `creature`, `death` and `season_stat`; the other tables haven't been run.

| Check | Result |
|---|---|
| 155 ancestors, crossing the fork | 1.1 ms, no duplicates, switched timeline at season 600 |
| Deleting the world | 0.17 s |

## Storage growth

Full world, 3 islands, 1,000 seasons:

| Part | Size | Basis |
|---|---|---|
| Creatures, with indexes | about 24 MB | Measured, scaled to 195,000 rows |
| Deaths, with indexes | about 16 MB | Measured |
| Statistics | about 2 MB | Measured |
| Snapshots every 10 seasons | about 15 MB | 300 snapshots × 48 KB, scaled from one measured at 338 creatures |
| **Total** | **about 60 MB** | |

This is below the 100 to 200 MB estimated during the interview. A fork adds only the seasons after the split. Predators, branches and migrants will add some.
