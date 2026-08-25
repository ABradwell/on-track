import type { LoanThreshold, Pence, StudentLoanPlan, TaxYearConfig } from '../types.js'

/**
 * ============================ UNVERIFIED ============================
 *
 * Every figure below is SEEDED FROM PUBLISHED 2025/26 VALUES as a
 * starting shape. They have NOT been checked against the 2026/27 tables.
 *
 * Before `verified` is flipped to true, a human must check each number
 * against gov.uk:
 *   - Income tax rates and allowances:  gov.uk/income-tax-rates
 *   - Scottish rates:                   gov.scot/income-tax
 *   - National Insurance:               gov.uk/national-insurance-rates-letters
 *   - Student loan repayment:           gov.uk/repaying-your-student-loan
 *
 * Do not take these numbers from memory, from a blog, or from an LLM.
 * While `verified` is false the app shows an "unverified tax year" banner
 * and the golden tests in computeNetPay.test.ts are expected to be the
 * place where corrections get locked in.
 *
 * ===================================================================
 */

/** Pounds to pence. Keeps the tables readable and the storage integral. */
const p = (pounds: number): Pence => Math.round(pounds * 100)

/**
 * National Insurance is reserved, not devolved: the same figures apply in
 * Scotland as in the rest of the UK.
 */
const nationalInsurance = {
  primaryThreshold: p(12_570),
  upperEarningsLimit: p(50_270),
  mainRate: 0.08,
  upperRate: 0.02,
}

/** Student loan repayment is also UK-wide. Plan 4 is the Scottish plan. */
const studentLoans: Record<Exclude<StudentLoanPlan, 'none'>, LoanThreshold> = {
  plan_1: { threshold: p(26_065), rate: 0.09 },
  plan_2: { threshold: p(28_470), rate: 0.09 },
  plan_4: { threshold: p(32_745), rate: 0.09 },
  plan_5: { threshold: p(25_000), rate: 0.09 },
}

const postgraduateLoan: LoanThreshold = { threshold: p(21_000), rate: 0.06 }

const shared = {
  taxYear: '2026-27',
  verified: false,
  personalAllowance: p(12_570),
  personalAllowanceTaperThreshold: p(100_000),
  nationalInsurance,
  studentLoans,
  postgraduateLoan,
} as const

/**
 * Band bounds are cumulative and measured in TAXABLE income, i.e. income
 * remaining after the personal allowance has been subtracted.
 */
export const restOfUk: TaxYearConfig = {
  ...shared,
  region: 'rest_of_uk',
  incomeTaxBands: [
    { label: 'Basic rate', upTo: p(37_700), rate: 0.2 },
    { label: 'Higher rate', upTo: p(125_140), rate: 0.4 },
    { label: 'Additional rate', upTo: null, rate: 0.45 },
  ],
}

export const scotland: TaxYearConfig = {
  ...shared,
  region: 'scotland',
  incomeTaxBands: [
    { label: 'Starter rate', upTo: p(2_827), rate: 0.19 },
    { label: 'Basic rate', upTo: p(14_921), rate: 0.2 },
    { label: 'Intermediate rate', upTo: p(31_092), rate: 0.21 },
    { label: 'Higher rate', upTo: p(62_430), rate: 0.42 },
    { label: 'Advanced rate', upTo: p(112_570), rate: 0.45 },
    { label: 'Top rate', upTo: null, rate: 0.48 },
  ],
}

export const taxYear2026_27 = { rest_of_uk: restOfUk, scotland } as const
