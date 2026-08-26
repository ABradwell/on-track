import palette from '../palette.cjs'

/**
 * Typed design tokens.
 *
 * Tailwind classes cover most styling, but the Skia canvas draws with raw hex
 * values and cannot read Tailwind classes, so both consume this same palette.
 */
export const COLORS = palette as Record<PaletteName, string>

export type PaletteName =
  | 'void'
  | 'ink'
  | 'slate'
  | 'steel'
  | 'mist'
  | 'bone'
  | 'gold'
  | 'amber'
  | 'ember'
  | 'moss'
  | 'jade'
  | 'sky'
  | 'deep'
  | 'arcane'
  | 'rose'
  | 'rust'

/**
 * Spacing is always a multiple of 4. Nothing in this app sits on a half pixel.
 */
export const SPACE = {
  px: 1,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
} as const

export const FONTS = {
  /**
   * The wordmark, and nothing else.
   *
   * Press Start 2P used to carry headings, figures and money. It now appears
   * once per app launch. The sky is where the era lives; the foreground is
   * where the numbers live, and those two jobs wanted different faces.
   */
  mark: 'PressStart2P_400Regular',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const

/**
 * The dusk ramp behind every screen.
 *
 * Stop 0 is identical to `void`, which is app.json's backgroundColor and splash
 * colour, so launch flows into the app with no seam. The top 92% stays inside a
 * tight dark band and every text tone is verified against stop 3 (#2E2456), the
 * lightest ground text can ever sit on. The warm horizon lives only in the
 * bottom 8% and is always covered by the ridge silhouette.
 */
export const SKY = {
  stops: ['#0B0A13', '#141232', '#1E1B44', '#2E2456', '#8A4A3C'],
  positions: [0, 0.45, 0.75, 0.92, 1],
  /** Bayer 4x4 dither drawn across the gradient joins, so the ramp reads as pixel art. */
  band: '#1B1838',
} as const

/** Node states drive colour across the whole skill tree. */
export const NODE_STATE_COLORS = {
  locked: { fill: COLORS.ink, border: COLORS.steel, text: COLORS.steel },
  available: { fill: COLORS.slate, border: COLORS.sky, text: COLORS.bone },
  in_progress: { fill: COLORS.slate, border: COLORS.amber, text: COLORS.bone },
  complete: { fill: COLORS.jade, border: COLORS.gold, text: COLORS.bone },
} as const
