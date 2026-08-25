import { describe, expect, it } from 'vitest'

import { levelFromXp, levelsGained, totalXpForLevel, xpForLevel } from './levels'

describe('the XP curve', () => {
  it('costs 100 more per level', () => {
    expect(xpForLevel(1)).toBe(100)
    expect(xpForLevel(2)).toBe(200)
    expect(xpForLevel(3)).toBe(300)
  })

  it('accumulates correctly', () => {
    expect(totalXpForLevel(1)).toBe(0)
    expect(totalXpForLevel(2)).toBe(100)
    expect(totalXpForLevel(3)).toBe(300)
    expect(totalXpForLevel(4)).toBe(600)
  })
})

describe('levelFromXp', () => {
  it('starts everyone at level 1', () => {
    const state = levelFromXp(0)

    expect(state.level).toBe(1)
    expect(state.xpIntoLevel).toBe(0)
    expect(state.fraction).toBe(0)
  })

  it('reports progress within a level', () => {
    const state = levelFromXp(50)

    expect(state.level).toBe(1)
    expect(state.xpIntoLevel).toBe(50)
    expect(state.xpForNextLevel).toBe(100)
    expect(state.fraction).toBe(0.5)
  })

  it('levels up exactly on the boundary, not one XP later', () => {
    expect(levelFromXp(99).level).toBe(1)
    expect(levelFromXp(100).level).toBe(2)
    expect(levelFromXp(100).xpIntoLevel).toBe(0)
    expect(levelFromXp(100).fraction).toBe(0)
  })

  it('handles several levels of accumulated XP', () => {
    // 100 + 200 = 300 reaches level 3.
    expect(levelFromXp(299).level).toBe(2)
    expect(levelFromXp(300).level).toBe(3)
    expect(levelFromXp(599).level).toBe(3)
    expect(levelFromXp(600).level).toBe(4)
  })

  it('never reports a fraction outside 0 to 1', () => {
    for (let xp = 0; xp < 3000; xp += 7) {
      const state = levelFromXp(xp)
      expect(state.fraction).toBeGreaterThanOrEqual(0)
      expect(state.fraction).toBeLessThan(1)
    }
  })

  it('treats negative or fractional XP as a whole non-negative amount', () => {
    expect(levelFromXp(-50).level).toBe(1)
    expect(levelFromXp(150.9).xpIntoLevel).toBe(50)
  })

  it('terminates on an absurd value rather than spinning', () => {
    expect(levelFromXp(Number.MAX_SAFE_INTEGER).level).toBe(500)
  })
})

describe('levelsGained', () => {
  it('reports a crossing so the UI can celebrate it', () => {
    expect(levelsGained(90, 110)).toBe(1)
    expect(levelsGained(0, 300)).toBe(2)
  })

  it('reports nothing when no boundary is crossed', () => {
    expect(levelsGained(10, 90)).toBe(0)
  })

  it('never reports a negative gain', () => {
    expect(levelsGained(300, 0)).toBe(0)
  })
})
