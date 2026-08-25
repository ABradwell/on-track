import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  ACHIEVEMENTS,
  achievementByKey,
  newlyEarned,
  type AchievementContext,
} from './achievements'

const nothing: AchievementContext = {
  nodesCompleted: 0,
  treesCompleted: 0,
  goalsCompleted: 0,
  goalsCompletedEarly: 0,
  totalSaved: 0,
  currentStreak: 0,
  longestStreak: 0,
  level: 1,
}

const keysOf = (context: Partial<AchievementContext>, unlocked: string[] = []) =>
  newlyEarned({ ...nothing, ...context }, unlocked).map((a) => a.key)

describe('newlyEarned', () => {
  it('awards nothing to a brand new player', () => {
    expect(keysOf({})).toEqual([])
  })

  it('awards the first skill on the first completion', () => {
    expect(keysOf({ nodesCompleted: 1 })).toContain('first_node')
  })

  it('awards every threshold passed at once', () => {
    const earned = keysOf({ nodesCompleted: 10 })

    expect(earned).toContain('first_node')
    expect(earned).toContain('ten_nodes')
  })

  it('never re-awards something already unlocked', () => {
    const earned = keysOf({ nodesCompleted: 10 }, ['first_node'])

    expect(earned).not.toContain('first_node')
    expect(earned).toContain('ten_nodes')
  })

  it('awards the savings tiers at the right amounts', () => {
    expect(keysOf({ totalSaved: 99_999 })).not.toContain('saved_1k')
    expect(keysOf({ totalSaved: 100_000 })).toContain('saved_1k')
    expect(keysOf({ totalSaved: 999_999 })).not.toContain('saved_10k')
    expect(keysOf({ totalSaved: 1_000_000 })).toContain('saved_10k')
  })

  it('measures streak achievements against the longest, not the current', () => {
    // A broken streak should not take back an achievement already earned.
    expect(keysOf({ currentStreak: 0, longestStreak: 3 })).toContain('streak_3')
  })

  it('awards being early only when a goal actually beat its deadline', () => {
    expect(keysOf({ goalsCompleted: 1 })).not.toContain('ahead_of_schedule')
    expect(keysOf({ goalsCompleted: 1, goalsCompletedEarly: 1 })).toContain('ahead_of_schedule')
  })

  it('awards levels at their thresholds', () => {
    expect(keysOf({ level: 4 })).not.toContain('level_5')
    expect(keysOf({ level: 5 })).toContain('level_5')
    expect(keysOf({ level: 10 })).toContain('level_10')
  })
})

describe('the catalogue', () => {
  it('has unique keys', () => {
    const keys = ACHIEVEMENTS.map((a) => a.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('looks up by key', () => {
    expect(achievementByKey('first_node')?.title).toBe('First Steps')
    expect(achievementByKey('nonsense')).toBeUndefined()
  })

  it('matches the seed migration exactly', () => {
    // user_achievements has a foreign key onto achievements.key. An achievement
    // that exists only in TypeScript would fail to unlock at runtime, and one
    // that exists only in SQL would never be awarded.
    const here = dirname(fileURLToPath(import.meta.url))
    const migration = resolve(
      here,
      '../../../../supabase/migrations/20260825130000_seed_achievements.sql',
    )
    const sql = readFileSync(migration, 'utf8')

    const seeded = [...sql.matchAll(/^\s*\('([a-z0-9_]+)',/gm)].map((m) => m[1])
    const defined = ACHIEVEMENTS.map((a) => a.key)

    expect(seeded.sort()).toEqual(defined.sort())
  })
})
