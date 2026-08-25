/**
 * The XP curve.
 *
 * Each level costs 100 XP more than the last: level 1 to 2 is 100, 2 to 3 is
 * 200, and so on. Linear-increment rather than exponential, because the XP
 * source is real effort — finishing a skill node — and an exponential curve
 * would make later levels feel unreachable rather than earned.
 */
export const XP_STEP = 100

/** XP needed to go from `level` to the next one. */
export function xpForLevel(level: number): number {
  return XP_STEP * Math.max(1, Math.floor(level))
}

/** Cumulative XP required to have reached `level`. Level 1 costs nothing. */
export function totalXpForLevel(level: number): number {
  const l = Math.max(1, Math.floor(level))
  return (XP_STEP * (l - 1) * l) / 2
}

export interface LevelState {
  level: number
  /** XP earned since reaching the current level. */
  xpIntoLevel: number
  /** XP the current level costs in total. */
  xpForNextLevel: number
  /** 0–1 progress through the current level. */
  fraction: number
  totalXp: number
}

/**
 * The level a given amount of XP has reached.
 *
 * Walks the curve rather than inverting it. The closed form involves a square
 * root, and a floating-point result landing a hair under an exact boundary
 * would show someone as level 4 with a full bar instead of level 5.
 */
export function levelFromXp(totalXp: number): LevelState {
  const xp = Math.max(0, Math.floor(totalXp))

  let level = 1
  let consumed = 0

  // Bounded so a corrupt value cannot spin. 500 levels is far beyond reach.
  while (level < 500 && consumed + xpForLevel(level) <= xp) {
    consumed += xpForLevel(level)
    level += 1
  }

  const xpForNextLevel = xpForLevel(level)
  const xpIntoLevel = xp - consumed

  return {
    level,
    xpIntoLevel,
    xpForNextLevel,
    fraction: xpForNextLevel === 0 ? 0 : xpIntoLevel / xpForNextLevel,
    totalXp: xp,
  }
}

/** Whether adding XP crosses a level boundary, so the UI can celebrate it. */
export function levelsGained(beforeXp: number, afterXp: number): number {
  return Math.max(0, levelFromXp(afterXp).level - levelFromXp(beforeXp).level)
}
