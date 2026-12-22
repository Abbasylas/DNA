# Species visual grammar

Bodies are drawn by code from gene values. There are no image files, so every creature the simulation can produce already has a drawing.

## The calm island (default)

![Calm island](sketches/island-calm.svg)

1. **Closer in.** The opening view shows part of the island, about 15 to 60 creatures. "See whole island" zooms out.
2. **One trait at first, any mix on request.** "Look at" switches warmth, speed, size, sight and hunger on and off separately, and "Show all" shows them together. Only the chosen traits vary; everything else is drawn the same. The key, the charts, the archive and the table follow the same choice.
3. **The key is always there,** drawn with the same shapes, directly under the picture. It has one row of examples for every trait that is shown.
4. **One next step.** The notes end with a single suggestion in iron red, chosen from what has just happened.
5. **Things appear when they matter.** Reeds appear when predators are introduced. Food is always shown as small dim dots. Temperature is written in words; the frost idea is dropped.

## Gene to body

| Trait | Channel | Low to high | Also readable without colour |
|---|---|---|---|
| Speed | Colour, teal to yellow, plus tail length | 0.5 or less to 2.5 or more | Yes, tail length |
| Size | Body length and width | 0.5 to 2 | Yes |
| Sensing distance, shown as "Sight" | Eye size | 20 or less to 100 or more | Yes |
| Preferred temperature, shown as "Warmth" | Body shape, round to long | 8 °C or less to 28 °C or more | Yes |
| Stored food, shown as "Hunger" | Belly fill, empty to full | 0 to 100% | Yes |
| Grazer or predator | Rounded, or angular with open jaws | | Yes, in every view |

![Gene to body](sketches/visual-grammar.svg)

Every trait has its own part of the body, so all of them can be shown at once. One limit: in a small, thin body the eye can only grow as far as the body allows, so sight reads low there. The chart and the creature's own notes give the exact value.

The warmth scale stops at 8 and 28 °C on purpose. Spread over the gene's full range, the change in the guided experiment was too small to see.

## The first lesson, with real probe data

![Before and after cooling](sketches/cooling-before-after.svg)

Bodies become rounder, but the chart shows it more clearly. The guided start should therefore show both together, as in the calm sketch.

## At different distances

| View | Creatures | Drawn |
|---|---|---|
| Portrait, in the notes | 1 | All traits at once, each with a sentence |
| Close, the default | about 15 to 60 | The chosen traits, at first only warmth |
| Whole island | up to 500 | The chosen traits, smaller. Eyes too small to see are left out |

![First sketch](sketches/island-map.svg)

## Events

| Event | Drawing | Reduced motion |
|---|---|---|
| Birth | Child buds off its parent, 300 ms | Child appears |
| Death | Body turns hollow and sinks away, 600 ms | Hollow body, then gone at the next step |
| Large gene change | One pale ring around the child | Ring without movement |
| Capture | Grazer is gone and the predator's belly fills | Same |
| Migration | Creature leaves over the edge and enters on the other island | Count changes in the notes |

Above 4× speed only counts are shown, in the notes.

## Selected, and species

- A pale ring means "selected" and nothing else.
- Selecting a species keeps its members bright and dims the others.
- Members of one species may look different. The notes say how much: "Most like 12 to 17 °C."

## Automatic names

A name is built from the founder's two most unusual traits plus a varied ending, for example a round, slow founder. The word lists are plain syllables, checked against rude words in English. Names are unique within a world.
