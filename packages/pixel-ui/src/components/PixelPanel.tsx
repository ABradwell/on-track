import { View, type ViewProps } from 'react-native'

type Tone = 'ink' | 'slate' | 'void'

export type BorderTone = 'steel' | 'mist' | 'slate' | 'gold' | 'ember' | 'amber' | 'arcane' | 'sky'

const FILLS: Record<Tone, string> = {
  void: 'bg-void',
  ink: 'bg-ink',
  slate: 'bg-slate',
}

/**
 * Border colour is its own prop for the same reason text colour is: two
 * `border-color` utilities on one element resolve by stylesheet order, so an
 * override passed through className was being honoured or ignored
 * unpredictably. Both banner panels rendered the same grey because of it.
 */
const BORDERS: Record<BorderTone, string> = {
  steel: 'border-steel',
  mist: 'border-mist',
  slate: 'border-slate',
  gold: 'border-gold',
  ember: 'border-ember',
  amber: 'border-amber',
  arcane: 'border-arcane',
  sky: 'border-sky',
}

const DEFAULT_BORDER: Record<Tone, BorderTone> = {
  void: 'slate',
  ink: 'steel',
  slate: 'mist',
}

export interface PixelPanelProps extends ViewProps {
  tone?: Tone
  borderTone?: BorderTone
  /**
   * Draw the framed, hard-shadowed treatment.
   *
   * Off by default. Wrapping every element in a 4px frame with a 4px shadow is
   * what made the app read as cluttered: at a uniform gap nothing groups, so a
   * border became the only available separator and everything got one. A
   * surface should be a tint you can rest on, not an object with edges.
   */
  raised?: boolean
  className?: string
}

/**
 * A dialog-box frame.
 *
 * The depth cue is a hard 4px offset shadow with no blur, drawn as a sibling
 * View rather than a real shadow. Blurred shadows read as modern and break the
 * illusion immediately.
 */
export function PixelPanel({
  tone = 'ink',
  borderTone,
  raised = false,
  className = '',
  children,
  ...rest
}: PixelPanelProps) {
  const border = BORDERS[borderTone ?? DEFAULT_BORDER[tone]]

  if (!raised) {
    return (
      <View className={`p-4 ${FILLS[tone]} ${className}`} {...rest}>
        {children}
      </View>
    )
  }

  return (
    <View className="relative">
      <View
        className="absolute bg-void"
        style={{ left: 4, top: 4, right: -4, bottom: -4 }}
        pointerEvents="none"
      />

      <View className={`border-4 p-4 ${FILLS[tone]} ${border} ${className}`} {...rest}>
        {children}
      </View>
    </View>
  )
}
