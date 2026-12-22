# Migration, replay and forking

## The season barrier

```mermaid
sequenceDiagram
  participant C as Coordinator
  participant R as Redis Streams
  participant A as Worker, island A
  participant B as Worker, island B
  participant P as PostgreSQL
  C->>R: run season 25 (islands A and B)
  R->>A: season 25, A
  R->>B: season 25, B
  A->>P: read migrants of season 24 going to A
  A->>A: run season
  A->>P: one transaction: births, deaths, stats, migrants out, commit row
  A->>R: done, then acknowledge
  B->>P: same for B
  B->>R: done, then acknowledge
  C->>P: are all commit rows for season 25 present?
  C->>R: run season 26
```

Season 26 can't start until every island has committed season 25.

## Migrants

- An island picks its migrants with its own random numbers, at the end of the season.
- In **one transaction** the migrant leaves its island and appears in `migrant` with its full state. It can't be in both places or neither.
- At the start of the next season the destination reads its migrants from PostgreSQL, **sorted by origin island and sequence**. Arrival order therefore can't change the result.
- Redis messages carry only timeline, season and island. Losing or repeating one never affects a creature.

## Retries and repeats

| What goes wrong | What happens |
|---|---|
| Worker dies before committing | The message stays unacknowledged. Another worker claims it, loads the last snapshot, replays and runs the season |
| Worker dies after committing, before acknowledging | The message is delivered again. The commit row exists, so the worker acknowledges and stops |
| Slow worker is presumed dead and both finish | The second insert hits the primary key. Hashes are compared: equal means ignore |
| The two hashes differ | The rules aren't repeatable. The timeline stops as `failed` and an error is logged. Never continue silently |
| Redis loses its data | The coordinator compares commit rows with the target season and sends the work again |
| API restarts | Same as above, on startup |
| The same season fails 3 times | The timeline becomes `failed`, with a clear message and an offer to fork from the last good season |

A worker keeps the islands it ran recently in memory, so normal seasons don't reload a snapshot.

## Exact replay

Rules for `packages/engine`:

1. **No built-in randomness, clock or unordered loops.** Creatures are always processed in number order.
2. **Only exact arithmetic.** Use `+ - * /` and `Math.sqrt`. JavaScript leaves `Math.sin`, `Math.pow`, `**`, `Math.log` and similar to each engine, so results can differ between versions. Random directions come from a rejection method instead of sine and cosine.
3. **Random numbers by purpose.** Each use derives its generator from seed, island, season, purpose and creature number, for example `(seed, island 1, season 25, "food")`.
4. **Versioned rules.** Any change that alters a result raises `rules_version`.
5. **One hash per island-season.** Tests and recovery compare it.

Rule 3 matters for forks. With a single random sequence, one extra birth would move every later piece of food. With separate generators, food falls in the same places in both timelines, so more of the difference comes from the user's change. Chance still plays a part once populations differ, which is why the seed check exists.

**Tested in the engine:** fixed seeds give the same hash in Node.js 22, 24 and 26 and in Chromium, a restored island continues exactly like one that never stopped, and a fork without a change matches the original. If a stored hash stops matching, a change has broken replay: either undo it, or raise `RULES_VERSION` on purpose.

## Snapshots

- Saved every 10 seasons and at every fork. Replaying 9 seasons takes roughly 60 ms per island.
- Contains creatures, branch founders, counters and conditions. Per-purpose generators need no saved state.
- Carries its hash and rules version. A mismatch is an error, not a warning.

When the rules version changes, older worlds keep their charts and ancestry but can't be continued or replayed. The page says why.

## Forking after season 24

1. Load the snapshot from season 20 and replay to 24.
2. Check the hash against the stored commit.
3. Create a timeline with the same seed, `parent_id` and `forked_after = 24`, and save a snapshot.
4. Record the one changed condition for season 25.
5. Run both timelines to the season on screen.

Seasons 1 to 24 are shared, not copied. A fork with **no** change must match the original exactly; that is a permanent test.

## Seed check

For each of 10 new seeds, run the original conditions and the changed conditions for the same number of seasons. Report every pair: "In 9 of 10 repeats, the colder island ended with rounder bodies." Only summaries are stored. At most 60 island-runs of 24 seasons at about 7 ms each is roughly 10 seconds of processor time, spread over the workers.
