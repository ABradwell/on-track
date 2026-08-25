import {
  createEdge,
  createNode,
  createTreeFromBlueprint,
  deleteEdge,
  deleteNode,
  deleteTree,
  fetchTreeBlueprint,
  forkTitle,
  updateNode,
  updateTree,
  type NewNode,
  type TreeBlueprint,
  type TreeVisibility,
} from '@on-track/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useSession } from '@/features/auth/useSession'
import { queryKeys } from '@/lib/queryKeys'
import { requireSupabase } from '@/lib/supabase'

/**
 * Anything that changes a tree's structure invalidates its contents, and
 * anything that creates or removes a tree invalidates the list.
 */
function useTreeMutation<TArgs, TResult>(
  fn: (userId: string, args: TArgs) => Promise<TResult>,
  scope: { treeId?: string; list?: boolean } = {},
) {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? null

  return useMutation({
    mutationFn: (args: TArgs) => {
      if (!userId) throw new Error('Not signed in')
      return fn(userId, args)
    },
    onSuccess: () => {
      if (scope.list !== false) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.trees() })
      }
      if (scope.treeId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.treeContents(scope.treeId) })
      }
      // A structural change alters what is unlocked, which alters XP and
      // therefore the player's level.
      void queryClient.invalidateQueries({ queryKey: queryKeys.player(userId) })
    },
  })
}

export function useCreateFromTemplate() {
  return useTreeMutation<TreeBlueprint, string>((userId, blueprint) =>
    createTreeFromBlueprint(requireSupabase(), userId, blueprint),
  )
}

/**
 * Copy an existing tree into a new one you own.
 *
 * Only the structure comes across. Progress is per person, so a fork starts
 * empty even when the original is finished.
 */
export function useForkTree() {
  return useTreeMutation<{ treeId: string; title: string }, string>(async (userId, args) => {
    const db = requireSupabase()
    const blueprint = await fetchTreeBlueprint(db, args.treeId)

    return createTreeFromBlueprint(db, userId, blueprint, {
      forkedFrom: args.treeId,
      title: forkTitle(args.title),
    })
  })
}

export function useDeleteTree() {
  return useTreeMutation<string, void>((_userId, treeId) => deleteTree(requireSupabase(), treeId))
}

export function useUpdateTree(treeId: string) {
  return useTreeMutation<
    { title?: string; description?: string; themeColor?: string; visibility?: TreeVisibility },
    void
  >((_userId, changes) => updateTree(requireSupabase(), treeId, changes), { treeId })
}

export function useCreateNode(treeId: string) {
  return useTreeMutation<NewNode, string>(
    (_userId, node) => createNode(requireSupabase(), treeId, node),
    { treeId, list: false },
  )
}

export function useUpdateNode(treeId: string) {
  return useTreeMutation<{ nodeId: string; changes: Partial<NewNode> }, void>(
    (_userId, args) => updateNode(requireSupabase(), args.nodeId, args.changes),
    { treeId, list: false },
  )
}

export function useDeleteNode(treeId: string) {
  return useTreeMutation<string, void>((_userId, nodeId) => deleteNode(requireSupabase(), nodeId), {
    treeId,
    list: false,
  })
}

export function useCreateEdge(treeId: string) {
  return useTreeMutation<{ from: string; to: string }, void>(
    (_userId, args) => createEdge(requireSupabase(), treeId, args.from, args.to),
    { treeId, list: false },
  )
}

export function useDeleteEdge(treeId: string) {
  return useTreeMutation<{ from: string; to: string }, void>(
    (_userId, args) => deleteEdge(requireSupabase(), args.from, args.to),
    { treeId, list: false },
  )
}
