import { useState } from 'react'
import { Pressable, View, type PressableProps } from 'react-native'

import { PixelText } from './PixelText'

type Tone = 'primary' | 'ghost' | 'danger'

const TONES: Record<Tone, { face: string; text: string }> = {
  primary: { face: 'bg-gold border-amber', text: 'text-void' },
  ghost: { face: 'bg-slate border-steel', text: 'text-bone' },
  danger: { face: 'bg-ember border-rust', text: 'text-bone' },
}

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
  const offset = pressed ? 2 : 0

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
      <View
        className="absolute bg-void"
        style={{ left: 4, top: 4, right: -4, bottom: -4 }}
        pointerEvents="none"
      />
      <View
        className={`border-4 px-4 py-3 ${palette.face}`}
        style={{ transform: [{ translateX: offset }, { translateY: offset }] }}
      >
        <PixelText variant="title" className={`text-center ${palette.text}`}>
          {label}
        </PixelText>
      </View>
    </Pressable>
  )
}
