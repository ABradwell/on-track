# Skill tree: hub and routes

Central hub, routes fanning out in every direction, one colour per route. Three
variants of that idea, all in the transit-map language.

| File                | Direction                              |
| ------------------- | -------------------------------------- |
| `sheet.png`         | All three side by side                 |
| `1-spokes.png`      | Straight lines from station to station |
| `2-metro-hub.png`   | 90-degree dog-legs, true transit style |
| `3-curved-arms.png` | Gentle arcs, softer and more web-like  |

## What is real here

All 14 nodes and all 15 edges come from the jewellery template in
`packages/core/src/graph/templates.ts`. The sky is the real `SkyBackdrop`.

The important part: **a route is a list of edges, not a list of nodes.** That
distinction is the correctness of the whole map. Casting leaves Metal Types and
the Setting line leaves Soldering, so drawing either from the hub would assert a
prerequisite that does not exist. The first pass did exactly that and it had to
be fixed.

Five routes, and three edges that belong to no route because they cross between
them: `sawing → soldering`, `soldering → filigree`, `filing → filigree`. Those
are the faint dashed connectors, and the nodes they land on — Soldering and
Filigree — are drawn as interchanges, hollow rings, because that is what they
are: the places where two routes meet.

Routes that share an interchange are placed next to each other in the fan, so
the link between them stays short. Cutting sits between Metals and Joining for
exactly that reason.

## The problem this does not solve

Hue is now spent on **route**. That leaves nothing obvious for **state**, and in
these mocks complete and available look the same — Metal Types is done, Casting
is merely unlocked, and both are a solid disc in their route colour. That is a
real gap, not an oversight in the drawing.

Three ways out, and it is a taste call:

1. **Fill carries state.** Solid = complete, ring = available, hollow and dimmed
   = locked, amber pip = in progress. Route keeps hue, state keeps shape. Costs
   nothing and works in greyscale, but "done" stops being loud.
2. **Gold overrides.** A completed station goes gold regardless of its route,
   which keeps gold meaning done as it does everywhere else in the app, at the
   cost of the route reading as broken where it has been finished.
3. **Route tints the line only.** Stations stay in the state palette and only
   the connecting lines carry route colour. Cleanest conceptually; the map gets
   quieter.

I would take 1, with the hub the only gold thing on screen.

## Per variant

**1 — Spokes.** Straight lines, so the geometry is trivial and a new node just
needs an angle and a radius. It reads as a star chart with colour. Diagonals
crossing at arbitrary angles are the least tidy of the three, and two lines that
nearly overlap are hard to separate.

**2 — Metro hub.** The dog-leg is what makes a transit map legible: every
segment is vertical, horizontal or a single turn, so the eye follows one line
without losing it in a crossing. Interchanges read immediately. It is also the
most work to lay out well — the turn has to be chosen per segment, and a bad
choice looks like a mistake rather than a route.

**3 — Curved arms.** The softest, and the closest to the "different webs" idea
from the original brief. Against it: a curve makes direction ambiguous, which
matters when the whole point of an edge is that one thing comes before another.

## Composition note

All three currently sit in the upper half with the lower third empty sky. In the
app this is a pan-and-zoom canvas so it self-corrects, but if the tree is ever
shown fitted, the fan wants rebalancing so it is centred on the viewport rather
than on the hub.

## My read

**2, the metro hub.** It is the one whose structure survives more nodes, because
turning a corner is how you fit a long route into a small space, and it is the
only one where an interchange is unmistakable. 1 is the cheap version of it and
a reasonable fallback if the dog-leg routing proves fiddly.
