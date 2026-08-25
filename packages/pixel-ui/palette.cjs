/**
 * The on-track palette: sixteen colours, and no more.
 *
 * A hard constraint on the palette is what sells the 8-bit era, more than any
 * individual component does. Resist adding a seventeenth colour; pick the
 * nearest existing one instead.
 *
 * This file is CommonJS on purpose. It is the single source of truth for both
 * tailwind.config.js (which must be requireable by Metro at build time) and
 * the typed tokens in src/tokens.ts, so the two can never drift.
 */
module.exports = {
  // Ground. Darkest to lightest.
  void: '#0b0a13',
  ink: '#16142a',
  slate: '#2b2a45',
  steel: '#4a4a6a',
  mist: '#8d8bab',
  bone: '#e8e6f5',

  // Currency and completion. Gold is reserved: it means "done" or "money".
  gold: '#ffcc4d',
  amber: '#f59e2c',

  // Branch accents.
  ember: '#e5533d',
  moss: '#57c26a',
  jade: '#2f9e63',
  sky: '#4db4ff',
  deep: '#2c6fd1',
  arcane: '#a26bf0',
  rose: '#f06a9b',
  rust: '#8a4b2a',
}
