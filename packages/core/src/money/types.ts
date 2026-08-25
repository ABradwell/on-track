/**
 * All money in this package is an integer number of pence.
 *
 * Never use a float. A savings projection compounds over a 40+ month horizon and
 * fractional-penny drift becomes visible to the user as an off-by-a-few-pounds
 * total. Every function here rounds to whole pence at its own boundary.
 */
export type Pence = number

/** ISO calendar month, 'YYYY-MM'. Day precision is noise for monthly budgeting. */
export type MonthKey = string

export type Region = 'rest_of_uk' | 'scotland'

/**
 * How a pension contribution interacts with tax and National Insurance.
 * The three schemes produce materially different take-home pay for the same
 * headline percentage, which is the whole reason this is modelled.
 */
export type PensionScheme =
  /** Given up before the money is ever paid: reduces income tax AND NI. */
  | 'salary_sacrifice'
  /** Occupational scheme deducted before tax but after NI: reduces tax only. */
  | 'net_pay'
  /** Taken from pay already taxed; provider reclaims basic rate relief. */
  | 'relief_at_source'

export type StudentLoanPlan = 'none' | 'plan_1' | 'plan_2' | 'plan_4' | 'plan_5'

export interface TaxBand {
  /**
   * Cumulative upper bound of this band, measured in *taxable* income
   * (income remaining after the personal allowance). `null` means unbounded.
   */
  upTo: Pence | null
  /** Marginal rate as a fraction, e.g. 0.2 for 20%. */
  rate: number
  label: string
}

export interface LoanThreshold {
  threshold: Pence
  rate: number
}

export interface TaxYearConfig {
  /** e.g. '2026-27' */
  taxYear: string
  region: Region
  /**
   * False until every figure has been checked against gov.uk by a human.
   * The app shows an "unverified tax year" banner while this is false.
   */
  verified: boolean
  personalAllowance: Pence
  /** Allowance tapers by £1 for every £2 of income above this. */
  personalAllowanceTaperThreshold: Pence
  incomeTaxBands: TaxBand[]
  nationalInsurance: {
    primaryThreshold: Pence
    upperEarningsLimit: Pence
    mainRate: number
    upperRate: number
  }
  /** Plan 1/2/4/5 thresholds. Reserved (UK-wide), not devolved. */
  studentLoans: Record<Exclude<StudentLoanPlan, 'none'>, LoanThreshold>
  postgraduateLoan: LoanThreshold
}

export interface IncomeInput {
  grossAnnual: Pence
  /** Fraction of gross, e.g. 0.05 for 5%. */
  pensionPct: number
  pensionScheme: PensionScheme
  studentLoanPlan: StudentLoanPlan
  hasPostgraduateLoan: boolean
}

export interface BandCharge {
  label: string
  rate: number
  /** Income falling in this band. */
  amount: Pence
  /** Tax charged on that income. */
  tax: Pence
}

export interface NetPayBreakdown {
  taxYear: string
  region: Region
  /** False if the underlying config has not been verified against gov.uk. */
  verified: boolean

  grossAnnual: Pence
  /** Gross contribution into the pension, however it is collected. */
  pensionContribution: Pence
  /** What the contribution actually costs take-home pay. */
  pensionCostToTakeHome: Pence

  personalAllowance: Pence
  taxableIncome: Pence
  incomeTax: Pence
  incomeTaxByBand: BandCharge[]

  nationalInsurance: Pence
  studentLoan: Pence
  postgraduateLoan: Pence

  totalDeductions: Pence
  netAnnual: Pence
  netMonthly: Pence
}
