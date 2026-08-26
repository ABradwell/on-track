import { useState } from 'react'
import { Pressable, View, type PressableProps } from 'react-native'

import { PixelText } from './PixelText'

type Tone = 'primary' | 'ghost' | 'danger'

const TONES: Record<Tone, { face: string; text: string }> = {
  primary: { face: 'bg-gold border-amber', text: 'text-void' },
  ghost: { face: '', text: 'text-mist' },
  danger: { face: 'bg-ember border-rust', text: 'text-bone' },
}

/**
 * Ghost buttons are borderless.
 *
 * Every screen header carried two framed rectangles that out-weighed the title
 * beside them. A secondary action is a thing you can read, not a thing with a
 * box round it.
 */
const BORDERLESS: Record<Tone, boolean> = { primary: false, ghost: true, danger: false }

export interface PixelButtonProps extends Omit<PressableProps, 'children'> {
  label: string
  tone?: Tone
  className?: string
}

/**
 * A bevelled button that physically depresses.
 *
 * On press the face shifts down into its shadow rather than fading or scaling.
 * That 2px translation is doing most of the work of making taps feel physical.
 */
export function PixelButton({
  label,
  tone = 'primary',
  className = '',
  disabled,
  ...rest
}: PixelButtonProps) {
  const [pressed, setPressed] = useState(false)
  const palette = TONES[tone]
  const borderless = BORDERLESS[tone]
  const offset = pressed && !borderless ? 2 : 0

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      className={`relative ${disabled ? 'opacity-50' : ''} ${className}`}
      {...rest}
    >
      {/* Decorative only: without pointerEvents="none" this layer can swallow
          touches meant for the button face. */}
      {borderless ? null : (
        <View
          className="absolute bg-void"
          style={{ left: 4, top: 4, right: -4, bottom: -4 }}
          pointerEvents="none"
        />
      )}
      <View
        className={
          borderless
            ? `px-2 py-3 ${pressed ? 'opacity-60' : ''}`
            : `border-4 px-4 py-3 ${palette.face}`
        }
        style={{ transform: [{ translateX: offset }, { translateY: offset }] }}
      >
        <PixelText variant="title" className={`text-center ${palette.text}`}>
          {label}
        </PixelText>
      </View>
    </Pressable>
  )
}
