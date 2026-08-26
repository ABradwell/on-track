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
    // Nothing in an 8-bit interface is rounded.
    borderRadius: { none: 0 },
    // Every rule in the app is 2px. 1px is Material's weight and appears in no
    // reference image; 4px is NES chrome and is what made this feel cluttered.
    borderWidth: { 0: '0px', 2: '2px', DEFAULT: '2px' },
    fontFamily: {
      display: ['PressStart2P_400Regular'],
      body: ['PixelifySans_400Regular'],
      bodybold: ['PixelifySans_700Bold'],
    },
    fontSize: { '2xs': 8, sm: 12, base: 16, lg: 20, xl: 24, '2xl': 32 },
    // Units are mandatory here. A unitless lineHeight is read as a MULTIPLIER,
    // so `leading-6: 24` became 24x the font size — 384px line boxes that blew
    // every screen apart while looking, in the config, entirely reasonable.
    lineHeight: {
      3: '12px',
      4: '16px',
      5: '20px',
      6: '24px',
      7: '28px',
      10: '40px',
    },
    letterSpacing: { normal: '0px', wide: '1px', wider: '2px' },
    extend: {},
  },
  plugins: [],
}
