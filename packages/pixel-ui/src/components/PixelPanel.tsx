import { View, type ViewProps } from 'react-native'

type Tone = 'ink' | 'slate' | 'void'

const TONES: Record<Tone, string> = {
  void: 'bg-void border-slate',
  ink: 'bg-ink border-steel',
  slate: 'bg-slate border-mist',
}

export interface PixelPanelProps extends ViewProps {
  tone?: Tone
  /** Draw the hard offset shadow behind the panel. */
  raised?: boolean
  className?: string
}

/**
 * A dialog-box frame.
 *
 * The depth cue is a hard 4px offset shadow with no blur, drawn as a sibling
 * View rather than a real shadow. Blurred shadows read as modern and break the
 * illusion immediately.
 */
export function PixelPanel({
  tone = 'ink',
  raised = true,
  className = '',
  children,
  ...rest
}: PixelPanelProps) {
  return (
    <View className="relative">
      {raised ? (
        <View
          className="absolute bg-void"
          style={{ left: 4, top: 4, right: -4, bottom: -4 }}
          pointerEvents="none"
        />
      ) : null}

      <View className={`border-4 p-4 ${TONES[tone]} ${className}`} {...rest}>
        {children}
      </View>
    </View>
  )
}
