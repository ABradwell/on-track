import {
  deriveNodeStatuses,
  fetchTreeContents,
  fetchTreeProgress,
  setNodeStatus,
  treeCompletion,
  type NodeStatus,
  type TreeEdge,
} from '@on-track/core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import { useSession } from '@/features/auth/useSession'
import { queryKeys } from '@/lib/queryKeys'
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase'
import { JEWELLERY_EDGES, JEWELLERY_NODES, JEWELLERY_PROGRESS } from './jewelleryTree'

/** Stable empty reference, so an unloaded query does not churn the memos. */
const EMPTY_PROGRESS: Record<string, NodeStatus> = {}

export interface TreeNodeView {
  id: string
  title: string
  description: string | null
  xpValue: number
  posX?: number
  posY?: number
}

export interface TreeState {
  nodes: TreeNodeView[]
  edges: TreeEdge[]
  statuses: Record<string, NodeStatus>
  completion: ReturnType<typeof treeCompletion>
  isDemo: boolean
  isLoading: boolean
  error: Error | null
  setStatus: (nodeId: string, status: NodeStatus) => void
  isSaving: boolean
}

/**
 * A tree's structure and the signed-in user's progress through it.
 *
 * Falls back to the seeded jewellery tree when there is no backend, with
 * completion held in local state so the interaction still works. Someone can
 * tap through the tree and see it unlock before Supabase exists.
 */
export function useTree(treeId: string | null): TreeState {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? null
  // 'demo' is an explicit request for the placeholder tree rather than a
  // missing id, so the screen works before any tree exists.
  const live = isSupabaseConfigured && Boolean(userId) && Boolean(treeId) && treeId !== 'demo'

  const [demoProgress, setDemoProgress] = useState<Record<string, NodeStatus>>(JEWELLERY_PROGRESS)

  const contentsQuery = useQuery({
    queryKey: queryKeys.treeContents(treeId),
    queryFn: () => fetchTreeContents(requireSupabase(), treeId as string),
    enabled: live,
  })

  // Memoised because the demo branch is an object literal: recreated every
  // render it would invalidate every memo downstream of it, and re-derive the
  // whole tree's statuses on each frame of a pan gesture.
  const contents = useMemo(
    () => (live ? contentsQuery.data : { nodes: JEWELLERY_NODES, edges: JEWELLERY_EDGES }),
    [live, contentsQuery.data],
  )

  const nodeIds = useMemo(() => contents?.nodes.map((n) => n.id) ?? [], [contents])

  const progressQuery = useQuery({
    queryKey: queryKeys.treeProgress(treeId, userId),
    queryFn: () => fetchTreeProgress(requireSupabase(), userId as string, nodeIds),
    enabled: live && nodeIds.length > 0,
  })

  const stored = useMemo(
    () => (live ? (progressQuery.data ?? EMPTY_PROGRESS) : demoProgress),
    [live, progressQuery.data, demoProgress],
  )

  const mutation = useMutation({
    mutationFn: ({ nodeId, status }: { nodeId: string; status: NodeStatus }) =>
      setNodeStatus(requireSupabase(), userId as string, nodeId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.treeProgress(treeId, userId) })
      // Completing a node can unlock a goal's prerequisite, which changes the
      // funding order, so the plan is stale too.
      void queryClient.invalidateQueries({ queryKey: queryKeys.planInputs(userId) })
    },
  })

  const setStatus = useCallback(
    (nodeId: string, status: NodeStatus) => {
      if (!live) {
        setDemoProgress((current) => ({ ...current, [nodeId]: status }))
        return
      }
      mutation.mutate({ nodeId, status })
    },
    [live, mutation],
  )

  const statuses = useMemo(
    () => (contents ? deriveNodeStatuses(contents.nodes, contents.edges, stored) : {}),
    [contents, stored],
  )

  const completion = useMemo(
    () => treeCompletion(contents?.nodes ?? [], statuses),
    [contents, statuses],
  )

  return {
    nodes: contents?.nodes ?? [],
    edges: contents?.edges ?? [],
    statuses,
    completion,
    isDemo: !live,
    isLoading: live && (contentsQuery.isPending || progressQuery.isPending),
    error: contentsQuery.error ?? progressQuery.error ?? mutation.error,
    setStatus,
    isSaving: mutation.isPending,
  }
}
