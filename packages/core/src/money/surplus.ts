import type { Pence } from './types.js'

export type ExpenseFrequency = 'monthly' | 'weekly' | 'annual'

export interface Expense {
  id: string
  label: string
  amount: Pence
  frequency: ExpenseFrequency
  isActive?: boolean
}

/**
 * Normalise an expense to a monthly figure.
 *
 * A weekly cost is 52/12 months, not 4. Treating a weekly £50 as £200/month
 * rather than £216.67 understates annual spend by £200, which is enough to
 * push a projected goal date out by a month.
 */
export function toMonthly(amount: Pence, frequency: ExpenseFrequency): Pence {
  switch (frequency) {
    case 'monthly':
      return Math.round(amount)
    case 'weekly':
      return Math.round((amount * 52) / 12)
    case 'annual':
      return Math.round(amount / 12)
  }
}

export function monthlyExpenseTotal(expenses: Expense[]): Pence {
  return expenses
    .filter((e) => e.isActive !== false)
    .reduce((sum, e) => sum + toMonthly(e.amount, e.frequency), 0)
}

/** What is left each month to put towards goals. Can be negative. */
export function monthlySurplus(netMonthlyPay: Pence, expenses: Expense[]): Pence {
  return netMonthlyPay - monthlyExpenseTotal(expenses)
}
