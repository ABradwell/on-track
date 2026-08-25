import { describe, expect, it } from 'vitest'

import { monthlyExpenseTotal, monthlySurplus, toMonthly, type Expense } from './surplus.js'

const expense = (
  over: Partial<Expense> & Pick<Expense, 'id' | 'amount' | 'frequency'>,
): Expense => ({
  label: over.id,
  ...over,
})

describe('expense normalisation', () => {
  it('passes a monthly amount through', () => {
    expect(toMonthly(50_000, 'monthly')).toBe(50_000)
  })

  it('converts weekly using 52/12, not 4', () => {
    // £50/week is £216.67/month, not £200.
    expect(toMonthly(5_000, 'weekly')).toBe(21_667)
  })

  it('converts annual by twelfths', () => {
    expect(toMonthly(120_000, 'annual')).toBe(10_000)
  })

  it('sums only the active expenses', () => {
    const expenses = [
      expense({ id: 'rent', amount: 90_000, frequency: 'monthly' }),
      expense({ id: 'gym', amount: 3_000, frequency: 'monthly', isActive: false }),
      expense({ id: 'insurance', amount: 24_000, frequency: 'annual' }),
    ]

    expect(monthlyExpenseTotal(expenses)).toBe(92_000)
  })
})

describe('monthlySurplus', () => {
  it('subtracts normalised outgoings from take-home', () => {
    const expenses = [expense({ id: 'rent', amount: 90_000, frequency: 'monthly' })]
    expect(monthlySurplus(200_000, expenses)).toBe(110_000)
  })

  it('goes negative when outgoings exceed take-home, rather than clamping', () => {
    const expenses = [expense({ id: 'rent', amount: 250_000, frequency: 'monthly' })]
    expect(monthlySurplus(200_000, expenses)).toBe(-50_000)
  })
})
