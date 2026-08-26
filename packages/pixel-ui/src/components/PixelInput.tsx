import { useState } from 'react'
import { TextInput, View, type TextInputProps } from 'react-native'

import { COLORS } from '../tokens'
import { PixelText } from './PixelText'

export interface PixelInputProps extends Omit<TextInputProps, 'className'> {
  label?: string
  /** Shown under the field in the error colour. */
  error?: string
  /** Rendered inside the field, before the value. Use for a currency symbol. */
  prefix?: string
  /**
   * Render the value as a figure: one weight up, with tabular numerals.
   *
   * This used to switch to the pixel face because Pixelify Sans drew `5` almost
   * identically to `S`, so a typed "950" read back as "9S0". Inter has no such
   * problem, so the switch is now about weight rather than about legibility.
   */
  numeric?: boolean
  className?: string
}

/**
 * A text field.
 *
 * A filled, rounded well rather than an underline: it matches the panel it sits
 * on, and it gives the placeholder somewhere to live. Focus is the edge going
 * gold, which is the same signal a focal panel uses.
 */
export function PixelInput({
  label,
  error,
  prefix,
  numeric = false,
  className = '',
  onFocus,
  onBlur,
  ...rest
}: PixelInputProps) {
  const [focused, setFocused] = useState(false)

  const border = error ? 'border-ember' : focused ? 'border-gold' : 'border-bone/10'

  return (
    <View className={className}>
      {label ? (
        <PixelText variant="label" className="mb-2">
          {label}
        </PixelText>
      ) : null}

      <View className={`flex-row items-center rounded-md border bg-ink/60 px-4 py-3 ${border}`}>
        {prefix ? (
          <PixelText variant="money" tone="mist" className="mr-2">
            {prefix}
          </PixelText>
        ) : null}

        <TextInput
          className={`flex-1 text-bone ${numeric ? 'font-semibold text-body' : 'font-body text-body'}`}
          style={numeric ? { fontVariant: ['tabular-nums'] } : undefined}
          placeholderTextColor={COLORS.mist}
          selectionColor={COLORS.gold}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          {...rest}
        />
      </View>

      {error ? (
        <PixelText variant="meta" tone="ember" className="mt-2">
          {error}
        </PixelText>
      ) : null}
    </View>
  )
}
