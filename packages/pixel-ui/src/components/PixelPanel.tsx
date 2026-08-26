import { View, type ViewProps } from 'react-native'

/**
 * A surface.
 *
 * The framed, hard-shadowed panel this used to be is gone. Wrapping every
 * element in a 4px border with a 4px offset shadow is what made the app read as
 * cluttered, and the borders were only load-bearing because a uniform gap left
 * nothing else to group by. A surface is now a tint you can rest on.
 *
 * The three tones changed meaning from ink/slate/void to none/wash/solid, which
 * deliberately turns every explicit `tone` prop into a compile error and
 * enumerates the sweep.
 */
type Tone = 'none' | 'wash' | 'solid'

const FILLS: Record<Tone, string> = {
  /** Content sitting directly on the sky. Nothing to inset it from. */
  none: '',
  wash: 'bg-ink/40 p-4',
  solid: 'bg-ink/90 p-4',
}

export interface PixelPanelProps extends ViewProps {
  tone?: Tone
  /**
   * Mark this as the screen's single focal block with corner ticks.
   *
   * One per screen. The ticks are the only decorative chrome left, and they
   * work because they are the exception rather than the rule.
   */
  focal?: boolean
  className?: string
}

function CornerTicks() {
  return (
    <>
      <View
        className="absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-steel"
        pointerEvents="none"
      />
      <View
        className="absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-steel"
        pointerEvents="none"
      />
      <View
        className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-steel"
        pointerEvents="none"
      />
      <View
        className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-steel"
        pointerEvents="none"
      />
    </>
  )
}

export function PixelPanel({
  tone = 'wash',
  focal = false,
  className = '',
  children,
  ...rest
}: PixelPanelProps) {
  return (
    <View className={`${FILLS[tone]} ${className}`} {...rest}>
      {focal ? <CornerTicks /> : null}
      {children}
    </View>
  )
}
