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
    // Replace rather than extend: the constrained palette is the point.
    colors: { transparent: 'transparent', ...palette },
    // Every spacing step is a multiple of 4.
    spacing: {
      0: 0,
      px: 1,
      1: 4,
      2: 8,
      3: 12,
      4: 16,
      5: 20,
      6: 24,
      8: 32,
      10: 40,
      12: 48,
      16: 64,
      20: 80,
    },
    // Nothing in an 8-bit interface is rounded.
    borderRadius: { none: 0 },
    fontFamily: {
      display: ['PressStart2P_400Regular'],
      body: ['PixelifySans_400Regular'],
      bold: ['PixelifySans_700Bold'],
    },
    extend: {
      borderWidth: { 1: 1, 2: 2, 4: 4 },
      fontSize: {
        '2xs': 8,
        xs: 10,
        sm: 12,
        base: 14,
        lg: 18,
        xl: 22,
        '2xl': 28,
      },
    },
  },
  plugins: [],
}
