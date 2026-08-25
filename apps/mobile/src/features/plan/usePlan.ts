import {
  buildPlan,
  fetchPlanInputs,
  monthKeyFromDate,
  restOfUk,
  scotland,
  type Expense,
  type Goal,
  type IncomeInput,
  type Plan,
  type PlanInputs,
  type Region,
} from '@on-track/core'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { useSession } from '@/features/auth/useSession'
import { queryKeys } from '@/lib/queryKeys'
import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase'
import { DEMO_EXPENSES, DEMO_GOALS, DEMO_INCOME } from './demoState'

const DEMO_INPUTS: PlanInputs = {
  income: DEMO_INCOME,
  expenses: DEMO_EXPENSES,
  goals: DEMO_GOALS,
  region: 'rest_of_uk',
}

export interface PlanState {
  plan: Plan | null
  goals: Goal[]
  /** Raw inputs, so an edit form can prefill from what is already stored. */
  income: IncomeInput | null
  expenses: Expense[]
  region: Region
  /** True when running on placeholder data because Supabase is not configured. */
  isDemo: boolean
  isLoading: boolean
  error: Error | null
  /** Signed in, but no income recorded yet, so there is nothing to plan with. */
  needsIncome: boolean
}

/**
 * The plan for the signed-in user, or the placeholder plan when there is no
 * backend configured.
 *
 * All the arithmetic lives in buildPlan; this hook only decides which inputs to
 * feed it and which tax config the user's region calls for.
 */
export function usePlan(): PlanState {
  const { session } = useSession()
  const userId = session?.user.id ?? null
  const live = isSupabaseConfigured && Boolean(userId)

  const query = useQuery({
    queryKey: queryKeys.planInputs(userId),
    queryFn: () => fetchPlanInputs(requireSupabase(), userId as string),
    enabled: live,
  })

  const inputs = live ? query.data : DEMO_INPUTS

  const plan = useMemo(() => {
    if (!inputs?.income) return null

    return buildPlan({
      income: inputs.income,
      expenses: inputs.expenses,
      goals: inputs.goals,
      // Scotland has six income tax bands against the rest of the UK's three.
      config: inputs.region === 'scotland' ? scotland : restOfUk,
      // The clock is read here, at the edge, and passed in. Nothing inside the
      // engine reads it, which is what keeps projections reproducible.
      startMonth: monthKeyFromDate(new Date()),
    })
  }, [inputs])

  return {
    plan,
    goals: inputs?.goals ?? [],
    income: inputs?.income ?? null,
    expenses: inputs?.expenses ?? [],
    region: inputs?.region ?? 'rest_of_uk',
    isDemo: !live,
    isLoading: live && query.isPending,
    error: query.error,
    needsIncome: Boolean(inputs) && !inputs?.income,
  }
}
