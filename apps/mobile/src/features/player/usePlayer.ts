import {
  computeStreaks,
  fetchContributionMonths,
  fetchPlayerStats,
  fetchUnlockedAchievements,
  levelFromXp,
  monthKeyFromDate,
  newlyEarned,
  unlockAchievements,
  type AchievementDef,
  type LevelState,
  type PlayerStats,
  type StreakState,
} from '@on-track/core'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef } from 'react'

import { useSession } from '@/features/auth/useSession'
import { queryKeys } from '@/lib/queryKeys'
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase'

/** What the placeholder player looks like, so the screen has something to show. */
const DEMO_STATS: PlayerStats = {
  earnedXp: 340,
  nodesCompleted: 3,
  totalSaved: 112_000,
  goalsCompleted: 1,
  goalsCompletedEarly: 0,
  treesCompleted: 0,
}

const DEMO_MONTHS = ['2026-06', '2026-07', '2026-08']

export interface PlayerState {
  stats: PlayerStats
  level: LevelState
  streak: StreakState
  unlocked: string[]
  /** Earned but not yet recorded, so the UI can celebrate them. */
  justEarned: AchievementDef[]
  isDemo: boolean
  isLoading: boolean
  error: Error | null
}

/**
 * The player's level, streak and achievements.
 *
 * Every figure is derived: the level from XP, the streak from contribution
 * months, the achievements from both. Nothing here is a counter that could
 * disagree with the data behind it.
 */
export function usePlayer(): PlayerState {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? null
  const live = isSupabaseConfigured && Boolean(userId)

  const query = useQuery({
    queryKey: queryKeys.player(userId),
    queryFn: async () => {
      const db = requireSupabase()
      const id = userId as string

      const [stats, months, unlocked] = await Promise.all([
        fetchPlayerStats(db, id),
        fetchContributionMonths(db, id),
        fetchUnlockedAchievements(db, id),
      ])

      return { stats, months, unlocked }
    },
    enabled: live,
  })

  const data = useMemo(
    () => (live ? query.data : { stats: DEMO_STATS, months: DEMO_MONTHS, unlocked: [] }),
    [live, query.data],
  )

  const derived = useMemo(() => {
    const stats = data?.stats ?? DEMO_STATS
    const level = levelFromXp(stats.earnedXp)
    const streak = computeStreaks(data?.months ?? [], monthKeyFromDate(new Date()))

    const justEarned = newlyEarned(
      {
        nodesCompleted: stats.nodesCompleted,
        treesCompleted: stats.treesCompleted,
        goalsCompleted: stats.goalsCompleted,
        goalsCompletedEarly: stats.goalsCompletedEarly,
        totalSaved: stats.totalSaved,
        currentStreak: streak.current,
        longestStreak: streak.longest,
        level: level.level,
      },
      data?.unlocked ?? [],
    )

    return { stats, level, streak, justEarned }
  }, [data])

  // Persist anything newly earned, once. The ref guards against a re-render
  // firing a second write before the invalidated query has come back.
  const recording = useRef(false)

  useEffect(() => {
    if (!live || derived.justEarned.length === 0 || recording.current) return

    recording.current = true
    const keys = derived.justEarned.map((a) => a.key)

    void unlockAchievements(requireSupabase(), userId as string, keys)
      .then(() => queryClient.invalidateQueries({ queryKey: queryKeys.player(userId) }))
      .finally(() => {
        recording.current = false
      })
  }, [live, derived.justEarned, queryClient, userId])

  return {
    stats: derived.stats,
    level: derived.level,
    streak: derived.streak,
    unlocked: data?.unlocked ?? [],
    justEarned: derived.justEarned,
    isDemo: !live,
    isLoading: live && query.isPending,
    error: query.error,
  }
}
