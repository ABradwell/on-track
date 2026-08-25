import {
  acceptFollow,
  fetchActivity,
  fetchFollowedStats,
  fetchFollowers,
  fetchFollowing,
  removeFollow,
  requestFollow,
  searchProfiles,
  type ActivityEvent,
  type FollowEdge,
  type FollowedStats,
  type PublicProfile,
} from '@on-track/core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useSession } from '@/features/auth/useSession'
import { queryKeys } from '@/lib/queryKeys'
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase'

export interface SocialState {
  following: FollowEdge[]
  followers: FollowEdge[]
  stats: FollowedStats[]
  /** Requests waiting on your decision. */
  pendingRequests: FollowEdge[]
  isAvailable: boolean
  isLoading: boolean
  error: Error | null
}

export function useSocial(): SocialState {
  const { session } = useSession()
  const userId = session?.user.id ?? null
  const live = isSupabaseConfigured && Boolean(userId)

  const query = useQuery({
    queryKey: queryKeys.social(userId),
    queryFn: async () => {
      const db = requireSupabase()
      const id = userId as string

      const [following, followers, stats] = await Promise.all([
        fetchFollowing(db, id),
        fetchFollowers(db, id),
        fetchFollowedStats(db),
      ])

      return { following, followers, stats }
    },
    enabled: live,
  })

  const followers = query.data?.followers ?? []

  return {
    following: query.data?.following ?? [],
    followers,
    stats: query.data?.stats ?? [],
    pendingRequests: followers.filter((edge) => edge.status === 'pending'),
    isAvailable: live,
    isLoading: live && query.isPending,
    error: query.error,
  }
}

export function useActivity(): {
  events: ActivityEvent[]
  isLoading: boolean
  error: Error | null
} {
  const { session } = useSession()
  const userId = session?.user.id ?? null
  const live = isSupabaseConfigured && Boolean(userId)

  const query = useQuery({
    queryKey: queryKeys.activity(userId),
    // No user filter: RLS decides whose activity is visible.
    queryFn: () => fetchActivity(requireSupabase()),
    enabled: live,
  })

  return {
    events: query.data ?? [],
    isLoading: live && query.isPending,
    error: query.error,
  }
}

function useSocialMutation<TArgs>(fn: (userId: string, args: TArgs) => Promise<unknown>) {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? null

  return useMutation({
    mutationFn: (args: TArgs) => {
      if (!userId) throw new Error('Not signed in')
      return fn(userId, args)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.social(userId) })
      // Accepting a follow changes whose activity is visible.
      void queryClient.invalidateQueries({ queryKey: queryKeys.activity(userId) })
    },
  })
}

export function useRequestFollow() {
  return useSocialMutation<string>((userId, followeeId) =>
    requestFollow(requireSupabase(), userId, followeeId),
  )
}

export function useAcceptFollow() {
  return useSocialMutation<string>((userId, followerId) =>
    acceptFollow(requireSupabase(), followerId, userId),
  )
}

/** Withdraw a request you sent, or remove a follower. */
export function useRemoveFollow() {
  return useSocialMutation<{ followerId: string; followeeId: string }>((_userId, args) =>
    removeFollow(requireSupabase(), args.followerId, args.followeeId),
  )
}

export function useProfileSearch(term: string) {
  const { session } = useSession()
  const userId = session?.user.id ?? null
  const live = isSupabaseConfigured && Boolean(userId) && term.trim().length >= 2

  const query = useQuery({
    queryKey: ['profile-search', term.trim(), userId],
    queryFn: () => searchProfiles(requireSupabase(), term, userId as string),
    enabled: live,
  })

  return {
    results: (query.data ?? []) as PublicProfile[],
    isSearching: live && query.isPending,
  }
}
