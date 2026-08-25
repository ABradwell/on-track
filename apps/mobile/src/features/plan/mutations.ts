import {
  addContribution,
  archiveGoal,
  createExpense,
  createGoal,
  deactivateExpense,
  saveIncome,
  setRegion,
  type IncomeInput,
  type NewExpense,
  type NewGoal,
  type Region,
} from '@on-track/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useSession } from '@/features/auth/useSession'
import { requireSupabase } from '@/lib/supabase'
import { queryKeys } from '@/lib/queryKeys'

/**
 * Every mutation here invalidates the plan, because all of them change one of
 * its inputs and therefore the recommended route and every projected date.
 */
function usePlanMutation<TArgs>(fn: (userId: string, args: TArgs) => Promise<unknown>) {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const userId = session?.user.id ?? null

  return useMutation({
    mutationFn: (args: TArgs) => {
      if (!userId) throw new Error('Not signed in')
      return fn(userId, args)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.planInputs(userId) })
    },
  })
}

export function useSaveIncome() {
  return usePlanMutation<{ income: IncomeInput; region: Region }>(async (userId, args) => {
    const db = requireSupabase()
    // Region lives on the profile but decides which tax bands apply, so it is
    // saved alongside income rather than buried in a settings screen.
    await Promise.all([saveIncome(db, userId, args.income), setRegion(db, userId, args.region)])
  })
}

export function useCreateExpense() {
  return usePlanMutation<NewExpense>((userId, expense) =>
    createExpense(requireSupabase(), userId, expense),
  )
}

export function useRemoveExpense() {
  return usePlanMutation<string>((_userId, expenseId) =>
    deactivateExpense(requireSupabase(), expenseId),
  )
}

export function useCreateGoal() {
  return usePlanMutation<NewGoal>((userId, goal) => createGoal(requireSupabase(), userId, goal))
}

export function useArchiveGoal() {
  return usePlanMutation<string>((_userId, goalId) => archiveGoal(requireSupabase(), goalId))
}

export function useAddContribution() {
  return usePlanMutation<{ goalId: string; amount: number; note?: string }>((userId, args) =>
    addContribution(requireSupabase(), userId, args.goalId, args.amount, args.note),
  )
}
