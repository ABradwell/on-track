/**
 * Type declaration for the CommonJS palette.
 *
 * palette.cjs stays CommonJS so tailwind.config.js can require it at build
 * time; this gives the TypeScript side a shape to work with. The precise key
 * union lives in tokens.ts, which would be circular to reference from here.
 */
declare const palette: Record<string, string>
export = palette
