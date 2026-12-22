# Simulation rules, version 1

All numbers are starting values from a throwaway feasibility probe. They will be tuned in milestone 1 and then frozen as rules version 1.

## One season

1. Apply the user's pending changes.
2. Place food at random positions.
3. Run 200 ticks. At normal speed that plays over 10 seconds.
4. Every creature at or above the birth threshold has one child.
5. Pick migrants, if migration is on.
6. Save the results.

Changes always take effect at the next season that hasn't been computed. The interface says so.

## Energy

| Rule | Starting value |
|---|---|
| Cost per tick | `0.06·size + 0.05·size·speed² + 0.0006·sensing + 0.0009·(temperature difference)²` |
| One piece of food | 40 |
| Most a creature can store | 120 × size |
| Birth threshold, and energy given to the child | 70, 40 |
| Death | Energy reaches 0 |

What each gene gains and costs:

| Gene | Range | Gain | Cost |
|---|---|---|---|
| Speed | 0.2 to 4 | Reaches food first | Rises with the square of speed |
| Size | 0.5 to 2 | Stores more, reaches further | Costs more to run |
| Sensing | 10 to 150 | Finds distant food | Small constant cost |
| Preferred temperature | -5 to 45 °C | Cheap to live near it | Rises with the square of the mismatch |

Genes are rounded to whole steps when a child is born (speed and size to 0.001, sensing to 0.1, temperature to 0.01). The database then holds exactly what the engine used.

## Predators

- Chase the nearest visible grazer that isn't much larger than themselves. Grazers flee when they notice a predator.
- Can't see grazers in reeds.
- Catch at most 2 grazers per season.
- Follow the same energy, birth and mutation rules.

## Species

Distance between two genomes is a straight-line distance after scaling: speed ÷ 1, size ÷ 0.4, sensing ÷ 40, temperature ÷ 8. A child more than **1.4** from its species' founder starts a new branch. The branch becomes a named species once it has lasted 5 seasons and has 10 living members. Until then it counts as part of its parent species.

This is a definition chosen for the app, not a law of biology. The interface explains that in one sentence.

## What the probe showed

One island, no migration, no project code reused.

**The guided experiment works.** 40 worlds per row, all starting at 20 °C and changed after season 24. The shift is in average preferred temperature. The middle world is shown, with the range covering 80% of worlds.

| Change | Extinct | Shift after 24 seasons | Shift after 48 seasons |
|---|---|---|---|
| None | 0 of 40 | -0.1 °C (-0.6 to +0.3) | -0.1 °C (-0.6 to +0.3) |
| 6 °C colder | 0 of 40 | -3.4 °C (-4.0 to -2.8) | -4.8 °C (-5.3 to -4.3) |
| 8 °C colder | 0 of 40 | -4.3 °C (-5.0 to -3.8) | -6.4 °C (-7.0 to -5.8) |
| 12 °C colder | 0 of 40 | -5.8 °C (-6.8 to -4.7) | -9.4 °C (-10.4 to -8.5) |

Recommended for the guided start: **8 °C colder**. Across all 40 worlds, the smallest shift after 24 seasons was -3.5 °C. Without a change, no world moved more than about 1 °C.

**The 500 limit must stay out of reach.** Once an island is full, almost nothing is born and evolution stalls. With 400 pieces of food per season it never filled; with 500 pieces it was full in 347 of 500 seasons. The food control must stop below that point. The displayed scale should put 60 units, the design's default, at about 350 pieces.

**Predators need refuges and a catch limit.** Coexistence for 60 seasons, 10 worlds per row:

| Rules | Both survived |
|---|---|
| Chase only, four settings | 0 to 1 of 10 |
| Catch limit only | 0 of 10 |
| Reeds on 30%, no limit | 1 of 10 |
| Reeds on 30%, limit 2 | 4 of 10 |
| Reeds on 50%, limit 2 | **9 of 10** |
| Reeds on 50%, limit 3 | 8 of 10 |

In those 9 worlds grazers also became 0.5 to 0.7 faster. The probe hunted in a separate pass after which the normal season ran, so the numbers need repeating in the real engine.

**Species appear when the climate changes.** Over 150 seasons in 6 worlds, a stable climate kept 1 species in every world. Cooling by 8 °C produced 6 to 15 species over time, with 2 to 3 alive at once.

**It is stable and fast.** One world ran for 1,000 seasons with a steady population. One island-season took about 7 ms.
