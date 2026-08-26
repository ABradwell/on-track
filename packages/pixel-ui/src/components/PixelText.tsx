import { Text, type TextProps } from 'react-native'

type Variant = 'display' | 'title' | 'body' | 'label' | 'stat' | 'money'

export type Tone =
  'bone' | 'mist' | 'steel' | 'gold' | 'amber' | 'ember' | 'sky' | 'jade' | 'arcane' | 'void'

/**
 * Typography.
 *
 * Press Start 2P is used for display, title, stat and money text. It is
 * genuinely unreadable in paragraphs, so body copy falls to Pixelify Sans.
 *
 * Money uses the display face despite being small, because Pixelify Sans
 * renders `5` almost identically to `S` at body size: "£350" reads as "£3S0".
 * That is survivable in prose and not survivable in a figure someone is making
 * a decision on. It also matches the 8-bit convention of numbers in the HUD
 * face.
 */
const VARIANTS: Record<Variant, string> = {
  display: 'font-display text-xl',
  title: 'font-display text-sm',
  stat: 'font-display text-base',
  money: 'font-display text-2xs',
  body: 'font-body text-base',
  label: 'font-body text-sm uppercase',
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
  steel: 'text-steel',
  gold: 'text-gold',
  amber: 'text-amber',
  ember: 'text-ember',
  sky: 'text-sky',
  jade: 'text-jade',
  arcane: 'text-arcane',
  void: 'text-void',
}

const DEFAULT_TONE: Record<Variant, Tone> = {
  display: 'bone',
  title: 'bone',
  stat: 'gold',
  money: 'bone',
  body: 'mist',
  label: 'steel',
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
