import { describe, expect, it } from 'vitest'

import { restOfUk, scotland } from './tax/2026-27.js'
import { computeNetPay } from './computeNetPay.js'
import type { IncomeInput } from './types.js'

/**
 * These expectations are hand-computed against the CURRENTLY SEEDED config.
 * They prove the engine's logic, not the accuracy of the tax tables.
 *
 * When the 2026/27 figures are verified against gov.uk (see tax/2026-27.ts),
 * recompute this table. The point of these tests is that a change to any
 * threshold fails loudly here instead of silently shifting everyone's plan.
 */

const base: IncomeInput = {
  grossAnnual: 0,
  pensionPct: 0,
  pensionScheme: 'salary_sacrifice',
  studentLoanPlan: 'none',
  hasPostgraduateLoan: false,
}

const income = (overrides: Partial<IncomeInput>): IncomeInput => ({ ...base, ...overrides })

describe('computeNetPay — rest of UK', () => {
  it('charges nothing below the personal allowance and the NI threshold', () => {
    const r = computeNetPay(income({ grossAnnual: 1_100_000 }), restOfUk)

    expect(r.incomeTax).toBe(0)
    expect(r.nationalInsurance).toBe(0)
    expect(r.netAnnual).toBe(1_100_000)
  })

  it('charges basic rate only, on a £30,000 salary', () => {
    const r = computeNetPay(income({ grossAnnual: 3_000_000 }), restOfUk)

    expect(r.personalAllowance).toBe(1_257_000)
    expect(r.taxableIncome).toBe(1_743_000)
    expect(r.incomeTax).toBe(348_600)
    expect(r.nationalInsurance).toBe(139_440)
    expect(r.netAnnual).toBe(2_511_960)
    expect(r.incomeTaxByBand).toHaveLength(1)
  })

  it('crosses into higher rate and the NI upper earnings limit, on £60,000', () => {
    const r = computeNetPay(income({ grossAnnual: 6_000_000 }), restOfUk)

    expect(r.incomeTax).toBe(1_143_200)
    // 8% up to the UEL, then 2% above it.
    expect(r.nationalInsurance).toBe(321_060)
    expect(r.netAnnual).toBe(4_535_740)
    expect(r.incomeTaxByBand.map((b) => b.rate)).toEqual([0.2, 0.4])
  })

  it('tapers the personal allowance by £1 for every £2 over £100,000', () => {
    const r = computeNetPay(income({ grossAnnual: 11_000_000 }), restOfUk)

    // £10,000 over the threshold removes £5,000 of allowance.
    expect(r.personalAllowance).toBe(757_000)
    expect(r.incomeTax).toBe(3_343_200)
    expect(r.netAnnual).toBe(7_235_740)
  })

  it('exhausts the personal allowance entirely and reaches the additional rate', () => {
    const r = computeNetPay(income({ grossAnnual: 13_000_000 }), restOfUk)

    expect(r.personalAllowance).toBe(0)
    expect(r.incomeTax).toBe(4_470_300)
    expect(r.netAnnual).toBe(8_068_640)
    expect(r.incomeTaxByBand.map((b) => b.rate)).toEqual([0.2, 0.4, 0.45])
  })
})

describe('computeNetPay — pension schemes', () => {
  const gross = 6_000_000
  const pensionPct = 0.1

  it('salary sacrifice beats net pay by exactly the NI saved on the contribution', () => {
    const sacrifice = computeNetPay(
      income({ grossAnnual: gross, pensionPct, pensionScheme: 'salary_sacrifice' }),
      restOfUk,
    )
    const netPay = computeNetPay(
      income({ grossAnnual: gross, pensionPct, pensionScheme: 'net_pay' }),
      restOfUk,
    )

    // Identical income tax: both reduce taxable pay by the contribution.
    expect(sacrifice.incomeTax).toBe(netPay.incomeTax)

    // The whole advantage is NI on £6,000, charged at the 2% upper rate here.
    expect(netPay.nationalInsurance - sacrifice.nationalInsurance).toBe(12_000)
    expect(sacrifice.netAnnual - netPay.netAnnual).toBe(12_000)
  })

  it('relief at source costs 80% of the contribution and widens the bands', () => {
    const ras = computeNetPay(
      income({ grossAnnual: gross, pensionPct, pensionScheme: 'relief_at_source' }),
      restOfUk,
    )

    expect(ras.pensionContribution).toBe(600_000)
    expect(ras.pensionCostToTakeHome).toBe(480_000)

    // The basic rate band is extended by the gross contribution, so less
    // income is charged at the higher rate than with no pension at all.
    const none = computeNetPay(income({ grossAnnual: gross }), restOfUk)
    expect(ras.incomeTax).toBeLessThan(none.incomeTax)
  })

  it('leaves NI untouched under relief at source', () => {
    const ras = computeNetPay(
      income({ grossAnnual: gross, pensionPct, pensionScheme: 'relief_at_source' }),
      restOfUk,
    )
    const none = computeNetPay(income({ grossAnnual: gross }), restOfUk)

    expect(ras.nationalInsurance).toBe(none.nationalInsurance)
  })
})

describe('computeNetPay — student loans', () => {
  it('charges on gross above the plan threshold, not on taxable pay', () => {
    const r = computeNetPay(income({ grossAnnual: 3_500_000, studentLoanPlan: 'plan_2' }), restOfUk)

    // 9% of (£35,000 - £28,470)
    expect(r.studentLoan).toBe(58_770)
  })

  it('stacks a plan loan and a postgraduate loan', () => {
    const r = computeNetPay(
      income({
        grossAnnual: 3_500_000,
        studentLoanPlan: 'plan_2',
        hasPostgraduateLoan: true,
      }),
      restOfUk,
    )

    expect(r.studentLoan).toBe(58_770)
    // 6% of (£35,000 - £21,000)
    expect(r.postgraduateLoan).toBe(84_000)
  })

  it('charges nothing below the threshold', () => {
    const r = computeNetPay(income({ grossAnnual: 2_000_000, studentLoanPlan: 'plan_2' }), restOfUk)

    expect(r.studentLoan).toBe(0)
  })
})

describe('computeNetPay — Scotland', () => {
  it('applies the Scottish bands and charges more than the rest of the UK at £60,000', () => {
    const scot = computeNetPay(income({ grossAnnual: 6_000_000 }), scotland)
    const ruk = computeNetPay(income({ grossAnnual: 6_000_000 }), restOfUk)

    expect(scot.incomeTax).toBeGreaterThan(ruk.incomeTax)
    expect(scot.region).toBe('scotland')
  })

  it('uses the same reserved NI figures as the rest of the UK', () => {
    const scot = computeNetPay(income({ grossAnnual: 6_000_000 }), scotland)
    const ruk = computeNetPay(income({ grossAnnual: 6_000_000 }), restOfUk)

    expect(scot.nationalInsurance).toBe(ruk.nationalInsurance)
  })
})

describe('computeNetPay — invariants', () => {
  const salaries = [0, 500_000, 1_257_000, 3_000_000, 5_027_000, 10_000_000, 13_000_000]

  it('returns whole pence for every field, at every salary', () => {
    for (const grossAnnual of salaries) {
      const r = computeNetPay(income({ grossAnnual, pensionPct: 0.07 }), restOfUk)

      for (const [key, value] of Object.entries(r)) {
        if (typeof value === 'number') {
          expect(Number.isInteger(value), `${key} at ${grossAnnual} was ${value}`).toBe(true)
        }
      }
    }
  })

  it('keeps gross minus deductions equal to net, at every salary', () => {
    for (const grossAnnual of salaries) {
      const r = computeNetPay(income({ grossAnnual, pensionPct: 0.07 }), restOfUk)
      expect(r.grossAnnual - r.totalDeductions).toBe(r.netAnnual)
    }
  })

  it('never produces a negative net', () => {
    for (const grossAnnual of salaries) {
      const r = computeNetPay(income({ grossAnnual, pensionPct: 0.07 }), restOfUk)
      expect(r.netAnnual).toBeGreaterThanOrEqual(0)
    }
  })

  it('flags the seeded config as unverified', () => {
    const r = computeNetPay(income({ grossAnnual: 3_000_000 }), restOfUk)
    // Flip this test when the gov.uk check is signed off in tax/2026-27.ts.
    expect(r.verified).toBe(false)
  })
})
