const palette = require('@on-track/pixel-ui/palette')

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
    '../../packages/pixel-ui/src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    // Replace rather than extend throughout: a deleted step must actually stop
    // generating. `fontSize` and `borderWidth` previously sat under `extend`,
    // so `text-2xl` and `border-4` kept resolving to Tailwind defaults even
    // after being dropped here.
    colors: { transparent: 'transparent', ...palette },
    spacing: {
      0: 0,
      px: 1,
      1: 4,
      2: 8,
      3: 12,
      4: 16,
      5: 20,
      6: 24,
      7: 28,
      8: 32,
      10: 40,
      12: 48,
      14: 56,
      16: 64,
      20: 80,
      24: 96,
    },
    // Glass has corners. `lg` is the panel; `md` is a button; `sm` is a chip.
    borderRadius: { none: 0, sm: 8, md: 14, lg: 20, full: 9999 },
    // 1px is the lit edge of a pane of glass; 2px is a rule that divides
    // something. They are different jobs, so both exist and neither is default
    // by accident.
    borderWidth: { 0: '0px', 1: '1px', 2: '2px', DEFAULT: '1px' },
    fontFamily: {
      mark: ['PressStart2P_400Regular'],
      body: ['Inter_400Regular'],
      medium: ['Inter_500Medium'],
      semibold: ['Inter_600SemiBold'],
    },
    // Named for the job rather than for a t-shirt size, because the old keys
    // meant different pixel values and a stale `text-base` would have silently
    // resized rather than failed.
    fontSize: { micro: 11, caption: 13, body: 14, base: 15, lg: 18, xl: 22, hero: 46 },
    // Units are mandatory here. A unitless lineHeight is read as a MULTIPLIER,
    // so `leading-6: 24` became 24x the font size — 384px line boxes that blew
    // every screen apart while looking, in the config, entirely reasonable.
    lineHeight: {
      4: '16px',
      5: '20px',
      6: '24px',
      7: '28px',
      12: '48px',
    },
    // Inter needs negative tracking as it gets large, or the hero figure reads
    // as spaced-out rather than as one number.
    letterSpacing: {
      tighter: '-1.6px',
      tight: '-0.5px',
      normal: '0px',
      wide: '0.6px',
      wider: '1.4px',
    },
    extend: {},
  },
  plugins: [],
}
