/**
 * TypeScript 6 rejects a side-effect import with no declaration (TS2882).
 * The Tailwind entrypoint is consumed by Metro, not by TypeScript, so it just
 * needs to be declared as an opaque module.
 */
declare module '*.css'

/**
 * Metro resolves font files as assets. Declaring them lets Skia's useFont take
 * a normal ES import instead of require(), which keeps the lint rule intact.
 */
declare module '*.ttf'
