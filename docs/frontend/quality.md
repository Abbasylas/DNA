# Performance, accessibility and tests

## Performance budget

| Measure | Target |
|---|---|
| Frame rate, 500 creatures, mid-range phone | 60 fps, checked on a real device |
| Frame rate, 2,000 creatures, laptop | 60 fps, as the brief asks |
| Time spent drawing one frame | under 8 ms |
| JavaScript on first load, compressed | under 200 KB |
| Largest content visible, mobile 4G | under 2.5 s |
| React updates while playing | at most 4 per second |
| Film, compressed | under 50 KB |

Measure in milestone 2, before building on top. Consider PixiJS only if canvas misses the target. First cheaper steps: cache body shapes by rounded genes, skip eyes when small.

## Measured in milestone 2

Chromium in a container without a graphics card, at 1280 × 800 and one device pixel per CSS pixel. This is a worst case for painting, so the frame rates say little about real devices. The time our own code takes is more telling.

| Creatures | Our code per frame | Frames per second |
|---|---|---|
| 500 | 1.3 to 1.8 ms | 54 to 60 |
| 2,000 | 6.1 ms | 23 |

- JavaScript on first load: 144 KB compressed. Another 40 KB is only loaded by very old browsers.
- React updates once per season.

**Still to do:** open `/frame-rate` on a mid-range phone and on a laptop, and note the results here. The page draws 500 or 2,000 creatures at once and shows the frame rate.

## Checked in milestone 3

- Browser tests run the whole notebook with only the keyboard at 360, 768 and 1440 px. axe finds no problems, nothing scrolls sideways and every target is at least 44 px high.
- JavaScript on first load: 170 KB compressed.
- The Speed view was checked with simulated deuteranopia, protanopia, tritanopia and greyscale. Slow to fast stays in order from dark to light, and tail length shows it too.
- **Still to do:** a real screen reader. The simulated checks can't replace one.

## Checked in milestone 4

- The guided start, the conditions panel, the filters and extinction run in browser tests at all three widths, the first two with only the keyboard. axe finds no problems.
- The first step is visible without scrolling at 360 × 740, 768 × 1024 and 1440 × 900.
- The first experiment gives a clear result in 10 of 10 test worlds, whether it starts in season 2 or season 10.
- JavaScript on first load: 173 KB compressed.
- Our code per frame with all traits shown, in the same container as before: about 3 ms for 500 creatures, which is more than an island holds, and 8.7 ms for 2,000.
- **Still to do:** the [test with five newcomers](newcomer-test.md).

## Contrast, calculated

| Pair | Ratio | Use |
|---|---|---|
| ink on paper, sheet | 13.7, 15.2 | Text |
| ink-soft on paper, sheet | 6.0, 6.6 | Secondary text |
| iron on paper, sheet | 5.5, 6.1 | User changes |
| tide on paper, sheet | 6.4, 7.1 | Links, bars |
| field-text on field | 15.2 | Text in the window |
| Speed colours on field | 4.0 to 14.2 | Bodies |
| Speed colours on sheet | 1.2 to 4.2 | **Never use on the pale page** |
| `#4F6B63` on field | 3.1 | Reeds |

## Accessibility

- The canvas has a text version: a summary and a list of creatures in view. Arrow keys move the selection; Enter opens the notes.
- Every chart has a one-sentence summary and a table.
- Live messages are limited to one every 5 seconds, and off while skipping ahead.
- With reduced motion the island advances in steps, one still picture per season, and "Step" is the main control.
- Sliders have units, keyboard steps and a typed value.
- Touch targets are at least 44 px. Focus is always visible.
- Target: WCAG 2.2 AA, checked with axe, keyboard only and one screen reader.

## Tests

| Level | What |
|---|---|
| Unit | Gene to shape, film decoding, note templates and their cause rules |
| Component | Each state in the table, trait key matches the canvas |
| Browser | Guided start, fork and compare, share link, extinction, reconnect |
| Visual | Screenshots at 360, 768 and 1440 px from one fixed seed |
| Accessibility | axe on every route |
| Comprehension | [5 people who haven't seen it](newcomer-test.md). After 5 minutes ask: "Did any single creature change its shape?" The right answer is no |

The last test matters most, because it checks the one idea the app exists to teach.
