# Frontend decisions

Settled in the planning interview unless marked **Proposed**.

| Topic | Decision | Alternatives | Reason |
|---|---|---|---|
| First user | A curious adult learning alone | Student, recruiter | The app must explain itself |
| Layout | Field notebook is home. Its chart expands into the trait archive; forking opens the split view | Archive first, split first | One simple first screen |
| Island view | **Calm by default:** close in, one trait at a time, key underneath, one next step in the notes | Everything visible at once | The first sketch was confusing: too many things, unclear shapes, no obvious action |
| Seeing several traits | Filters: any mix from none to all, plus "Show all". Starts with warmth only (added in milestone 4) | Always one trait, always all | Newcomers start calm, and nobody is limited to one trait |
| Long story | River of species | Family tree, both | Shows who is winning and who came from whom together |
| Life events | Quiet and literal | Symbols, notes only | Suits the calm page |
| Theme | Pale only | Pale and dark | One palette to check |
| Device | Desktop first; every feature works at 360 px | Phone first, desktop only | Comparison suits a wide screen |
| Species names | Automatic, can be renamed by the owner | Manual, numbers | Readable and personal |
| Guided start | Make the island 8 °C colder | Cut food, stop mutation | Tested: it moved the population in every test world |

## Design direction

The design study (PDF, 7 pages) already holds three directions with wireframes, palette, type and references. They were not redrawn.

| Direction | Role in the plan |
|---|---|
| The field notebook | Home |
| The speed archive | Opens from the notebook chart, and works for every gene, not only speed |
| The split experiment | Opens after a fork |

Kept from the study: pale paper, dark specimen window, Literata for notes, Atkinson Hyperlegible for controls, JetBrains Mono for raw values, and iron red **only** for things the user changed or can change.

## Changes from the design brief

| Brief | Plan | Reason |
|---|---|---|
| Size shows stored food | Size shows the size gene; belly shows food | Size became a gene |
| Colour always shows speed | Colour shows speed only while "Speed" is selected; bodies are otherwise pale | One trait at a time. Colour still never means anything else |
| Full viridis scale | **Proposed:** the part from teal to yellow | The purple end has a contrast of 1.2:1 on the dark window and disappears. The teal end has 4.0:1 |
| Speed colour in every chart | **Proposed:** a speed colour strip on a dark axis band; bars stay ink | Yellow has a contrast of 1.2:1 on the pale page |
| Okabe-Ito colours for lineages | **Proposed:** neutral bands with names on them; the selected species is teal | Several Okabe-Ito colours look like speed colours. Okabe-Ito stays for islands |
| Collapsible family tree | River, plus a short line of ancestors in the notes | Follows the interview decision |
| "Generation" | "Season" in the interface, explained once | Matches what the user watches |

## Libraries

Versions from the npm registry, 2026-12-22.

| Library | Decision |
|---|---|
| Next.js 16.5.3, React 19.3.1 | Keep |
| Tailwind CSS 4.3.5 | Keep, with the design tokens as CSS variables |
| Radix (`radix-ui` 1.9.1) | Keep: slider, dialog, tabs, tooltip |
| shadcn/ui | **Proposed: skip.** Only a few components are needed, and restyling defaults is more work than styling Radix directly |
| TanStack Query 5.108.9 | Keep, for history and films |
| Zustand 5.1.1 | Keep, for playback, selection and trait shown |
| Socket.IO client 4.8.4 | Keep |
| `d3-scale` 4.0.3, `d3-shape` 3.2.1 | Keep, with React drawing the SVG |
| visx 4.0.0 | **Proposed: skip.** Two small D3 modules cover these charts |
| Motion 15.0.3 | **Proposed: skip for now.** CSS handles 150 to 300 ms transitions. Add it only if one can't be done |
| PixiJS 8.24.0 | Only if canvas misses the frame budget |
| Vitest, Testing Library, Playwright, axe | Keep |
