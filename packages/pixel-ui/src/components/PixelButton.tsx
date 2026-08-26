import { useState } from 'react'
import { Pressable, View, type PressableProps } from 'react-native'

import { LIFT } from '../tokens'
import { PixelText } from './PixelText'

/**
 * Four tones, and only one of them is a rectangle.
 *
 * Every screen header previously carried two framed buttons that out-weighed
 * the title beside them. A secondary action is something you read, not
 * something with a box round it, and a destructive one should never be the
 * most eye-catching thing on screen.
 *
 * At most one `primary` per screen, on the action that spends money or
 * completes a node.
 */
type Tone = 'primary' | 'quiet' | 'link' | 'destroy'

const TONES: Record<Tone, { face: string; text: string; press: string; lift: boolean }> = {
  primary: { face: 'bg-gold px-4 py-3', text: 'text-void', press: 'bg-amber', lift: true },
  quiet: { face: 'bg-ink/60 px-4 py-3', text: 'text-bone', press: 'bg-slate', lift: false },
  link: { face: 'px-0 py-3', text: 'text-sky', press: 'opacity-60', lift: false },
  destroy: { face: 'px-2 py-3', text: 'text-ember', press: 'opacity-60', lift: false },
}

/** Uppercase survives on button faces; links and destructive actions read as prose. */
const SHOUTS: Record<Tone, boolean> = {
  primary: true,
  quiet: true,
  link: false,
  destroy: false,
}

export interface PixelButtonProps extends Omit<PressableProps, 'children'> {
  label: string
  tone?: Tone
  className?: string
}

export function PixelButton({
  label,
  tone = 'primary',
  className = '',
  disabled,
  ...rest
}: PixelButtonProps) {
  const [pressed, setPressed] = useState(false)
  const t = TONES[tone]
  const shouts = SHOUTS[tone]
  const offset = pressed && t.lift ? LIFT : 0

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={t.lift ? undefined : { top: 8, bottom: 8, left: 8, right: 8 }}
      className={`relative ${disabled ? 'opacity-50' : ''} ${className}`}
      {...rest}
    >
      {/* Decorative only: without pointerEvents="none" this layer can swallow
          touches meant for the button face. */}
      {t.lift ? (
        <View
          className="absolute bg-void"
          style={{ left: LIFT, top: LIFT, right: -LIFT, bottom: -LIFT }}
          pointerEvents="none"
        />
      ) : null}

      <View
        className={`${t.face} ${pressed ? t.press : ''}`}
        style={{ transform: [{ translateX: offset }, { translateY: offset }] }}
      >
        <PixelText
          variant={shouts ? 'meta' : 'body'}
          className={`${shouts ? 'text-center uppercase tracking-wide' : ''} ${t.text}`}
        >
          {label}
        </PixelText>
      </View>
    </Pressable>
  )
}
