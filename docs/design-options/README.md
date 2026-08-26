# Foreground options

Four ways to modernise the foreground while keeping the 8-bit sky exactly as
it is. Open `sheet.png` to compare, or the individual PNGs at full size.

Every mock renders the **real** `SkyBackdrop` behind it: the `renderSky` function
inside each page is ported line for line from
`apps/mobile/src/canvas/SkyBackdrop.tsx`, same seed, same order of `rand()`
calls. What you see behind the content is what the app draws today.

| File              | Direction                                                         |
| ----------------- | ----------------------------------------------------------------- |
| `a-frosted.png`   | Translucent blurred panels, 20px radius, hairline borders         |
| `b-editorial.png` | No surfaces at all. Hairline rules, big type, the sky as the page |
| `c-elevated.png`  | Opaque cards with radius and a soft drop shadow                   |
| `d-hybrid.png`    | Modern prose, monospace figures, square containers, 2px accents   |
| `sheet.png`       | All four side by side                                             |

To re-render after editing a `.html`:

```
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=3000 \
  --force-device-scale-factor=2 --window-size=390,844 \
  --screenshot=a-frosted.png "file://$PWD/a-frosted.html"
```

## What all four have in common

They drop Pixelify Sans as body copy and Press Start 2P as figures. That is the
actual "modern foreground" move; the panel treatment is secondary. Press Start
2P survives only as the wordmark.

Two things that buys, and one it costs:

- **Legibility.** Pixelify Sans draws `5` almost identically to `S` at body
  size, which is why money currently has to be set in Press Start 2P at all.
  A modern face removes the whole problem.
- **Density.** A proportional face fits far more prose in the same block, which
  is what makes the editorial option possible.
- **Alignment, which has to be paid back.** Press Start 2P is monospaced with an
  advance width equal to the em. That is why the ledger right-aligns exactly
  today with no effort, and why `SkillTreeCanvas` can wrap labels by division
  (`charsPerLine = NODE_WIDTH / FONT_SIZE`). All four mocks use
  `font-variant-numeric: tabular-nums` to get the ledger back. The tree canvas
  needs real text measurement instead of division, or it keeps its own face.

**Shipping a modern face means bundling one.** The mocks render in SF Pro
because Chrome is on macOS. Android's default is Roboto, so the two platforms
would diverge visibly. Inter is the usual answer: one more `useFonts` entry,
no native rebuild.

## Per option

**A — Frosted glass.** The sky reads _through_ the content, which is the only
option where background and foreground genuinely interact. Best fit for
"modern" as most people mean it now.

Caveat worth measuring before committing: React Native has no CSS
`backdrop-filter`. This needs `expo-blur`, which does support Android, but it is
a real per-frame GPU cost on a scrolling screen. This session already
established that this app is sensitive to per-frame cost — 2,500 rects took it
from 16ms to 36ms. Measure a `BlurView` on the emulator before building on it.
The fallback is a flat `bg-ink/40`, which is what ships today.

**B — Editorial.** Closest to the four posters you originally shared: one large
field, a great deal of emptiness, one focal point. Also the cheapest to build,
because it deletes components rather than adding them, and the fastest, because
there is nothing to composite. The risk is that it reads as unfinished rather
than as confident, and it gives grouping nothing to live in but rules.

**C — Elevated cards.** The safest and most conventional. Solid surfaces mean
contrast is guaranteed regardless of what the sky is doing behind them, which
none of the other three can promise. It is also the option that hides the most
sky, so the background work pays off least.

**D — Hybrid.** Keeps a machine voice for figures via a monospace face, so the
ledger still aligns for free and the tree canvas can keep dividing. Square
containers and 2px accents preserve continuity with the pixel sky rather than
arguing with it. Least fashionable of the four; most coherent with what is
already built.

## My read

D or A. D is the one where sky and foreground belong to the same object, and it
costs the least to get wrong. A is the more striking, and the only one that
would make someone ask what the app is, but it carries a performance question I
have not answered yet.

C is the one to pick only if contrast turns out to be a problem on a real device
in daylight — and that is worth checking before choosing anything else, because
it is the only option that survives it unchanged.
