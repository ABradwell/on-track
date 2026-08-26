import { useState } from 'react'
import { Pressable, View, type PressableProps } from 'react-native'

import { PixelText, type Tone as TextTone } from './PixelText'

/**
 * Four tones, and only two of them are a shape.
 *
 * A secondary action is something you read, not something with a box round it,
 * and a destructive one should never be the most eye-catching thing on screen.
 * At most one `primary` per screen, on the action that spends money or
 * completes a node.
 *
 * The hard 2px offset shadow is gone. It was the last piece of NES chrome in
 * the foreground and it fought the glass everywhere it appeared; a filled
 * button now says it is pressed by darkening, which is what the rest of the
 * system already does.
 */
type Tone = 'primary' | 'quiet' | 'link' | 'destroy'

const TONES: Record<Tone, { face: string; text: TextTone; press: string; filled: boolean }> = {
  primary: { face: 'rounded-md bg-gold px-5 py-3', text: 'void', press: 'bg-amber', filled: true },
  quiet: {
    face: 'rounded-md border border-bone/10 bg-ink/60 px-5 py-3',
    text: 'bone',
    press: 'bg-slate',
    filled: true,
  },
  link: { face: 'py-2', text: 'sky', press: 'opacity-60', filled: false },
  destroy: { face: 'py-2', text: 'ember', press: 'opacity-60', filled: false },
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

  /*
    A disabled filled button is a different surface, not a faded one. Dropping
    gold to 40% over a lit sky reads as muddy rather than as unavailable — it
    was legible on the old flat black and stopped being so the moment there was
    a field behind it.
  */
  const face =
    disabled && t.filled ? 'rounded-md border border-bone/10 bg-ink/40 px-5 py-3' : t.face
  const textTone = disabled ? 'mist' : t.text

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={t.filled ? undefined : { top: 8, bottom: 8, left: 8, right: 8 }}
      className={className}
      {...rest}
    >
      <View
        className={`${face} ${pressed && !disabled ? t.press : ''} ${
          disabled && !t.filled ? 'opacity-50' : ''
        }`}
      >
        <PixelText
          variant={t.filled ? 'heading' : 'action'}
          tone={textTone}
          className={t.filled ? 'text-center' : ''}
        >
          {label}
        </PixelText>
      </View>
    </Pressable>
  )
}
