import { Text, type TextProps } from 'react-native'

type Variant = 'display' | 'figure' | 'heading' | 'body' | 'meta' | 'money' | 'moneyInline'

export type Tone = 'bone' | 'mist' | 'gold' | 'amber' | 'ember' | 'sky' | 'jade' | 'void'

/**
 * Typography.
 *
 * Press Start 2P is rationed hard. It appears twice per screen as display type
 * — the screen title and the one focal figure — plus wherever a figure needs to
 * be unambiguous. It previously carried display, title, stat and money, which
 * was around twenty blocky strings on the plan screen and most of why the app
 * read as shouting.
 *
 * Headings are Pixelify Bold in sentence case. That single change removes about
 * 80% of the blocky caps and is the largest de-intensifier in the system.
 *
 * Figures stay Press Start 2P for two reasons. Pixelify Sans draws `5` almost
 * identically to `S`, so "£350" reads as "£3S0". And Press Start 2P is
 * monospaced with an advance width equal to the em, so ledger columns
 * right-align to the pixel with no tabular feature, and SkillTreeCanvas can
 * keep wrapping labels by division rather than by measurement.
 */
const VARIANTS: Record<Variant, string> = {
  display: 'font-display text-base',
  figure: 'font-display text-2xl',
  heading: 'font-bodybold text-lg leading-6',
  body: 'font-body text-base leading-6',
  meta: 'font-body text-sm leading-5',
  money: 'font-display text-base',
  /** For a figure sitting inside a sentence, where it must not tower over it. */
  moneyInline: 'font-display text-sm',
}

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
  display: 'bone',
  figure: 'gold',
  heading: 'bone',
  body: 'mist',
  meta: 'mist',
  money: 'bone',
  moneyInline: 'bone',
}

export interface PixelTextProps extends TextProps {
  variant?: Variant
  tone?: Tone
  className?: string
}

export function PixelText({ variant = 'body', tone, className = '', ...rest }: PixelTextProps) {
  const colour = TONES[tone ?? DEFAULT_TONE[variant]]

  return <Text className={`${VARIANTS[variant]} ${colour} ${className}`} {...rest} />
}
