import { Pressable, ScrollView, View } from 'react-native'

import { PixelText } from './PixelText'

export interface PixelSelectOption<T extends string> {
  value: T
  label: string
}

export interface PixelSelectProps<T extends string> {
  label?: string
  value: T
  options: PixelSelectOption<T>[]
  onChange: (value: T) => void
  /** Scroll horizontally instead of wrapping. Use when there are many options. */
  scroll?: boolean
  className?: string
}

/**
 * A segmented picker.
 *
 * Every option stays visible rather than hiding behind a dropdown, which suits
 * both the era and the fact that these are short, fixed sets: a pension scheme,
 * a repayment plan, a priority.
 */
export function PixelSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  scroll = false,
  className = '',
}: PixelSelectProps<T>) {
  const items = options.map((option) => {
    const selected = option.value === value

    return (
      <Pressable
        key={option.value}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => onChange(option.value)}
        className={`px-3 py-2 ${selected ? 'bg-gold' : 'bg-ink/50 active:bg-slate'}`}
      >
        <PixelText
          variant="meta"
          tone={selected ? 'void' : 'mist'}
          className="uppercase tracking-wide"
        >
          {option.label}
        </PixelText>
      </Pressable>
    )
  })

  return (
    <View className={className}>
      {label ? (
        <PixelText variant="meta" className="mb-2">
          {label}
        </PixelText>
      ) : null}

      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="grow-0">
          <View className="flex-row gap-1">{items}</View>
        </ScrollView>
      ) : (
        <View className="flex-row flex-wrap gap-1">{items}</View>
      )}
    </View>
  )
}
