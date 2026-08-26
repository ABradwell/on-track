# Visual direction — Dusk Ridge

Produced by a design panel on 2026-08-26: four independent directions, each
judged by two adversarial lenses (does it actually reduce intensity while
staying 8-bit; can it be built in this codebase), then synthesised. Ranked means
were atmosphere 6.5, subtraction 6.5, paper 6.0, sparse-dark 5.0.

## Why this direction

Spine is Last Light (rank 1): one Skia sky behind the whole app, no frames, one
focal point per screen, detail invested in illustration rather than in borders.
It won because it deletes the mechanism of the density rather than recolouring
it, and because its skill-tree work is the only proposal that actually answers
"I still would like 8-bit, however of more detail."

Grafted in, from the judges' salvage lists:

From One Frame (rank 2) — the MVP staging, which is the single best structural
idea in any of the four and becomes phase 1 here: three backward-compatible
edits inside packages/pixel-ui remove 57 frames, 57 hard shadows and 23 button
rectangles without touching one call site. It makes the direction falsifiable on
the real device in an afternoon and revertible with one git revert. Also taken:
deleting `steel` from PixelText's Tone union so 17 call sites become compile
errors rather than a manual sweep; keeping the `border-t` above the net monthly
line as the one border in the app marking a real semantic division; capping
PixelSelect and routing overflow to a sheet; renaming `fontFamily.bold`.

From Almanac (rank 3) — the monospace argument for keeping Press Start 2P on
every digit (advance width equals the em, so figure columns right-align to the
pixel with no tabular feature and SkillTreeCanvas keeps wrapping by division);
progression encoded three ways at once, in fill, mark and relief, so it survives
greyscale and colourblindness; drawing the sky outside the pan/zoom Group in
screen space; the Hairline component and the ruled-list pattern.

From Night Field (rank 4) — the sharpest statement of the diagnosis, that at a
uniform 16px gap nothing groups so a border becomes the only available
separator; inverting PixelInput's numeric branch so a figure being typed is not
the smallest thing on the form; dormant tree edges dropped to a faint 2px so the
tree reads as a constellation rather than a circuit board; the two-pass
energised edge as bloom with no blur filter.

Dropped, because a judge showed it fails:

Silkscreen, in all three proposals that wanted it. The feasible lens measured
it: proportional, digit advances 0.750em except `1` at 0.625em, so a ledger
column stops right-aligning (it aligns today). At the specified 14px the
advances land on 10.50px and 8.75px, off the device grid. The headline claim
that figures get 75% larger in less horizontal room is inverted — £2,310 goes
from 48px to 68px. Figures stay Press Start 2P and get bigger instead, 8px to
16px, which is the legibility win without the font dependency or the 5-versus-S
gate.

Removing `4` from `extend.borderWidth` as a migration guard. I ran
resolveConfig: it is a no-op, `border-4` still emits 4px. The guard is real only
at theme level, so `borderWidth` and `fontSize` both move out of `extend`.

1px hairlines. The calm lens is right that no reference image contains a 1px
line and that a 1px border on a 3x Android panel is Material's weight, not a
poster's. Every rule in this system is 2px.

Collapsing the five deduction rows behind a tap. Rejected outright on the one
screen whose job is trust in a figure the repo itself flags as unverified, and
unnecessary once the banners and the route panel are gone.

The dusk-for-money / night-for-skills split, which was the spine's own risk 5
and which the feasible lens showed leaves a hard seam because the tree screen is
header + canvas + footer, so the canvas does not cover the backdrop. One ramp
everywhere; the tree canvas continues it in screen space.

Deleting five palette entries. `templates.ts:110` sets `themeColor: 'rust'` and
`themeColor` is typed `string`, so the promised compile error never fires and
`COLORS['rust']` resolves undefined at runtime. All sixteen names survive; three
are demoted to canvas-only illustration.

The hand-drawn sprite commission. Night Field conceded there is no version of it
that works with placeholder rectangles and no incremental path — a plan with no
shippable intermediate state gated on art nobody has drawn. The focal subject
here is generated from arithmetic: a stepped ridge, a seeded star field, and
eight warm 4x4 window rects. A later 16x16 sprite atlas via useImage with
FilterMode.Nearest is left as a documented door, drawable in Aseprite, not as
pixel-index arrays.

## Ground: dark

Dark, but a graded warm-dark rather than the flat near-black it is now. The
count of light references is the wrong way to read them.

What the four posters actually share is one large field of colour, a great deal
of emptiness, one small densely detailed subject, and detail invested in
illustration rather than in chrome. None of those four properties requires a
light ground. Two of the four are themselves dark or dark-dominant: the Star
Wars scene is a mostly empty starfield, and I Want To Believe is a dark
silhouetted treeline under a gradient. Shimonada's calm comes from the size of
its flat field and the smallness of its subject, not from its brightness. Every
one of those moves is available on a dark ground, and the direction that did
flip light scored lowest of the three judged on it.

Gold is the reason the flip is not cheap. #FFCC4D measures 1.6:1 on #F8F2E6. The
colour that currently means both money and done is simply invisible on paper,
and the light proposal had to delete it, split its two jobs across a green and
an ochre, and concede that completing a node becomes a quieter event than it is
today. That is not a palette adjustment, it is re-inventing the skill tree's
entire progression language and every money figure in the app to buy a ground
colour.

The flip also reaches well past the palette. app.json currently carries #0b0a13
in three places — backgroundColor, splash.backgroundColor and
android.adaptiveIcon.backgroundColor — plus userInterfaceStyle dark. Add
StatusBar, the expo-system-ui Android navigation bar, the keyboard, and the
Google Sign-In sheet inside AuthGate, and any of them landing dark against beige
reads as a bug. Staying dark and making #0b0a13 the sky's zenith means the
splash flows into the app with no seam and zero native config change, no
prebuild, no dev-client rebuild. And the product is two people checking their
finances in bed.

But the light references' real lesson is taken, and it is the part the current
app misses: #0b0a13 is not calm, it is empty. A flat near-black gives the eye no
field to rest on, which is precisely why every element had to wear a border to
be found. The fix is a graded dusk sky with genuine luminance range across the
viewport, and a silhouetted ridge at the bottom so the field has a horizon
rather than an edge. That is what "airy" actually means in all four references.

The gradient is bounded so it cannot repeat Night Field's failure, where steel
measured 1.12:1 over its own mid-sky and bone fell to 2.17:1 at the bottom. The
top 92% of the ramp stays inside a tight dark band, #0B0A13 to #2E2456, and
every text tone in the system is verified against #2E2456, the lightest stop
text can reach: mist 5.9:1, bone 11.4:1, gold 9.3:1, amber 6.5:1, sky 6.2:1,
ember 5.1:1 after a retune. The warm horizon at #8A4A3C lives only in the bottom
8% and is always covered by the ridge silhouette, so no text ever sits on it.

## Palette

| Token                         | Hex       | Role                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `void`                        | `#0B0A13` | Unchanged, and deliberately so: it is app.json backgroundColor, splash.backgroundColor and android.adaptiveIcon.backgroundColor, so keeping it means the sky's zenith is the splash colour and launch flows into the app with no seam and no native config change. Also the ridge silhouette, and text sitting on a gold button face. It stops being the screen background — that is now the gradient. |
| `ink`                         | `#191634` | Retuned from #16142a: bluer and one step lighter so a 40% wash reads as a surface over the mid sky rather than vanishing into it. This is the only grouping fill in the app, always as bg-ink/40 (wash) or bg-ink/90 (solid sheet). Never a border, never a full-opacity panel on a scrolling screen.                                                                                                  |
| `slate`                       | `#2B2A45` | Pressed states only (active:bg-slate). Never text, never a border, never a resting fill.                                                                                                                                                                                                                                                                                                               |
| `steel`                       | `#5A5878` | Retuned up from #4a4a6a. Every rule, divider, corner tick and unlit progress cell, always at 2px, never 1px and never 4px. Measures 2.40:1 against the mid sky stop, which is enough for a structural line and nowhere near enough for text. Deleted from PixelText's Tone union so the compiler forbids it: steel-on-void was 2.32:1 across 17 call sites.                                            |
| `mist`                        | `#A8A5C8` | Retuned up from #8d8bab, and the bump is load-bearing. Old value measured 3.73:1 over the darkest sky stop; this measures 5.91:1 over #2E2456, the lightest stop text can reach. All secondary text, body copy, captions, field labels, placeholders. Absorbs every place steel was wrongly used as text.                                                                                              |
| `bone`                        | `#E8E6F5` | Primary text, screen titles, section headings, the one important value in a group. 11.36:1 over the lightest sky stop. Never a fill, never a border.                                                                                                                                                                                                                                                   |
| `gold`                        | `#FFCC4D` | Two jobs and no more: money, and completion. The hero figure, the complete node body, the one filled button per screen, the focused input rule. 9.31:1 over the lightest sky stop. It currently carries eleven distinct meanings, which is why nothing on screen looks important. Never a panel border, never decoration.                                                                              |
| `amber`                       | `#F59E2C` | True but qualified. The unverified-tax caveat line, the in-progress node facet, the primary button's pressed fill, and the warm window lights on the ridge. 6.53:1. Never money, never an error, never a panel border.                                                                                                                                                                                 |
| `ember`                       | `#FF6F5E` | Retuned up from #e5533d, which measured 3.75:1 over the lightest sky stop and fails AA. This direction makes ember text-only — the red-bordered panels are deleted — so it has to pass as small text, and at 5.11:1 it does. Errors, negative figures, and the destructive text button. Never a fill, never a border.                                                                                  |
| `sky`                         | `#4DB4FF` | Text links and the available-node ring. Every former ghost button that becomes a link uses this. 6.18:1. Never a border, never a large fill.                                                                                                                                                                                                                                                           |
| `jade`                        | `#2F9E63` | Canvas only from here on. The complete-node lower facet and a completed goal bar. Never money — gold owns money.                                                                                                                                                                                                                                                                                       |
| `moss`                        | `#57C26A` | Canvas and SkyBackdrop only. The near canopy on the ridge silhouette, at 50% opacity. Zero call sites today; kept in the palette rather than deleted because deleting palette keys breaks templates.ts silently.                                                                                                                                                                                       |
| `deep`                        | `#2C6FD1` | Canvas only. The available-node body fill. Zero UI call sites, guarded by eslint.                                                                                                                                                                                                                                                                                                                      |
| `arcane`                      | `#A26BF0` | Canvas only. Branch tinting headroom. Loses its only current job, which was the PLACEHOLDER DATA panel border, and is removed from PixelText's Tone union.                                                                                                                                                                                                                                             |
| `rose`                        | `#F06A9B` | Canvas only. Branch tinting headroom.                                                                                                                                                                                                                                                                                                                                                                  |
| `rust`                        | `#8A4B2A` | Canvas only. The in-progress node body and the trunk rects on the ridge. Must not be deleted: packages/core/src/graph/templates.ts:110 sets themeColor: 'rust' and themeColor is typed string, not PaletteName, so removing it produces no compile error and COLORS['rust'] resolves undefined at runtime.                                                                                             |
| `SKY.dusk stop 0 (Skia only)` | `#0B0A13` | Zenith, at position 0. Identical to void so the splash-to-app handoff is seamless. Lives in a SKY const in tokens.ts, never in palette.cjs, so it is unreachable as a Tailwind class. The palette is interface; the sky is illustration; they are different things with different rules.                                                                                                               |
| `SKY.dusk stop 1 (Skia only)` | `#141232` | Position 0.45.                                                                                                                                                                                                                                                                                                                                                                                         |
| `SKY.dusk stop 2 (Skia only)` | `#1E1B44` | Position 0.75.                                                                                                                                                                                                                                                                                                                                                                                         |
| `SKY.dusk stop 3 (Skia only)` | `#2E2456` | Position 0.92. The lightest stop any text can reach, and therefore the ground every contrast ratio in this palette is measured against. The whole ramp above it stays inside a tight dark band so contrast is bounded by construction rather than by hope.                                                                                                                                             |
| `SKY.horizon (Skia only)`     | `#8A4A3C` | Position 1.0, the warm bottom 8%. Always covered by the void ridge silhouette, so no text ever sits on it. This is the one warm note in the app and it is the reason the ground reads as dusk rather than as a dark rectangle.                                                                                                                                                                         |
| `SKY.band (Skia only)`        | `#1B1838` | The Bayer 4x4 dither band drawn across the gradient joins, so the ramp reads as pixel art rather than as a CSS wash and so it cannot band visibly on a cheap Android panel.                                                                                                                                                                                                                            |

## Typography

**displayFont**

Press Start 2P, rationed hard. As display type it appears exactly twice per
screen: the screen title at 16px, and the one focal figure at 32px. It currently
carries display, title, stat and money, which is roughly twenty blocky strings
on the plan screen and is the single largest contributor to "clustered." Note
the rule is about display type, not digits — see figureFont. Blocky headings are
what makes the app shout; a right-aligned column of blocky numbers reads as a
data column, which is what the era did too.

**bodyFont**

Pixelify Sans. Regular at 16px with a 24px line height for body and 12px for
meta; Bold (already loaded as PixelifySans_700Bold) at 20px for every section
heading, in sentence case. This is the biggest single change and it removes
about 80% of the blocky caps on sight — 35 variant="title" call sites move here.
Before using the bold face, rename the Tailwind fontFamily key from `bold` to
`bodybold`: theme.fontFamily is replaced with a `bold` key while
theme.fontWeight is untouched and still defines bold: 700, so two .font-bold
rules are generated. I confirmed both exist in the resolved config. Nothing uses
font-bold today, so this proposal would be the first thing to trip it, and on
Android it would ask RN for a synthetic-bold variant of an already-bold bitmap
face.

**figureFont**

Press Start 2P, kept, and no third font is added. Two reasons, and the second is
the one that kills Silkscreen. First, the known one: Pixelify Sans draws 5
almost identically to S, so £350 reads as £3S0. Second, Press Start 2P is
monospaced with an advance width exactly equal to the em, so a column of right-
aligned figures aligns to the pixel with no tabular-numeral feature, and
SkillTreeCanvas's charsPerLine wrap is a division rather than a text
measurement. Silkscreen is proportional — digit advances 0.750em except `1` at
0.625em — so it breaks column alignment that works today, and at the proposed
14px its advances land on 10.50px and 8.75px, off the device grid, softening a
pixel face for exactly the reason SCALE_STEP snaps zoom to half steps. The
claimed win is also inverted: £2,310 goes from 48px today to 68px at a corrected
16px, not less. The real legibility fix is size, not face: figures go from 8px
to 16px, a 100% increase, at zero dependency cost. Sizes are 8 / 16 / 32, all
exact multiples of the 8px em grid Press Start 2P is drawn on. One documented
exception: `moneyInline` at 12px for a figure embedded in a sentence, which is
1.5 cells and the only off-grid size in the app. It is permitted inline and
banned in a column, and it needs a look on the real device at 3x — if it
fringes, the sentence gets restructured so the figure stands alone at 16px
rather than the size being fudged.

**caseRules**

Uppercase survives in exactly three interface places and one canvas place, and
nowhere else. Interface: the screen title (ON-TRACK, OUTGOINGS), filled and
quiet button labels, and node status chips (READY, COMPLETE, LOCKED). Canvas:
SkillTreeCanvas node labels keep label.toUpperCase(), because Press Start 2P
lowercase at 8px is mush and the wrap arithmetic depends on the monospace
advance. Everything else goes sentence case. Concretely: delete `uppercase` from
PixelText's label variant (16 call sites inherit the fix), rewrite the 35
variant="title" heading strings (TAKE-HOME becomes Take-home, MONTHLY SURPLUS
becomes Surplus this month), rewrite all 41 PixelButton labels, rewrite every
PixelInput label (WHAT IS IT becomes What is it), and rewrite the option-label
constants — FREQUENCIES in expenses.tsx, the pension and region sets in
income.tsx, the priority set in goals.tsx. Drop .toUpperCase() from
useMonthOptions and from the candidate titles at edit.tsx:113. Roughly 130
literals, and it is capitalisation judgement rather than mechanical, so budget
for it honestly. Add letterSpacing: { normal: 0, wide: 1, wider: 2 } in px to
the theme and use tracking-wide on the uppercase runs; do not rely on Tailwind's
default em-based tracking, which is a rough edge in NativeWind on React Native.

**scale**

Move fontSize and lineHeight out of `extend` to theme level, so deleted steps
are actually gone rather than silently resolving to a rem default (I confirmed
text-2xl still resolves to 1.5rem today because fontSize sits under extend).
fontSize: { '2xs': 8, sm: 12, base: 16, lg: 20, xl: 24, '2xl': 32 }. lineHeight:
{ 3: 12, 4: 16, 5: 20, 6: 24, 7: 28, 10: 40 }. Roles: screen title font-display
text-base (16); focal figure font-display text-2xl (32); section heading font-
bodybold text-lg leading-6 (20/24); body font-body text-base leading-6 (16/24);
meta and captions font-body text-sm leading-5 (12/20); ledger figures font-
display text-base (16); inline figures font-display text-sm (12); canvas node
labels Press Start 2P 8px. PixelText's variant map becomes display / figure /
heading / body / meta / money / moneyInline; `title`, `stat` and `label` are
deleted, which turns 56 call sites into compile errors and enumerates the sweep
for you.

## Spacing rules

- Three intervals and only three. 8px (gap-2) binds a label to its value inside a group. 24px (gap-6) separates groups within a section. 48px (gap-12) separates sections. Every one already exists in the spacing scale, so no config change is needed for the rhythm itself.
- Delete `gap: 16` from every contentContainerStyle. This is the root cause, not a symptom: at a uniform gap nothing groups, so a border becomes the only available separator, which is exactly why every element ended up wearing one. Replace with paddingHorizontal 24, paddingTop insets.top + 48, paddingBottom insets.bottom + 96, and no gap at all — sections carry explicit mt-12.
- A group is defined by having more air around it than inside it. Two equal gaps in a row are always a bug: 24 inside a 48 is correct, 16 next to 16 is not.
- At least 35% of a screen's first viewport must be uninterrupted sky. Enforced by cutting or relocating content, never by shrinking gaps. If a screen cannot meet it, something moves to another route.
- At most three content groups above the fold. On the plan screen that is header, focal figure, and take-home; goals scroll below.
- Exactly one focal element per screen: one `focal` block carrying corner ticks, containing one variant="figure" at 32px. One `display` and one `figure` per screen, no more.
- At most one filled (gold) button per screen, on the action that spends money or completes a node. Everything else is a link or a quiet button. index.tsx currently renders five bordered buttons and drops to zero filled plus four links.
- Every rule, divider, corner tick and border in the app is 2px. Never 1px — that is Material's weight and no reference image contains one. Never 4px — that is NES chrome and at Android 2.75x it is eleven physical pixels. 2px is the art-pixel weight.
- A wash never contains a wash. bg-ink/40 nests zero levels deep; if two surfaces would stack, the inner one becomes plain content on air.
- Panel padding is p-4 on wash and solid surfaces only. Content sitting directly on the sky gets px-0 — there is nothing to inset it from.
- Every screen ends with 96px of empty sky below the last element. That is the page margin, and it is the cheapest way to make a dense screen feel calm. It also lets the last card pass behind the ridge silhouette as it scrolls, which is a better scroll edge than a hard cut.

## Component changes

### packages/pixel-ui/palette.cjs

All sixteen names survive; four values are retuned in place (ink, steel, mist,
ember) and nothing is added or removed. Deleting entries is specifically
rejected: templates.ts:110 sets themeColor: 'rust' against a `string` type, so a
deletion produces no compile error and COLORS['rust'] resolves undefined at
runtime. Rewrite the header comment to state the new rule: sixteen interface
colours, of which six (jade, moss, deep, arcane, rose, rust) are canvas-only
illustration and must never appear as a Tailwind class. The gradient's six
values do not live here at all — they live in a SKY const in tokens.ts and are
unreachable as a class. That split is the clean answer to "resist a seventeenth
colour": the palette is interface, the sky is illustration.

```
void:'#0B0A13', ink:'#191634', slate:'#2B2A45', steel:'#5A5878', mist:'#A8A5C8', bone:'#E8E6F5', gold:'#FFCC4D', amber:'#F59E2C', ember:'#FF6F5E', jade:'#2F9E63', moss:'#57C26A', sky:'#4DB4FF', deep:'#2C6FD1', arcane:'#A26BF0', rose:'#F06A9B', rust:'#8A4B2A'
```

### packages/pixel-ui/src/tokens.ts **(breaking)**

Delete SHADOW_OFFSET, SPACE and FONTS outright — I grepped, all three are
exported, documented and referenced nowhere, and SHADOW_OFFSET is the worst of
them because PixelPanel and PixelButton both hardcode 4 so the token was already
a lie. Add LIFT = 2 and actually consume it in PixelButton. Add the SKY const.
Restructure NODE_STATE_COLORS from flat {fill, border, text} into a facet-plus-
mark-plus-relief shape, so the canvas can encode progression three ways and it
survives greyscale and colourblindness.

```
export const LIFT = 2 export const SKY = { stops: ['#0B0A13','#141232','#1E1B44','#2E2456','#8A4A3C'], positions: [0, 0.45, 0.75, 0.92, 1], band: '#1B1838', } as const export const NODE_STATE_COLORS = { locked: { body: COLORS.ink, hi: COLORS.slate, lo: COLORS.void, text: COLORS.steel, opacity: 0.5, mark: 'none', lift: false }, available: { body: COLORS.deep, hi: COLORS.sky, lo: COLORS.void, text: COLORS.bone, opacity: 1, mark: 'ring', lift: false }, in_progress: { body: COLORS.rust, hi: COLORS.amber, lo: COLORS.void, text: COLORS.bone, opacity: 1, mark: 'notch', lift: true }, complete: { body: COLORS.gold, hi: '#FFF3C4', lo: COLORS.amber, text: COLORS.gold, opacity: 1, mark: 'starburst', lift: true }, } as const
```

### apps/mobile/tailwind.config.js **(breaking)**

Three structural fixes plus the type scale. (1) fontFamily.bold is renamed
bodybold, because theme.fontFamily is replaced with a `bold` key while
theme.fontWeight still defines bold: 700, so .font-bold would carry both a
family and a synthetic weight — I confirmed both in the resolved config. (2)
borderWidth moves from `extend` to theme level so border-4 genuinely stops
generating and a half-finished migration fails to compile. I verified that
removing 4 from extend is a no-op: the resolved scale still contains 4:'4px'
from Tailwind's defaults. (3) fontSize and lineHeight move to theme level for
the same reason — under extend, a stale text-2xl silently resolves to 1.5rem
instead of erroring. borderRadius: { none: 0 } stays; square corners are the
part of the 8-bit language worth keeping.

```
theme: { colors: { transparent: 'transparent', ...palette }, spacing: { 0:0, px:1, 1:4, 2:8, 3:12, 4:16, 5:20, 6:24, 7:28, 8:32, 10:40, 12:48, 14:56, 16:64, 20:80, 24:96 }, borderRadius: { none: 0 }, borderWidth: { 0: '0px', 2: '2px', DEFAULT: '2px' }, fontFamily: { display:['PressStart2P_400Regular'], body:['PixelifySans_400Regular'], bodybold:['PixelifySans_700Bold'] }, fontSize: { '2xs':8, sm:12, base:16, lg:20, xl:24, '2xl':32 }, lineHeight: { 3:12, 4:16, 5:20, 6:24, 7:28, 10:40 }, letterSpacing: { normal: 0, wide: 1, wider: 2 }, extend: {}, }
```

### PixelPanel **(breaking)**

The component's entire reason to exist is deleted, and this one change removes
roughly forty hard borders and forty offset shadows from the app. Out go the
`raised` shadow View, `border-4`, the BORDERS map, DEFAULT_BORDER, the
`borderTone` prop, and the long comment about two border-color utilities
resolving by stylesheet order — which becomes moot when there is one border tone
left in the codebase. Keep the file path and export name so imports across 12
files never move, but the three tones change meaning from ink/slate/void to
none/wash/solid, which makes 40 explicit tone= props into compile errors and
enumerates the sweep. New `focal` prop draws the corner ticks. Of the 57 call
sites, 15 pass raised={false} to whisper and 19 pass borderTone to shout — 60%
of them exist only to be quieter or louder than the default, and every one is
deleted by this change plus the banner rules.

```
const FILLS: Record<Tone, string> = { none: '', wash: 'bg-ink/40 p-4', solid: 'bg-ink/90 p-4' } // tone defaults to 'wash' <View className={`${FILLS[tone]} ${className}`} {...rest}> {focal ? <CornerTicks /> : null} {children} </View> // CornerTicks: four 12px absolutely positioned Views, 2px edges on two sides each <View className="absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-steel" pointerEvents="none" /> <View className="absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-steel" pointerEvents="none" /> <View className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-steel" pointerEvents="none" /> <View className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-steel" pointerEvents="none" /> // Sweep: tone="slate" -> tone="wash"; tone="ink" raised={false} -> tone="none"; // every borderTone="ember"/"arcane" panel is deleted in favour of a line of toned text. // Smoke-test bg-ink/40 on this component before it is load-bearing on nine screens: // NativeWind 4 resolves colour opacity modifiers to rgba and it works with a hex // palette set via `colors:` replace, but confirm it once on the device.
```

### PixelText **(breaking)**

Variant map rewritten and renamed rather than extended, so `tsc --noEmit`
(already in package.json) enumerates all 56 stale call sites. `title` becomes
`heading` in Pixelify Bold 20px sentence case — the single change that de-shouts
the app, and it covers 35 sites. `label` becomes `meta` and loses `uppercase`
(16 sites). `stat` merges into `figure` (5 sites). `money` moves from Press
Start 2P 8px to Press Start 2P 16px, a 100% size increase with no new font.
`display` drops from 22px to 16px, because it is now a quiet screen title above
a loud focal figure rather than the loudest thing on screen. `steel` and
`arcane` are removed from the Tone union, which turns 17 more call sites into
compile errors and fixes a genuine 2.32:1 contrast failure rather than papering
over it. Keep the separate `tone` prop and its comment verbatim: that reasoning
about duelling colour utilities is correct and still applies.

```
const VARIANTS: Record<Variant, string> = { display: 'font-display text-base', figure: 'font-display text-2xl', heading: 'font-bodybold text-lg leading-6', body: 'font-body text-base leading-6', meta: 'font-body text-sm leading-5', money: 'font-display text-base', moneyInline: 'font-display text-sm', } const DEFAULT_TONE: Record<Variant, Tone> = { display:'bone', figure:'gold', heading:'bone', body:'mist', meta:'mist', money:'bone', moneyInline:'bone', } // Tone union: 'bone' | 'mist' | 'gold' | 'amber' | 'ember' | 'sky' | 'jade' | 'void' // steel and arcane deleted.
```

### PixelButton **(breaking)**

border-4 is deleted and the shadow sibling survives on exactly one tone. The
calm lens is right that a flat face shifting 2px over nothing reads as a
rendering glitch and that the component's own comment says the shadow was doing
the work — so the offset is kept where it is earned and removed everywhere else.
`primary` keeps a 2px hard offset (down from 4) consuming the new LIFT token
instead of hardcoding, and keeps the press translation into it. `ghost` becomes
`quiet` with no shadow and no translate, just a fill swap. `danger` is deleted
as a filled tone and becomes `destroy`, ember text. A new `link` tone absorbs
most of what ghost was doing: 23 of the 41 buttons are navigation (Back, Edit,
Manage, Trees, Me, Close, Unlink), and navigation is not a physical object.
Labels move to sentence case except primary and quiet, which stay uppercase with
tracking-wide.

```
const TONES = { primary: { face: 'bg-gold px-4 py-3', text: 'text-void', press: 'bg-amber', lift: true }, quiet: { face: 'bg-ink/60 px-4 py-3', text: 'text-bone', press: 'bg-slate', lift: false }, link: { face: 'px-0 py-3', text: 'text-sky', press: 'opacity-60', lift: false }, destroy: { face: 'px-2 py-3', text: 'text-ember', press: 'opacity-60', lift: false }, } // primary only: <View className="absolute bg-void" style={{ left: LIFT, top: LIFT, right: -LIFT, bottom: -LIFT }} pointerEvents="none" /> // face: style={{ transform: [{ translateX: pressed ? LIFT : 0 }, { translateY: pressed ? LIFT : 0 }] }} // primary/quiet label: <PixelText variant="meta" className={`text-center uppercase tracking-wide ${t.text}`}> // link/destroy label: <PixelText variant="body" className={t.text}> (sentence case) // link and destroy get hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}; py-3 + leading-6 already clears 44px.
```

### PixelInput

The 4px box becomes a bottom rule. I am overruling the existing comment that a
focus underline reads as modern: the Material tell is the animated expanding
underline plus the floating label, neither of which is proposed here — a static
2px hard-ended rule with a sentence-case label parked above it is a DOS
installer field, which is period-correct and far quieter than a box inside a
box. The `numeric` prop keeps its job and its comment, but inverts: font-display
text-xs (10px) becomes font-display text-base (16px), so a figure being typed is
body-sized rather than the smallest thing on the form. That is indefensible
today and it is a one-line fix. placeholderTextColor moves from steel to mist,
since steel is demoted to rules only and is invisible over the wash.

```
const rule = error ? 'border-ember' : focused ? 'border-gold' : 'border-steel' <View className={`flex-row items-center border-b-2 bg-ink/40 px-3 py-2 ${rule}`}> {prefix ? <PixelText variant="money" tone="mist" className="mr-2">{prefix}</PixelText> : null} <TextInput className={`flex-1 text-bone ${numeric ? 'font-display text-base' : 'font-body text-base leading-6'}`} placeholderTextColor={COLORS.mist} selectionColor={COLORS.gold} /> </View> // label: <PixelText variant="meta" className="mb-2"> (sentence case: "What is it", not "WHAT IS IT") // error: <PixelText variant="meta" tone="ember" className="mt-2">
```

### PixelSelect

Two changes, and the second is structural rather than cosmetic. First, options
lose border-4 entirely; fill alone carries selection, which is both quieter and
clearer than a gold border on a slate fill, and the gap tightens from 8px to 4px
so a row reads as one segmented control rather than three separate chips.
Second, and this is the bigger win: cap inline options at six and route anything
longer to PixelOptionSheet. goals.tsx currently renders 36 month options plus a
no-deadline option as 37 four-pixel-bordered chips — the densest single thing in
the app, which no amount of restyling fixes. It becomes three chips (No
deadline, In 6 months, In 12 months) plus a "Pick a month" link. Same treatment
for the prerequisite picker at edit.tsx:108, where the options are every other
node in the tree. Keep the always-visible principle and its comment for the
short fixed sets it was written for.

```
// selected: 'bg-gold px-3 py-2' + <PixelText variant="meta" tone="void" className="uppercase tracking-wide"> // unselected: 'bg-ink/50 px-3 py-2 active:bg-slate' + <PixelText variant="meta" tone="mist" className="uppercase tracking-wide"> // container: 'flex-row flex-wrap gap-1' // overflow: if (options.length > 6) render the first N inline plus // <PixelButton tone="link" label="Pick a month" onPress={openSheet} /> // and in __DEV__ warn when options.length > 6 and no sheet handler is passed.
```

### PixelOptionSheet (new, packages/pixel-ui/src/components/PixelOptionSheet.tsx)

Written because the PixelSelect cap is otherwise blocked: I grepped and there is
no Modal, Portal or sheet primitive anywhere in the codebase, so "route long
lists to a modal" was hand-waving in every proposal that said it. React Native's
own Modal is core, so this needs zero new dependencies and is about 70 lines. It
is the only place in the app with an opaque full-strength surface, because it
sits over content rather than in it.

```
<Modal transparent animationType="fade" visible={open} onRequestClose={onClose}> <Pressable className="absolute bottom-0 left-0 right-0 top-0 bg-void/80" onPress={onClose} /> <View className="absolute bottom-0 left-0 right-0 border-t-2 border-steel bg-ink px-6 pb-12 pt-6"> <PixelText variant="heading" className="mb-6">{title}</PixelText> <ScrollView className="max-h-80"> {options.map(o => ( <Pressable key={o.value} onPress={() => { onChange(o.value); onClose() }} className="flex-row items-center gap-3 border-b-2 border-steel/40 py-3 active:bg-slate"> <View className={o.value === value ? 'h-2 w-2 bg-gold' : 'h-2 w-2 border-2 border-steel'} /> <PixelText variant="body" tone={o.value === value ? 'bone' : 'mist'}>{o.label}</PixelText> </Pressable> ))} </ScrollView> </View> </Modal>
```

### PixelProgressBar **(breaking)**

Loses the 2px steel border, the void track fill and the p-px; gains two segments
and drops to 8px tall. Keeps the discrete-cell principle and its comment, which
is right — a smooth fill really is the most modern-looking thing you can put on
screen. A 12px bordered tank is chrome; a row of twelve 8px dashes with no
container is atmosphere. Unlit cells go translucent so the sky shows through
them, which is what stops an empty bar reading as a black slot. Segment default
goes from 10 to 12 so a year of monthly cells maps cleanly. The ember tone is
deleted: a progress bar is never an error.

```
<View className={`flex-row ${className}`}> {Array.from({ length: segments }, (_, i) => ( <View key={i} className={`h-2 flex-1 ${i < lit ? FILLED[tone] : 'bg-steel/25'}`} style={{ marginRight: i === segments - 1 ? 0 : 1 }} /> ))} </View> // segments = 12 by default // const FILLED = { gold: 'bg-gold', jade: 'bg-jade', sky: 'bg-sky' }
```

### Hairline (new, packages/pixel-ui/src/components/Hairline.tsx)

A one-line component, added because the divider pattern currently appears inline
as `border-t-2 border-steel` in index.tsx and will be needed in every ruled list
on every screen once the panels are gone. It is the workhorse of the direction:
it is what a former PixelPanel boundary becomes. Height is set through the style
prop rather than a class because the spacing scale has no 2px step and an
arbitrary value would be the only one in the file.

```
export function Hairline({ className = '' }: { className?: string }) { return <View className={`bg-steel/40 ${className}`} style={{ height: 2 }} /> } // Section heading: <PixelText variant="heading" /> then <Hairline className="mt-2" /> // Ledger row separator: <Hairline className="bg-steel/20" />
```

### SkyBackdrop (new, apps/mobile/src/canvas/SkyBackdrop.tsx)

The whole atmosphere budget in one file. A single Skia Canvas at absolute fill,
mounted ONCE in app/_layout.tsx between GestureHandlerRootView and the Stack, so
there is exactly one full-screen Canvas in the app rather than one per screen,
it never remounts on navigation, and it does not scroll — content moves through
a fixed atmosphere. Mounting it in the layout rather than per-screen also dodges
a real bug: every screen currently returns a ScrollView as its root, so an
absolutely-filled Canvas placed inside one would size to the content, not the
viewport. Skia rather than expo-linear-gradient for three reasons: expo-linear-
gradient is not a dependency and adding it means a prebuild, Skia 2.6.2 already
is one, and only Skia can draw the ramp, the dither and the silhouette in the
same pass. This is also where the app's one small illustrated subject lives, and
it is generated from arithmetic so it needs no artist: a stepped ridge, warm
window lights, and a seeded star field.

```
// _layout.tsx: <View className="flex-1"><SkyBackdrop /><Stack screenOptions={{ headerShown:false, animation:'fade', contentStyle:{ backgroundColor:'transparent' } }} /></View> <Canvas style={StyleSheet.absoluteFillObject} pointerEvents="none"> <Rect x={0} y={0} width={w} height={h}> <LinearGradient start={vec(0,0)} end={vec(0,h)} colors={SKY.stops} positions={SKY.positions} /> </Rect> <Path path={starsFaint} color={COLORS.bone} opacity={0.15} /> <Path path={starsMid} color={COLORS.bone} opacity={0.30} /> <Path path={starsBright} color={COLORS.bone} opacity={0.55} /> <Path path={ditherBand} color={SKY.band} /> <Path path={canopy} color={COLORS.moss} opacity={0.5} /> <Path path={ridge} color={COLORS.void} /> <Path path={windows} color={COLORS.amber} opacity={0.6} /> </Canvas> // Every one of those Paths is built ONCE in useMemo from a fixed integer LCG seed // (so they never re-roll on re-render) as a single Skia.Path.Make() with addRect per // cell. Six rows of 4px Bayer cells across a 400px screen is ~540 rects: unusable as // 540 elements, free as one path. Same for ~60 stars per tier and the ridge treads. // ridge: 8px treads at seeded heights, pinned to the bottom of the viewport, filled // void so it reads as the same black the app launches on. // windows: eight 4x4 rects sitting just above the ridge line. That plus the star field // is the focal illustration — Shimonada's move at zero asset cost. // GestureHandlerRootView keeps backgroundColor: COLORS.void as the pre-paint fallback.
```

### apps/mobile/app/_layout.tsx and app.json

app.json is untouched. That is the point of keeping void at #0b0a13:
backgroundColor, splash.backgroundColor, android.adaptiveIcon.backgroundColor
and userInterfaceStyle: dark all stay, so there is no prebuild, no dev-client
rebuild, and no flash of the wrong ground at launch. _layout.tsx changes in
three places only: wrap the Stack in a flex-1 View with SkyBackdrop as its first
child, change contentStyle backgroundColor from COLORS.void to 'transparent',
and add animation: 'fade' so route changes do not slide content across a fixed
sky. useFonts is unchanged — no new font is added, which is the whole point of
keeping Press Start 2P for figures. Separately, delete `bg-void` from all 17
screen roots (className="flex-1 bg-void" becomes className="flex-1"), or the sky
is covered by a black rectangle.

```
<GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.void }}> ... <AuthGate> <View className="flex-1"> <SkyBackdrop /> <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} /> </View> </AuthGate>
```

### Screen shell (new, apps/mobile/src/components/Screen.tsx)

Lift it into one component. The padding and gap decisions are the whole
direction and they are currently copy-pasted across index.tsx, expenses.tsx,
player.tsx and trees.tsx with identical values, which means the spacing rules
would drift on day two. This is also where the 35%-sky rule is enforceable in
one place rather than as prose on nine screens.

```
<ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 24, paddingTop: insets.top + 48, paddingBottom: insets.bottom + 96, }} keyboardShouldPersistTaps="handled" > // no `gap` at all — sections carry explicit mt-12 (48px) // no bg-void — the sky shows through
```

### eslint guard for canvas-only colours

The Skia-only colours (jade, moss, deep, arcane, rose, rust) stay in palette.cjs
because deleting them breaks templates.ts silently, which means bg-moss and
text-rose would keep working. A convention alone will not hold. The rule must
match TemplateElement as well as Literal: every className in PixelPanel,
PixelButton, PixelInput and PixelProgressBar is built with backticks, which is
exactly where a stale class would appear, and a Literal-only rule misses all of
them.

```
// .eslintrc.js 'no-restricted-syntax': ['error', { selector: "Literal[value=/\\b(bg|text|border)-(jade|moss|deep|arcane|rose|rust)\\b/]", message: 'jade, moss, deep, arcane, rose and rust are canvas-only illustration colours.' }, { selector: "TemplateElement[value.raw=/\\b(bg|text|border)-(jade|moss|deep|arcane|rose|rust)\\b/]", message: 'jade, moss, deep, arcane, rose and rust are canvas-only illustration colours.' }, ]
```

### SkillTreeCanvas (apps/mobile/src/canvas/SkillTreeCanvas.tsx) **(breaking)**

Constants and structure. GAP_Y 56 to 96 and GAP_X 28 to 48 — a two-constant edit
and the single cheapest sparseness win in the project. NODE_WIDTH stays 104 but
the label moves out from inside the node, so charsPerLine is recomputed against
the full slot width rather than the padded interior. BORDER as a border concept
is deleted; nodes are drawn as facets. MIN_SCALE rises from 0.5 to 0.75, because
an 8px label at 0.5 is 4px and unreadable. SCALE_STEP and its comment stay
exactly as they are and matter more now that there is real sprite work to keep
crisp. Full treatment is in the skillTree field.

```
const GAP_X = 48 const GAP_Y = 96 const MIN_SCALE = 0.75 const SCALE_STEP = 0.5 // unchanged, and the comment stays const LABEL_GAP = 8 // sprite bottom to label baseline // charsPerLine = Math.floor(NODE_WIDTH / FONT_SIZE) = 13, up from 11
```

## Screen layouts

### Plan screen (apps/mobile/app/index.tsx) — eight framed surfaces to three sections

48px of sky, then the header: ON-TRACK in Press Start 2P 16px bone, with "Your
route forward" in mist 12px beneath. ME and TREES stop being bordered ghost
buttons and become sky-coloured text links right-aligned on the title's
baseline. Both banner panels are deleted as panels. PLACEHOLDER DATA becomes one
line of mist 12px in the header subtitle slot that already exists — "Placeholder
data, not yours" — and the full sentence moves to docs. UNVERIFIED TAX YEAR is
not deleted, because the tax tables genuinely are seeded rather than checked
against gov.uk; it moves to its point of use instead of the top of the flow.
That alone reclaims about 180px above the fold and stops two saturated frames
competing with the content. 48px, then the focal block, the only thing on this
screen with corner ticks: "Surplus this month" in mist 12px, the figure in Press
Start 2P 32px gold (ember when negative), then "after £2,310 of outgoings" in
body 16px mist with the inner figure as variant="moneyInline" 12px bone. The
RECOMMENDED ROUTE panel is deleted as a panel and its ROUTE_LABELS value plus
comparison.rationale become the caption directly under this figure, because it
is an explanation of that number and never needed its own frame. "Edit
outgoings" becomes a link. 48px, then "Take-home" as a Pixelify Bold 20px
heading with "Edit" as a link on the same row, a Hairline beneath, then every
deduction row on open ground at py-2: label in body 16px mist left, figure in
money 16px right. All rows stay visible — collapsing three of them behind a tap
is rejected on the one screen whose job is trust in a figure the repo itself
flags as unverified. Then the one surviving border in the app, `border-t-2
border-steel mt-4 pt-4`, above Net monthly in gold — it marks where deductions
stop and the result starts, which is the convention of every payslip ever
printed and the one thing spacing cannot express. Directly beneath it, the tax
caveat as a single tappable amber 12px line: "2026/27 rates unchecked", opening
PixelOptionSheet with the full sentence. One line where there were three, at the
moment it matters rather than before the content. 48px, then "Goals" as a
heading with "Manage" as a link on the same row, Hairline beneath, then goal
cards as tone="wash" surfaces at gap-6. Inside a card: name in heading 20px
bone, saved-of-target in money 16px gold (formatPenceCompact if it does not fit
on one line), the 8px twelve-cell bar, then This month and Lands as two rows in
body against money. No border, no shadow, no ticks — the focal block owns those.
The Deadline row moves to the goal detail screen. paddingBottom is insets.bottom

- 96 so the last card passes behind the ridge silhouette as it scrolls, which is
  a better scroll edge than the current hard cut. First viewport goes from roughly
  zero percent sky to about 45 percent.

### Form screen (apps/mobile/app/expenses.tsx) — the panel-per-field and panel-per-row patterns both go

OUTGOINGS in Press Start 2P 16px with "Back" as a link. 48px, then the focal
block with corner ticks: "Total per month" in mist 12px over the total in Press
Start 2P 32px gold, with the weekly-spreading caveat in body 16px mist beneath —
that sentence is worth keeping, it prevents a real misreading. The tone="slate"
panel around it is deleted. 48px, then the ADD AN OUTGOING panel is deleted as a
panel and becomes "Add an outgoing" as a Pixelify Bold 20px heading over a
Hairline, with the three fields sitting directly on the sky at gap-6. Labels go
sentence case: "What is it", "Amount", "How often". The amount field keeps
prefix="£" and numeric, now rendering at 16px Press Start 2P rather than 10px,
so the figure being typed is body-sized. FREQUENCIES becomes Monthly / Weekly /
Annual as three unbordered chips. The "That is X a month" hint sits 8px under
the chips so it reads as belonging to them. "Add" stays the one filled gold
button on this screen, because it is the primary action and this is the screen
that earns one. The ember-bordered error panel becomes a line of ember 12px text
under the button. 48px, then "Current" as a heading over a Hairline, then the
list becomes a ledger rather than N boxed panels with N bordered danger buttons.
Each row: py-3, label in heading 20px bone, the monthly figure in money 16px
gold, the frequency in mist 12px sentence case (it currently renders raw
"monthly" through an uppercasing label variant), and removal as a destroy-tone ×
glyph right-aligned with hitSlop. Rows separated by a Hairline at bg-steel/20,
not a box each. Six expenses go from six framed panels carrying twelve borders
and six shadows to six ledger lines. The same treatment applies to income.tsx,
which loses three of its six panels outright and puts the net-pay readout in the
focal slot.

### Tree screen (apps/mobile/app/tree/[id]/index.tsx) — the canvas becomes the whole composition

The header collapses to one 44px row: the tree name in Pixelify Bold 20px, the
8px twelve-cell bar beneath it, and "7 of 24 · 340 XP" with the digits in
moneyInline 12px and the words in mist 12px. EDIT and BACK become links. One
Hairline under the row. The error slab at line 89 becomes a line of ember text
in that header. The canvas takes everything else, edge to edge. Critically, it
draws the same SKY.stops ramp in screen space, outside the pan/zoom Group, so
the header and footer sit on SkyBackdrop and the canvas continues it with no
visible join. This is the seam the spine's own dusk-for-money / night-for-skills
split would have left, because this screen is header + flex-1 canvas + footer
and the canvas does not cover the backdrop. One atmosphere, not two. When
nothing is selected there is no panel at all — the raised={false} hint box that
currently occupies about 90px regardless goes, replaced by a single centred mist
12px line, "Pinch to zoom, drag to pan", with the star field showing through.
When something is selected, a tone="solid" surface (bg-ink/90) pins above
insets.bottom + 16 with a 2px steel top rule, sliding over the canvas rather
than shrinking it. Inside: node title in heading 20px, status as an uppercase
chip in meta 12px tracking-wide tinted by STATUS_TONE (locked moves from steel
to mist, which is currently 2.12:1 and illegible), description in body 16px,
prerequisites in mist 12px sentence case ("Needs Piercing, Sawing", not "NEEDS
PIERCING, SAWING"), and the XP figure in money 16px gold. COMPLETE is the one
filled gold button; START and UNDO are quiet. Keep the Haptics.notificationAsync
call on advance exactly as it is — a node unlocking is the moment worth feeling,
and it now carries weight a gold slab used to.

### friends.tsx — a screen styling cannot fix, so it splits

This is the screen no proposal specced and it is the one that would land muddier
than it is today under a mechanical sweep: ten PixelPanel call sites and four
peer sections (privacy note, requests, find someone, following, activity) with
no natural focal point, so it would get a blanket tone="wash" pass, keep all ten
stacked surfaces, lose the borders separating them, and become borderless boxes
floating on a gradient with nothing holding the composition. Under a one-focal-
point rule this screen has nothing to put in the focal slot, which is the honest
signal that it is two screens. Split it. Following becomes the route: the search
field is the focal block (corner ticks, one filled "Follow" button), with the
follow list beneath it as a ledger of Hairline-separated rows rather than a
panel each. Activity moves to a new route, apps/mobile/app/activity.tsx, reached
from the player screen. Requests become one tappable mist 12px line with a count
on the following screen, opening PixelOptionSheet. The privacy note at line 107,
currently a whole panel explaining what followers can see, demotes to a caption
line under the Following heading, because it is reference information rather
than a warning. This is listed as a layout because the fix is structural:
dressing it in less chrome only makes it read as flat rather than as calm.

### goals.tsx and tree/[id]/edit.tsx — the chip explosion

goals.tsx:194, fed by useMonthOptions at goals.tsx:41, renders 36 month options
plus a no-deadline option as 37 chips, each with a 4px border, inside a bordered
panel. It is the densest single element in the app and no restyling fixes it.
The deadline field becomes three chips — No deadline, In 6 months, In 12 months
— plus a "Pick a month" link opening PixelOptionSheet, which deletes 33 chips
from one screen. edit.tsx:108 is worse, because its options are every other node
in the tree, so a 20-node tree draws 19 bordered chips per expanded node card;
same treatment, a "Add a prerequisite" link into the sheet. Otherwise both
screens follow the standard shell: header with a link, one focal block, headings
over Hairlines, fields at gap-6 on open sky, one filled button. edit.tsx's
repeating editable cards become tone="wash" surfaces at gap-6 with no ticks — a
screen of N identical cards has no natural focal point, and the honest answer
there is that the focal slot goes to the tree title and completion figure at the
top rather than being forced onto one card.

## Skill tree

This is where the user's actual request lives — "I still would like 8-bit,
however of more detail" — so the canvas gets more craft while the interface gets
less. Two structural moves carry everything, and both fix bugs the current file
would otherwise introduce. First, the sky is drawn OUTSIDE the pan/zoom Group,
in screen space: a full-bleed Rect with a LinearGradient over SKY.stops,
matching SkyBackdrop exactly so header and footer join it invisibly. Inside the
transform, the ramp would pan with the content and the dither would blur under
pinch — which is precisely what the file's own SCALE_STEP comment exists to
prevent. Second, a star field in its own Group at 15% of the tree's transform,
[{translateX: tx*0.15},{translateY: ty*0.15}] via a separate useDerivedValue
with no scale, giving two-layer parallax for the cost of one extra Group. About
sixty stars at 1px and 2px, deterministic from a fixed integer seed so they
never re-roll on re-render, built as three prebuilt Paths by opacity tier rather
than sixty elements. Below them, six rows of Bayer 4x4 dither in SKY.band as a
single prebuilt Path, and at the bottom of the world bounds a stepped sawtooth
ridge of 8px treads at heights seeded from the tree id, so every tree has its
own skyline and the constellation grows out of a ridge rather than floating in a
void. Air first, because it is the cheapest win and needs no art: GAP_Y goes 56
to 96 and GAP_X 28 to 48. That two-constant edit is the single biggest change in
how sparse the tree feels, and it is worth landing on its own to test whether
sparseness is actually what the user wants before any sprite work. Nodes stop
being rectangles. Each becomes a 16x16 pixel-art gem drawn as one axis-aligned
stepped Skia Path and scaled 4x to 64px: a body fill, a 2px highlight facet on
the upper-left, and a 2px shadow facet on the lower-right. Three values instead
of one is what makes a shape read as an object rather than a box, and it is the
largest single difference between modern pixel art and flat NES chrome. The
critical move, and the load-bearing insight of the whole exercise, is that the
label comes OUT of the node and sits beneath the sprite. Getting the text out is
what lets the box stop being a box. It also relieves the wrapLabel machinery: a
label under a 64px sprite has the full 104px slot to itself, so charsPerLine
goes from Math.floor((104 - 16)/8) = 11 to Math.floor(104/8) = 13, and the
monospace-division comment stays exactly true because canvas labels remain Press
Start 2P at 8px uppercase — lowercase at 8px is mush and the wrap arithmetic
depends on the advance equalling the em. Progression is encoded three ways at
once — body colour, a mark, and relief — so it survives a greyscale screenshot
and a colourblind reader, which hue alone does not. Locked: ink body with slate
and void facets, a mist label (up from steel, currently 2.12:1 and illegible),
the whole Group at 0.5 opacity so it recedes into the sky instead of sitting
there as a grey block. Available: deep body with sky and void facets, bone
label, and a 2px stepped-diamond ring drawn 6px out. In progress: rust body with
amber and void facets, plus three 6x3 amber cells under the label as a started
notch, and a 2px void relief rect behind it. Complete: gold body with #FFF3C4
and amber facets, a gold label, a 2px relief rect, and a four-arm starburst of
single-pixel-wide 12px arms — the 8-bit shine, and the only celebratory flourish
anywhere in the app. Locked nodes nearly vanishing is what makes the unlocked
frontier legible without any glow at all. Edges stop being pipes. The stroked
Paths at strokeWidth 4 and 2 are deleted. The four waypoints are already
computed in edgePaths (startX,startY then startX,midY then endX,midY then
endX,endY), so walk those three segments at a fixed step and emit 2x2 dots into
one Path per edge state: dormant edges get steel at 0.35 opacity every 12px,
energised edges get gold every 8px with the dot alternating 2px and 3px along
the run so it reads as current flowing toward the frontier. Pure arithmetic, no
path measurement. Under the energised dot path, one pass of 6px gold at 10%
opacity along the same waypoints — bloom with no blur filter, which is the
correct idiom for the era and costs one extra Path. Dropping dormant edges to a
faint dotted line is what turns the tree from a circuit board into a
constellation, and it keeps the `energised` concept and its comment, which is
the best idea already in the file. MIN_SCALE rises from 0.5 to 0.75, because an
8px label at half scale is 4px and unreadable on any ground. SCALE_STEP stays at
0.5 with its comment intact and matters more than before, since dithered facets
moire far more readily than a flat fill. Note that `scale` is a Reanimated
shared value, so any "hide labels below scale X" behaviour cannot be a
conditional render — it has to be a derived opacity on the label Group. Deleted
from the file: the hard offset shadow Rect, both stroke Rects, and BORDER's use
as a border. Kept exactly as-is: SCALE_STEP and its comment, the world-space hit
testing, the charsPerLine division and its comment, and the stepped orthogonal
edge geometry — right angles read as far more 8-bit than beziers, and that
comment is right. Everything above is generated geometry, roughly forty draw
calls, and needs no artist. If real sprite art is wanted later, the door is a
single 128x128 PNG atlas of 16x16 sprites loaded with useImage and drawn with
source-rect cropping at FilterMode.Nearest, plus an optional `icon` field on
TreeNodeView — drawable in Aseprite by anyone, and specifically not hand-
authored pixel-index arrays, which is the authoring path that stalled the
sparse-dark direction.

## Deletions

- PixelPanel's `raised` prop, the absolutely positioned bg-void shadow sibling, `border-4`, the BORDERS map with all eight border tones, DEFAULT_BORDER, and the `borderTone` prop. Roughly forty hard borders and forty offset shadows leave the app in one file.
- The PLACEHOLDER DATA panel on all five screens it appears on (index, income, trees, player, friends). Five copies of one sentence permanently occupying the top of the app, replaced by one line in the header subtitle slot that already exists.
- The UNVERIFIED TAX YEAR panel as a panel — but not the warning. It becomes one tappable amber line at its point of use beneath the net monthly figure. The tax tables are genuinely seeded rather than checked against gov.uk, so the caveat is load-bearing on real money and must survive the decluttering.
- The RECOMMENDED ROUTE panel. Its ROUTE_LABELS value and comparison.rationale become the caption under the surplus figure, because they are an explanation of that number and never needed their own frame.
- All nine borderTone="ember" error slabs. An error is a message, not an object: one line of ember text in place.
- All six loading panels (index:105, player:61, trees:98, friends:195, tree/[id]:170, AuthGate:25), with no replacement. A loading screen shows its title and nothing else, because loading is the absence of content rather than a piece of it.
- The empty-state panels' boxes, keeping their sentences, which are well written. Mist body copy on open sky.
- The tree screen's permanent raised={false} hint panel, which occupies about 90px whether or not anything is selected.
- PixelText's `title`, `stat` and `label` variants (56 call sites), and `steel` and `arcane` from the Tone union (17 more). Renaming rather than adding is deliberate: tsc --noEmit, already wired in package.json, enumerates every site for you.
- PixelButton's `danger` tone as a filled red rectangle, and the shadow sibling on every tone except primary. Destructive actions become ember text, because they should be unmistakable and slightly harder to hit, not the loudest rectangle in the row.
- border-4 from PixelSelect's options, and 33 of the 37 chips on goals.tsx along with 19 per expanded card on edit.tsx, which move behind PixelOptionSheet.
- PixelProgressBar's 2px border, its bg-void track, its p-px, and the ember tone.
- PixelInput's four-sided border and its bg-void well. A field is a line you write on; the other three sides were doing nothing.
- SHADOW_OFFSET, SPACE and FONTS in tokens.ts. All three are exported, documented, and referenced nowhere — I grepped. SHADOW_OFFSET is the worst of them because PixelPanel and PixelButton both hardcode 4, so changing the token today changes nothing on screen.
- `gap: 16` from every contentContainerStyle, and `bg-void` from all 17 screen roots.
- `uppercase` from the label variant, and roughly 130 SCREAMING string literals across the screens and the option-label constants.
- Silkscreen, and the whole third-font dependency. Figures get bigger instead.
- The dusk-for-money / night-for-skills split. One ramp everywhere.
- SkillTreeCanvas: the per-node offset shadow Rect, both stroke Rects, and BORDER's use as a border.

## Phasing

### Step 1

The calm pass. No new dependency, no Skia, no font change, no call-site edits,
and revertible with one git revert. Five things. (1) PixelPanel: flip `raised`
to default false and delete border-4 from the flat variant — 57 frames and 57
hard shadows gone app-wide. (2) PixelText: change DEFAULT_TONE for label and
body to mist and delete `uppercase` from the label variant — 16 label sites de-
shout and a 2.32:1 contrast failure is fixed. (3) PixelButton: make ghost
borderless mist text — 23 framed rectangles gone, including the two in every
screen header that currently out-weigh the titles beside them. (4) Delete the
PLACEHOLDER DATA and UNVERIFIED TAX YEAR panels from index.tsx:146-167 and the
four other isDemo panels in income, trees, player and friends. Six small edits.
(5) Change every contentContainerStyle from `padding: 16, gap: 16` to
`paddingHorizontal: 24, paddingTop: insets.top + 48, paddingBottom:
insets.bottom + 96` with no gap, and put explicit mt-12 on each section root.
Seven one-line edits. Steps 1 to 3 are three files inside packages/pixel-ui.

_Impact:_ This alone visibly answers "too clustered and filled." It removes the mechanism
of the density — the uniform gap that made a border the only available
separator, and the border on everything that resulted — before a single design
decision is committed to. Screenshot it on the real Android device and it
separates "is calm better here" from "was the migration worth it," answering the
first before paying for the second. 2 to 3 hours.

### Step 2

Config and the type-driven sweep. Rename fontFamily.bold to bodybold; move
borderWidth, fontSize and lineHeight out of `extend` to theme level so border-4
and stale text-2xl actually stop generating; add letterSpacing and the 7/14/24
spacing steps. Retune the four palette values (ink, steel, mist, ember). Rewrite
PixelText's variant and Tone unions, PixelPanel's tone union, PixelButton's tone
union, PixelInput, PixelSelect, PixelProgressBar. Add Hairline. Add the eslint
guard. Delete the dead tokens and add LIFT and SKY. Then run tsc --noEmit and
fix what it lists: 57 PixelPanel sites, 56 PixelText variants, 17 tone="steel",
27 button tones. Do the ~130 case rewrites in the same pass.

_Impact:_ The system is now internally consistent and the compiler, not discipline, holds
the rules. Nothing has moved to a gradient yet, so the app still looks like step
1 — deliberately, because this is the pass most likely to introduce silent
visual bugs and it should not be entangled with the atmosphere work. 2 to 3
days, and it is compiler-guided rather than a hunt.

### Step 3

SkyBackdrop and the shell. Build the one Canvas, mount it in _layout between
GestureHandlerRootView and the Stack, set Stack contentStyle to transparent, add
animation: 'fade', delete bg-void from all 17 screen roots. Build the ramp, the
three seeded star Paths, the Bayer dither band, the ridge, the canopy and the
window lights — all as prebuilt Paths in useMemo, never as hundreds of elements.
Smoke-test bg-ink/40 on a real device before it is load-bearing on nine screens.
Run the Android accessibility scanner at the top, middle and bottom of the
longest screen.

_Impact:_ The app stops being a flat near-black and gets a field to look at, which is what
all four references actually have in common. This is also where the direction
becomes falsifiable as an aesthetic: if it drops frames on the target device,
the fallback is a pre-rendered PNG of the ramp and dither tiled as an
ImageBackground, which is close to as good and much cheaper, losing only
resolution independence. 1 to 2 days.

### Step 4

SkillTreeCanvas. Land it in two commits. First the free wins: GAP_Y 56 to 96,
GAP_X 28 to 48, MIN_SCALE 0.75, locked text steel to mist, dormant edges to
faint dots. Then the craft: sky and dither in screen space, the parallax star
Group, the seeded ridge, the 16x16 stepped gem paths at 4x with hi/lo facets,
the label lifted out from inside the node with charsPerLine recomputed to 13,
relief on earned nodes, the starburst, and the two-pass energised edge.

_Impact:_ This is where the user's request for more detail is actually answered, and the
first commit tests the sparseness hypothesis for two constants before any sprite
work is committed to. 2 days.

### Step 5

Composition on the seven screens nobody has specced. PixelOptionSheet first,
because the chip fix on goals.tsx and edit.tsx is blocked without it. Then
friends.tsx split into Following plus a new activity route. Then income, trees,
player, goals, edit, SignIn each get the shell, one focal block, headings over
Hairlines and ledger rows — this is composition work, not a sweep, and it is the
bulk of the remaining job.

_Impact:_ Without it, seven screens get a mechanical wash pass, keep all their stacked
surfaces, lose the borders that were separating them, and land muddier than they
are today. This is the step every proposal underpriced and it is the one that
decides whether the direction holds. 3 to 4 days. Honest total across all five
steps: 8 to 12 days, not a week.

## Open questions

These need taste rather than analysis. Step 1 is deliberately cheap and
revertible so the first can be judged on a real screen.

1. Section headings move from uppercase Press Start 2P to sentence-case Pixelify
   Bold. This is the largest de-intensifier in the whole system and also the change
   most likely to read as losing the 8-bit character rather than refining it. Step
   1 puts it in front of you cheaply and reversibly. If it reads as too soft, the
   fix is putting uppercase back on the heading variant only — a one-line change —
   not returning the display face to thirty headings. Which way do you want it?

2. The warm horizon at #8A4A3C in the bottom 8% of the sky is the single best
   moment in the design and it is also the only warm note in an otherwise cool app.
   It is always behind the ridge silhouette, so it reads as glow rather than as
   colour. Do you want that warmth, or should the ramp stay cold all the way down
   and let gold be the only warm thing on screen?

3. Goals currently stack as full-width cards. A horizontal shelf of 264px cards
   would be calmer and more poster-like, but someone with six goals has to scroll
   sideways to discover that four of them are out of reach, which is exactly the
   information the plan screen exists to deliver. I have specced the vertical
   ledger because disclosure beats calm on that particular screen, but it is a
   taste call about how you two actually read it.

4. The unverified-tax caveat goes from a permanent red-bordered panel to one
   tappable amber line sitting directly under the net monthly figure. It is more
   likely to be read there and less likely to be learned-and-skipped, but it is
   quieter. These are your real numbers and the tables are seeded rather than
   checked, so this is your call rather than mine: is a persistent amber line at
   the point of use enough, or does it need to stay loud until the figures are
   verified?
