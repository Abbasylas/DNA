# Screens, components and data flow

## Routes

| Route | Shows |
|---|---|
| `/` | A running guided world, not a landing page |
| `/w/[worldId]` | Your world |
| `/w/[worldId]?view=archive&trait=warmth` | Chart expanded |
| `/w/[worldId]?compare=[timelineId]` | Split view |
| `/w/[worldId]/species` | River of species |
| `/s/[slug]` | Shared world, read-only |
| `/about` | How the model works, and what it leaves out |

View, trait, season and selected creature are in the address, so any moment can be linked and the back button works.

## Notebook

```
+--------------------------------------+---------------------+
| Island 1   12 °C        Season 48    | Field notes         |
|                                      | What happened, in   |
|   (dark window)                      | two sentences       |
|        ~o      (o)~                  | ------------------- |
|                      ~o              |                     |
| Look at [x]Warmth [ ]Speed .. All    | Warmth, all (chart) |
| [ key: O o 0 = - ]                   | [Compare seasons]   |
| Creatures  ___/\____/\__             | ------------------- |
|            1     24 colder     48    | Creature 2427       |
+--------------------------------------+---------------------+
| Pause  Next  Skip 10   1x 4x 8x          Change conditions |
+------------------------------------------------------------+
```

## Archive, split and river

```
ARCHIVE  one row per season group      SPLIT  same clock, same scale
 0   __/##\____                        +--------------+--------------+
 12  __/##\____                        | Stayed 20 °C | Cooled 12 °C |
 24  __/##\____  < colder              +--------------+--------------+
 36  _/##\_____                        | creatures   ____/~~~ original|
 48  /##\______                        |                 \___ colder |
     8    20   °C                      | [Does it hold? Try 10 more]  |

RIVER  width = number of creatures
 =========================\=====  Velo
                    \_____/==   Tarn
                      \__x      Brev, gone in season 61
```

The field notes hold the story and its one next step. They come first on every screen, so a newcomer sees the first step without scrolling.

On a small laptop the key must stay in sight, so the population chart sits under the island and the selected creature comes last in the notes. The playback bar stays at the bottom of the screen.

On the phone: field notes, island, key, population chart, trait charts. A link beside the island leads to the selected creature. Controls for conditions come in a bottom sheet. Split view switches between runs and holds the season fixed, as in the design study.

## States

| State | What the user sees |
|---|---|
| Loading | The empty dark window and "Preparing season 1" |
| No worlds | The guided world. There is no empty dashboard |
| Paused | "Paused" beside the season |
| Waiting | The film ends, creatures rest, "Working out season 49" |
| Recovering | "One island had to restart. Nothing was lost." |
| Disconnected | The current film keeps playing; "Reconnecting" beside the season |
| Extinct | What led to it, from the data, with "Go back to season 40" and "Start again" |
| Capped | "The demo stops at 500 seasons", with fork as the next step |
| Expired link | That it expired, and how to start a new world |
| Error | What failed and one way forward |

## Components

`S` renders on the server, `C` in the browser.

```
WorldPage S
  WorldProvider C            data, live connection
    IslandPanel C
      IslandCanvas C         draws, holds no React state per creature
      TraitFilter C
      TraitKeys C            same drawing code as the canvas
    FieldNotes C
      NoteText, Portrait, TraitChart, NextStep
    Timeline C               shared season cursor
    PlaybackBar C
    ConditionsPanel C        native <dialog>, bottom sheet on phone
SpeciesPage S -> River C
SharedPage S -> WorldProvider C, read-only
AboutPage S
```

Server components load the first data and all static text. Anything that plays or responds is a client component.

## Where data lives

| Data | Owner |
|---|---|
| Worlds, statistics, species, ancestry, films | TanStack Query |
| Playing, speed, frame, trait, selection | Zustand |
| Position of each creature now | Plain arrays inside `IslandCanvas` |
| View, trait, season | Address |

```mermaid
flowchart LR
  F[Film, REST] --> Q[TanStack Query cache] --> P[Player<br/>plain arrays] --> K[Canvas, every frame]
  S[season:committed, Socket.IO] --> Q
  Z[Zustand: playing, speed, trait] --> P
  P -->|about 4 times a second| N[Notes, screen reader text]
```

- 50 frames per season are blended up to the screen's frame rate.
- At 60% of a film the client asks for the next season and fetches its film.
- After a reconnect it compares season numbers and fetches the gap.

## Notes and causes

Notes come from fixed templates filled with measured values. A sentence may state a cause only if the data holds it: causes of death, energy spent on temperature, births by trait. Otherwise it describes what changed. Example rule: say "rounder creatures need less energy here" only when the energy spent on temperature was measurably lower for them this season.

## The guided start

The notes suggest exactly one step at a time. `guide.ts` chooses it from the history.

| Situation | Suggested step |
|---|---|
| Nothing changed yet | Make it 8 °C colder |
| Less than 24 seasons since the latest change | Let the missing seasons pass. They run in about 12 seconds and can be stopped |
| 24 seasons have passed | See how they shifted: opens the archive with the trait that the change affects |
| The result has been seen | Try your own change: opens the conditions panel |
| Nobody is left | Start again |

- A change begins with the next season. Every chart and note then compares with the season just before it.
- After 24 seasons the notes tell the result. "Had 24% more children" is counted from the births below and above the average in every season since the change. If the difference is under 5%, it isn't mentioned.
- A shift smaller than half of the original spread is called "about the same", because unchanged worlds wander that much.
- With reduced motion, waiting jumps straight to the result.

## What the frontend needs from the backend

| Need | Source |
|---|---|
| Stable number, genes and first and last frame per creature | Film, creature table |
| Position and stored energy, 50 frames | Film, tracks |
| Food position and when it was eaten | Film, food table |
| Reed positions | Island setup, fixed per world |
| 40-bin histogram per gene and season | `stats` |
| Births, and deaths by cause | `stats` |
| Energy spent on temperature, movement and body, by trait group | `stats`, needed for honest notes |
| User changes with their seasons | Timeline |
| Species: parent, name, population per season | `species` |
| Fork point and parent timeline | Timeline |

**Built so far (milestones 3 and 4):** the notebook, the archive, the guided start and the conditions panel. `WorldPlayer` runs the engine, and keeps one record per season and one per creature that ever lived. The panel uses the browser's own `<dialog>`, which already handles focus and Escape, so Radix isn't needed. Zustand and TanStack Query are not installed yet, because nothing needs them before the server arrives. The address does not hold the view yet; that comes with worlds that have an id.

Until the API exists, an adapter runs the real engine in the browser behind the same interface. Anything that isn't produced by the engine is labelled "Sample data".
