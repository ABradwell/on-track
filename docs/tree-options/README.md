# Skill tree options

The skill tree is the only part of the app still on the original 8-bit
treatment: 104x68 rectangles with 4px borders, orthogonal stepped edges, and
Press Start 2P labels inside the nodes. Everything else moved to frosted glass
and Inter. These are four ways to bring it across.

Open `sheet.png` to compare, or the individual PNGs at full size.

| File                  | Direction                                                  |
| --------------------- | ---------------------------------------------------------- |
| `sheet.png`           | All four side by side                                      |
| `a-glass-tiles.png`   | Rounded glass tiles, curved edges, label inside the node   |
| `b-constellation.png` | Luminous points, hairline edges, label beneath. A star map |
| `c-metro.png`         | Stations on coloured branch lines, transit-map style       |
| `d-orbital.png`       | Root at the centre, tiers as rings                         |

Every mock uses the **real** jewellery template from
`packages/core/src/graph/templates.ts` — all 14 nodes, all 15 edges — and the
real layering rule from `packages/core/src/graph/layout.ts`: longest path from
the root, so converging branches line up, plus one barycentre sweep. The sky is
the real `SkyBackdrop`. Progress is set to a plausible mid-game state: three
complete, one in progress, three available.

## The constraint that decides this

The widest layer has five nodes. A readable tile is about 96pt wide, and five of
those plus gaps is roughly 550pt on a 390pt screen. **A tile-based tree cannot
fit a phone across, and no amount of styling changes that.** So the choice is
partly between designs that need horizontal panning and designs that do not.

- **A needs panning.** The mock shows it honestly: layers three and four run off
  both edges. That is not a mock artifact, it is the design.
- **B and C fit.** Both put the label _outside_ a small mark, so the node's
  footprint is the label, not a box around it, and 5 across is comfortable.
- **D fits but reads poorly** — see below.

## Per option

**A — Glass tiles.** The most consistent with what now exists: the same rounded
rect, the same 1px lit edge, the same fill as a panel. Progress reads three ways
at once (fill, edge colour, corner dot), which survives greyscale. It is also
the only one where the node is big enough to carry a second line of information
later, like XP or a cost.

Against it: horizontal panning on the widest layers, tiles are heavy enough that
14 of them start to feel like the cluttered thing we just removed, and a glass
tile over a glass panel is two frosted surfaces stacked.

**B — Constellation.** The one that belongs to the sky. Nodes are points with a
soft halo, edges are hairlines, and completed paths light up gold while dormant
ones nearly vanish — so the tree reads as a shape you are lighting up rather
than a lattice you are filling in. Cheapest to draw and the fastest of the four.

Against it: the least information per node, locked nodes may be _too_ quiet, and
a hairline is a small tap target so hit areas need to be generously padded.

**C — Route map.** The clearest at a glance, and the one whose metaphor already
matches the app's own language — the plan screen calls its strategies routes.
One colour per branch off the root means you follow a line rather than parse a
graph, and convergence (two prerequisites meeting) is exactly what a transit map
is good at showing.

Against it: it needs a colour per branch, which fights a palette where colour
currently means state, not category. That is a real conflict to resolve, not a
detail — gold means done and money everywhere else in the app.

**D — Orbital.** Included because it is genuinely different, and it is the
weakest of the four. With five layers and 14 nodes the outer ring is mostly
off-screen, labels collide with the rings, and the hierarchy stops being legible
— a radial layout wants a shallow, wide graph and this one is deep. Worth seeing
so it can be ruled out rather than wondered about.

## My read

**C, then B.** C is the clearest and its metaphor is already the product's. B is
the most beautiful and the cheapest, and it is the only one that makes the sky
work harder rather than competing with it.

The colour conflict in C is the thing to settle first: if branch colour wins,
node state has to be carried entirely by fill and mark, and gold stops being
special. If state keeps colour, C's lines have to be one neutral hue and it
loses most of its advantage over B.

A is the safe answer and the one I would pick if the tree needs to carry more
per node later. D I would drop.
