import { Text, type TextProps, type TextStyle } from 'react-native'

type Variant =
  | 'mark'
  | 'title'
  | 'hero'
  | 'heading'
  | 'body'
  | 'meta'
  | 'label'
  | 'action'
  | 'money'
  | 'moneyInline'

export type Tone = 'bone' | 'mist' | 'gold' | 'amber' | 'ember' | 'sky' | 'jade' | 'void'

/**
 * Typography.
 *
 * The foreground is Inter; the pixel face survives only as `mark`, the app
 * wordmark. That trade is the whole of this direction. Pixelify Sans drew `5`
 * almost identically to `S`, which is why money had to be set in Press Start 2P
 * in the first place — a proportional face with real digits removes the problem
 * rather than working around it.
 *
 * What it costs is column alignment. Press Start 2P is monospaced with an
 * advance width equal to the em, so a ledger right-aligned to the pixel for
 * free. Inter's digits are proportional, so every variant that carries a figure
 * asks for tabular numerals explicitly.
 */
const VARIANTS: Record<Variant, string> = {
  mark: 'font-mark text-base',
  title: 'font-semibold text-xl leading-7 tracking-tight',
  hero: 'font-semibold text-hero leading-12 tracking-tighter',
  heading: 'font-semibold text-base leading-5',
  body: 'font-body text-body leading-5',
  meta: 'font-body text-caption leading-5',
  /** Small caps over a rule. The only place uppercase survives. */
  label: 'font-semibold text-micro leading-4 tracking-wider uppercase',
  /** Links and text buttons: one weight up from body, so they read as tappable. */
  action: 'font-medium text-body leading-5',
  money: 'font-semibold text-body',
  /** For a figure sitting inside a sentence, where it must not tower over it. */
  moneyInline: 'font-medium text-caption',
}

/**
 * Every variant that can hold a figure.
 *
 * Measured on the device rather than assumed: "1111111" and "8888888" both lay
 * out at 321.52pt in Inter with this on *and* with it off, so Inter's digits
 * are already equal-width and the ledger aligns without help. The declaration
 * stays as intent — it is what keeps the column honest if the face is ever
 * swapped for one with proportional figures — but it is not what is doing the
 * work today, and it has not been proven to have any effect on Android.
 *
 * `fontVariant` is a style rather than a class because NativeWind has no
 * utility for it.
 */
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] }
const FIGURES: ReadonlySet<Variant> = new Set<Variant>(['title', 'hero', 'money', 'moneyInline'])

/**
 * Colour is a separate prop rather than part of the variant.
 *
 * Baking a colour into the variant and letting callers override it with a
 * className puts two `color` utilities on one element, and which one wins is
 * decided by Tailwind's stylesheet order, not by the order they appear in the
 * string. That silently ignored some overrides and honoured others.
 */
const TONES: Record<Tone, string> = {
  bone: 'text-bone',
  mist: 'text-mist',
  gold: 'text-gold',
  amber: 'text-amber',
  ember: 'text-ember',
  sky: 'text-sky',
  jade: 'text-jade',
  void: 'text-void',
}

const DEFAULT_TONE: Record<Variant, Tone> = {
  mark: 'bone',
  title: 'bone',
  hero: 'gold',
  heading: 'bone',
  body: 'mist',
  meta: 'mist',
  label: 'mist',
  action: 'sky',
  money: 'bone',
  moneyInline: 'mist',
}

export interface PixelTextProps extends TextProps {
  variant?: Variant
  tone?: Tone
  className?: string
}

export function PixelText({
  variant = 'body',
  tone,
  className = '',
  style,
  ...rest
}: PixelTextProps) {
  const colour = TONES[tone ?? DEFAULT_TONE[variant]]

  return (
    <Text
      className={`${VARIANTS[variant]} ${colour} ${className}`}
      style={FIGURES.has(variant) ? [TABULAR, style] : style}
      {...rest}
    />
  )
}
