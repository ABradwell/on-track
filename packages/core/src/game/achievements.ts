import type { Pence } from '../money/types'

export interface AchievementContext {
  nodesCompleted: number
  treesCompleted: number
  goalsCompleted: number
  /** Goals finished before their deadline month. */
  goalsCompletedEarly: number
  totalSaved: Pence
  currentStreak: number
  longestStreak: number
  level: number
}

export interface AchievementDef {
  key: string
  title: string
  description: string
  spriteKey: string
  isEarned: (context: AchievementContext) => boolean
}

/**
 * The achievement catalogue.
 *
 * This is the source of truth. The `achievements` table is seeded from it by
 * migration 20260825130000, and a test asserts the two agree — the foreign key
 * on user_achievements would otherwise reject an unlock at runtime for an
 * achievement that exists only in code.
 *
 * Deliberately weighted towards effort rather than amount. "Saved £10,000" is
 * mostly a function of income; "twelve months without missing one" is not.
 */
export const ACHIEVEMENTS: AchievementDef[] = [
  {
    key: 'first_node',
    title: 'First Steps',
    description: 'Complete your first skill.',
    spriteKey: 'boot',
    isEarned: (c) => c.nodesCompleted >= 1,
  },
  {
    key: 'ten_nodes',
    title: 'Apprentice',
    description: 'Complete ten skills.',
    spriteKey: 'hammer',
    isEarned: (c) => c.nodesCompleted >= 10,
  },
  {
    key: 'tree_complete',
    title: 'Mastery',
    description: 'Complete an entire skill tree.',
    spriteKey: 'crown',
    isEarned: (c) => c.treesCompleted >= 1,
  },
  {
    key: 'first_goal',
    title: 'Saved Up',
    description: 'Fully fund your first goal.',
    spriteKey: 'coin',
    isEarned: (c) => c.goalsCompleted >= 1,
  },
  {
    key: 'ahead_of_schedule',
    title: 'Ahead of Schedule',
    description: 'Hit a goal before its deadline.',
    spriteKey: 'clock',
    isEarned: (c) => c.goalsCompletedEarly >= 1,
  },
  {
    key: 'streak_3',
    title: 'Consistent',
    description: 'Contribute three months running.',
    spriteKey: 'flame',
    isEarned: (c) => c.longestStreak >= 3,
  },
  {
    key: 'streak_12',
    title: 'A Full Year',
    description: 'Contribute twelve months running.',
    spriteKey: 'flame_blue',
    isEarned: (c) => c.longestStreak >= 12,
  },
  {
    key: 'saved_1k',
    title: 'Four Figures',
    description: 'Put away £1,000 in total.',
    spriteKey: 'chest',
    isEarned: (c) => c.totalSaved >= 100_000,
  },
  {
    key: 'saved_10k',
    title: 'Five Figures',
    description: 'Put away £10,000 in total.',
    spriteKey: 'vault',
    isEarned: (c) => c.totalSaved >= 1_000_000,
  },
  {
    key: 'level_5',
    title: 'Seasoned',
    description: 'Reach level 5.',
    spriteKey: 'star',
    isEarned: (c) => c.level >= 5,
  },
  {
    key: 'level_10',
    title: 'Veteran',
    description: 'Reach level 10.',
    spriteKey: 'star_gold',
    isEarned: (c) => c.level >= 10,
  },
]

/**
 * Achievements earned but not yet recorded.
 *
 * Returns only the newly earned ones so the caller can both persist them and
 * celebrate them. An already-unlocked achievement never comes back, so it
 * cannot be announced twice.
 */
export function newlyEarned(
  context: AchievementContext,
  alreadyUnlocked: readonly string[],
): AchievementDef[] {
  const unlocked = new Set(alreadyUnlocked)

  return ACHIEVEMENTS.filter(
    (achievement) => !unlocked.has(achievement.key) && achievement.isEarned(context),
  )
}

export function achievementByKey(key: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.key === key)
}
