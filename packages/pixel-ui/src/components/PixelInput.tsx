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
   * Render the value in the display face. Use for any field holding a figure:
   * Pixelify Sans draws `5` almost identically to `S`, so a typed "950" reads
   * back as "9S0".
   */
  numeric?: boolean
  className?: string
}

/**
 * A text field.
 *
 * Focus is shown by the border changing colour rather than by a glow or an
 * animated underline, both of which read as modern. The 4px border and square
 * corners match every other surface.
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

  const border = error ? 'border-ember' : focused ? 'border-gold' : 'border-steel'

  return (
    <View className={className}>
      {label ? (
        <PixelText variant="meta" className="mb-2">
          {label}
        </PixelText>
      ) : null}

      <View className={`flex-row items-center border-b-2 bg-ink/40 px-3 py-2 ${border}`}>
        {prefix ? (
          <PixelText variant="money" tone="mist" className="mr-2">
            {prefix}
          </PixelText>
        ) : null}

        <TextInput
          className={`flex-1 text-bone ${numeric ? 'font-display text-base' : 'font-body text-base leading-6'}`}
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
