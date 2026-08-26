import { View } from 'react-native'

export interface PixelProgressBarProps {
  /** 0–1. Values outside the range are clamped. */
  value: number
  tone?: 'gold' | 'jade' | 'sky' | 'ember'
  className?: string
}

const FILLED: Record<NonNullable<PixelProgressBarProps['tone']>, string> = {
  gold: 'bg-gold',
  jade: 'bg-jade',
  sky: 'bg-sky',
  ember: 'bg-ember',
}

/**
 * A progress bar.
 *
 * Continuous rather than segmented. The chunky twelve-cell version was the
 * right answer while the whole interface was made of squares; against glass it
 * was the loudest thing on the card. The `segments` prop is gone rather than
 * ignored, so the two call sites that set it had to be looked at.
 */
export function PixelProgressBar({ value, tone = 'gold', className = '' }: PixelProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))

  return (
    <View className={`overflow-hidden rounded-full bg-bone/10 ${className}`} style={{ height: 6 }}>
      <View
        className={`h-full rounded-full ${FILLED[tone]}`}
        style={{ width: `${clamped * 100}%` }}
      />
    </View>
  )
}
