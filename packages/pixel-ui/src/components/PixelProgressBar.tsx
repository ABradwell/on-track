import { View } from 'react-native'

export interface PixelProgressBarProps {
  /** 0–1. Values outside the range are clamped. */
  value: number
  /** Number of discrete cells. More cells reads as finer but less chunky. */
  segments?: number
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
 * A segmented progress bar.
 *
 * Deliberately discrete: a smooth fill is the single most modern-looking thing
 * you can put on screen. Progress advances a whole cell at a time.
 */
export function PixelProgressBar({
  value,
  segments = 10,
  tone = 'gold',
  className = '',
}: PixelProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0))
  const lit = Math.round(clamped * segments)

  return (
    <View className={`flex-row border-2 border-steel bg-void p-px ${className}`}>
      {Array.from({ length: segments }, (_, i) => (
        <View
          key={i}
          className={`h-3 flex-1 ${i < lit ? FILLED[tone] : 'bg-ink'}`}
          style={{ marginRight: i === segments - 1 ? 0 : 1 }}
        />
      ))}
    </View>
  )
}
