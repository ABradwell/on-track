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
  /** Headings, numbers, stat readouts. Unreadable below ~10px or in paragraphs. */
  display: 'PressStart2P_400Regular',
  /** Body copy and anything longer than a few words. */
  body: 'PixelifySans_400Regular',
  bodyBold: 'PixelifySans_700Bold',
} as const

/** Hard offset shadows, never blurred. The depth cue of the era. */
export const SHADOW_OFFSET = 4

/** Node states drive colour across the whole skill tree. */
export const NODE_STATE_COLORS = {
  locked: { fill: COLORS.ink, border: COLORS.steel, text: COLORS.steel },
  available: { fill: COLORS.slate, border: COLORS.sky, text: COLORS.bone },
  in_progress: { fill: COLORS.slate, border: COLORS.amber, text: COLORS.bone },
  complete: { fill: COLORS.jade, border: COLORS.gold, text: COLORS.bone },
} as const
