import { Text, type TextProps } from 'react-native'

type Variant = 'display' | 'title' | 'body' | 'label' | 'stat'

/**
 * Typography.
 *
 * Press Start 2P is used only for display, title and stat text. It is genuinely
 * unreadable in paragraphs, so body copy falls to Pixelify Sans. Getting this
 * split wrong is the fastest way to make a pixel interface feel amateur.
 */
const VARIANTS: Record<Variant, string> = {
  display: 'font-display text-xl text-bone',
  title: 'font-display text-sm text-bone',
  stat: 'font-display text-base text-gold',
  body: 'font-body text-base text-mist',
  label: 'font-body text-sm uppercase text-steel',
}

export interface PixelTextProps extends TextProps {
  variant?: Variant
  className?: string
}

export function PixelText({ variant = 'body', className = '', ...rest }: PixelTextProps) {
  return <Text className={`${VARIANTS[variant]} ${className}`} {...rest} />
}
