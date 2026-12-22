# Simulation rules, version 1

These rules are built in `packages/engine` and frozen as rules version 1. Predators and species come later and are marked as planned.

## One season

1. Apply the user's pending changes.
2. Place food at random positions.
3. Run 200 ticks. At normal speed that plays over 10 seconds.
4. Every creature at or above the birth threshold has one child.
5. Save the results. Picking migrants comes before this in milestone 10.

Changes always take effect at the next season that hasn't been computed. The interface says so.

## Energy

| Rule | Value |
|---|---|
| Cost per tick | `0.06·size + 0.05·size·speed² + 0.0006·sensing + 0.0009·(temperature difference)²` |
| One piece of food | 40 |
| Most a creature can store | 120 × size |
| Birth threshold, and energy given to the child | 70, 40 |
| Food setting | 20 to 100 units, normally 60. One unit is 4 pieces per season |
| Starting population | 240, about the level that 60 units support |
| Death | Energy reaches 0 |

What each gene gains and costs:

| Gene | Range | Gain | Cost |
|---|---|---|---|
| Speed | 0.2 to 4 | Reaches food first | Rises with the square of speed |
| Size | 0.5 to 2 | Stores more, reaches further | Costs more to run |
| Sensing | 10 to 150 | Finds distant food | Small constant cost |
| Preferred temperature | -5 to 45 °C | Cheap to live near it | Rises with the square of the mismatch |

Genes are rounded to whole steps when a child is born (speed and size to 0.001, sensing to 0.1, temperature to 0.01). The database then holds exactly what the engine used.

## Predators (planned, milestone 12)

- Chase the nearest visible grazer that isn't much larger than themselves. Grazers flee when they notice a predator.
- Can't see grazers in reeds.
- Catch at most 2 grazers per season.
- Follow the same energy, birth and mutation rules.

## Species (planned, milestone 11)

Distance between two genomes is a straight-line distance after scaling: speed ÷ 1, size ÷ 0.4, sensing ÷ 40, temperature ÷ 8. A child more than **1.4** from its species' founder starts a new branch. The branch becomes a named species once it has lasted 5 seasons and has 10 living members. Until then it counts as part of its parent species.

This is a definition chosen for the app, not a law of biology. The interface explains that in one sentence.

## What the engine shows

Measured on one island in rules version 1.

**The guided experiment works.** Worlds settle for 24 seasons and then change. The numbers are the shift in average preferred temperature 24 seasons later: the middle world, then the full range.

| Change | Worlds | Extinct | Shift |
|---|---|---|---|
| None | 40 | 0 | 0.0 °C (-1.0 to +0.7) |
| **20 to 12 °C, the guided start** | 40 | 0 | -4.3 °C (-5.9 to -2.9) |
| 20 to 8 °C | 20 | 0 | -6.1 °C (-7.2 to -3.6) |
| 20 to 0 °C | 20 | 0 | -7.2 °C (-12.0 to -4.4) |
| 20 to 35 °C | 20 | 0 | +6.7 °C (+4.2 to +7.7) |
| 20 to 12 °C, without mutation | 20 | 0 | -3.3 °C (-4.8 to -2.0) |
| 20 to 12 °C, mutation rate 3 | 20 | 0 | -6.4 °C (-8.0 to -5.1) |

Without mutation the population still moves, because the creatures already differ from each other. Mutation matters more the longer a change lasts. The interface must not claim that evolution stops without it.

**Each change moves a different gene.**

| Change | Gene that responds most | Middle world |
|---|---|---|
| Colder or warmer | Warmth | See above |
| Food cut from 60 to 20, after 60 seasons | Sight | +12 |
| Very cold, 0 °C | Speed, besides warmth | +0.85 |

**Food decides the population.** It settles near 4 creatures per food unit: about 63 at 20 units, 232 at 60 and 400 at 100. The limit of 500 was never reached, which matters because a full island stops having births and evolution stalls.

**It is stable.** Four worlds ran for 1,000 seasons without dying out, at 20, 60, 60 and 100 units of food.

## What the first probe showed

A throwaway probe came before the engine. These two results haven't been repeated in the engine yet.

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
