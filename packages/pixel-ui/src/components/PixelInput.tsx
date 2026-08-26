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
        <PixelText variant="label" className="mb-2">
          {label}
        </PixelText>
      ) : null}

      <View className={`flex-row items-center border-4 bg-void px-3 py-1 ${border}`}>
        {prefix ? (
          <PixelText variant="body" className="mr-1 text-steel">
            {prefix}
          </PixelText>
        ) : null}

        <TextInput
          className={`flex-1 text-bone ${numeric ? 'font-display text-xs' : 'font-body text-base'}`}
          placeholderTextColor={COLORS.steel}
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
        <PixelText variant="body" className="mt-1 text-ember">
          {error}
        </PixelText>
      ) : null}
    </View>
  )
}
