import { fetchTrees, type TreeSummary } from '@on-track/core'
import { useQuery } from '@tanstack/react-query'

import { queryKeys } from '@/lib/queryKeys'
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase'

export interface TreesState {
  trees: TreeSummary[]
  isDemo: boolean
  isLoading: boolean
  error: Error | null
}

/**
 * Every tree the user can read.
 *
 * No user filter: RLS already limits this to trees they own, plus public ones
 * and, once the social layer lands, friends' trees.
 */
export function useTrees(): TreesState {
  const live = isSupabaseConfigured

  const query = useQuery({
    queryKey: queryKeys.trees(),
    queryFn: () => fetchTrees(requireSupabase()),
    enabled: live,
  })

  return {
    trees: query.data ?? [],
    isDemo: !live,
    isLoading: live && query.isPending,
    error: query.error,
  }
}
