import { BlurView } from 'expo-blur'
import { View, type ViewProps } from 'react-native'

import { useBlurTarget } from '../blurTarget'

/**
 * A surface, now made of glass.
 *
 * The sky is the most expensive thing in the app and an opaque card hides it.
 * A frosted surface is the only treatment where the background and the content
 * genuinely interact: the dusk ramp, the dither and the ridge all read through
 * the panel, softened, so the content sits *in* the field rather than on top
 * of it.
 *
 * Tones are unchanged in name and meaning so no call site moves. `wash` is the
 * default surface; `solid` is for the rare block that must hold contrast on its
 * own; `none` is content sitting directly on the sky.
 */
type Tone = 'none' | 'wash' | 'solid'

const FILL: Record<Exclude<Tone, 'none'>, string> = {
  wash: 'rgba(25,22,52,0.42)',
  solid: 'rgba(25,22,52,0.72)',
}

const INTENSITY: Record<Exclude<Tone, 'none'>, number> = {
  wash: 40,
  solid: 60,
}

const ABSOLUTE = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const

export interface PixelPanelProps extends ViewProps {
  tone?: Tone
  /**
   * Mark this as the screen's single focal block.
   *
   * The four corner ticks this used to draw were the pixel idiom's way of
   * saying "look here". Glass says it with a lit edge instead: the border goes
   * from a neutral highlight to a gold one. One per screen.
   */
  focal?: boolean
  className?: string
}

export function PixelPanel({
  tone = 'wash',
  focal = false,
  className = '',
  children,
  style,
  ...rest
}: PixelPanelProps) {
  const blurTarget = useBlurTarget()

  // Spread rather than pass `blurTarget={x ?? undefined}`: under
  // exactOptionalPropertyTypes an explicit `undefined` is not the same as an
  // absent prop, and expo-blur does not accept one.
  const blur = blurTarget?.current
    ? ({ blurTarget, blurMethod: 'dimezisBlurViewSdk31Plus' } as const)
    : ({ blurMethod: 'none' } as const)

  if (tone === 'none') {
    return (
      <View className={className} style={style} {...rest}>
        {children}
      </View>
    )
  }

  return (
    <View
      className={className}
      style={[
        {
          borderRadius: 20,
          // The one place a 1px rule is right. This is not a divider, it is the
          // lit edge of a pane of glass, and at 2px it stops reading as light
          // catching an edge and starts reading as a frame — which is the thing
          // this whole direction removed.
          borderWidth: 1,
          borderColor: focal ? 'rgba(255,204,77,0.28)' : 'rgba(232,230,245,0.10)',
          // Required, or Android draws the blur square inside a rounded border.
          overflow: 'hidden',
        },
        style,
      ]}
      {...rest}
    >
      {/*
        Both of these matter on Android and neither is the default. `blurMethod`
        defaults to 'none', which is a flat semi-transparent view and no blur at
        all; and the Dimezis methods themselves fall back to 'none' unless a
        `blurTarget` is supplied. Without the provider above this component, the
        glass is not glass — it just quietly looks like a slightly darker box.
      */}
      <BlurView
        intensity={INTENSITY[tone]}
        blurReductionFactor={2}
        tint="dark"
        style={ABSOLUTE}
        {...blur}
      />
      <View style={{ backgroundColor: FILL[tone], padding: 20 }}>{children}</View>
    </View>
  )
}
