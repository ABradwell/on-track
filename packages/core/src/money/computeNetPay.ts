import type {
  BandCharge,
  IncomeInput,
  NetPayBreakdown,
  Pence,
  TaxBand,
  TaxYearConfig,
} from './types.js'

interface BandResult {
  total: Pence
  charges: BandCharge[]
}

/**
 * Walk the income tax bands.
 *
 * `extension` widens every finite band bound. This is the real mechanism by
 * which relief-at-source pension contributions give tax relief: HMRC extends
 * the basic rate limit (and the thresholds above it) by the gross contribution
 * rather than reducing taxable income.
 */
function chargeBands(taxable: Pence, bands: TaxBand[], extension: Pence): BandResult {
  const charges: BandCharge[] = []
  let lower = 0
  let total = 0

  for (const band of bands) {
    if (taxable <= lower) break

    const upper = band.upTo === null ? Number.POSITIVE_INFINITY : band.upTo + extension
    const amount = Math.min(taxable, upper) - lower

    if (amount > 0) {
      const tax = Math.round(amount * band.rate)
      charges.push({ label: band.label, rate: band.rate, amount, tax })
      total += tax
    }

    if (!Number.isFinite(upper)) break
    lower = upper
  }

  return { total, charges }
}

/** A simple threshold charge: rate applied to everything above the threshold. */
function chargeAboveThreshold(base: Pence, threshold: Pence, rate: number): Pence {
  return base <= threshold ? 0 : Math.round((base - threshold) * rate)
}

function computeNationalInsurance(base: Pence, ni: TaxYearConfig['nationalInsurance']): Pence {
  if (base <= ni.primaryThreshold) return 0

  const main = Math.min(base, ni.upperEarningsLimit) - ni.primaryThreshold
  const upper = Math.max(0, base - ni.upperEarningsLimit)

  return Math.round(main * ni.mainRate) + Math.round(upper * ni.upperRate)
}

/**
 * Turn a UK gross annual salary into take-home pay.
 *
 * Order of operations matters and is the part that is easy to get wrong:
 *  1. Salary sacrifice reduces pay before BOTH income tax and National Insurance.
 *  2. The personal allowance tapers by £1 for every £2 of adjusted net income
 *     over the taper threshold, and adjusted net income is net of the gross
 *     pension contribution under all three relief methods.
 *  3. Student loan repayment is charged on gross pay above the plan threshold,
 *     not on taxable pay, and so is unaffected by the personal allowance.
 *  4. A plan loan and a postgraduate loan stack: someone can repay both.
 */
export function computeNetPay(input: IncomeInput, config: TaxYearConfig): NetPayBreakdown {
  const gross = Math.max(0, Math.round(input.grossAnnual))
  const pct = Math.min(1, Math.max(0, input.pensionPct))
  const pensionContribution = Math.round(gross * pct)

  // What the payslip actually pays out, and what the pension costs take-home.
  let payReceived: Pence
  let pensionCostToTakeHome: Pence
  let deductPensionFromNet: boolean
  let bandExtension: Pence

  switch (input.pensionScheme) {
    case 'salary_sacrifice':
      // Given up before payment: never appears in pay, so never taxed or NI'd.
      payReceived = gross - pensionContribution
      pensionCostToTakeHome = pensionContribution
      deductPensionFromNet = false
      bandExtension = 0
      break

    case 'net_pay':
      // Occupational scheme: deducted before income tax but after NI.
      payReceived = gross
      pensionCostToTakeHome = pensionContribution
      deductPensionFromNet = true
      bandExtension = 0
      break

    case 'relief_at_source':
      // Paid from taxed income; the provider reclaims basic rate relief, and
      // any higher-rate relief comes via the extended band below.
      payReceived = gross
      pensionCostToTakeHome = Math.round(pensionContribution * 0.8)
      deductPensionFromNet = true
      bandExtension = pensionContribution
      break
  }

  // Income tax is charged on pay after a net-pay/sacrifice pension deduction.
  const taxBase = input.pensionScheme === 'net_pay' ? gross - pensionContribution : payReceived

  // NI ignores net-pay and relief-at-source contributions entirely.
  const niBase = payReceived

  // Adjusted net income for the allowance taper is net of the gross
  // contribution under every relief method.
  const adjustedIncome = gross - pensionContribution
  const taper = Math.max(0, adjustedIncome - config.personalAllowanceTaperThreshold)
  const personalAllowance = Math.max(0, config.personalAllowance - Math.floor(taper / 2))

  const taxableIncome = Math.max(0, taxBase - personalAllowance)
  const { total: incomeTax, charges: incomeTaxByBand } = chargeBands(
    taxableIncome,
    config.incomeTaxBands,
    bandExtension,
  )

  const nationalInsurance = computeNationalInsurance(niBase, config.nationalInsurance)

  const studentLoan =
    input.studentLoanPlan === 'none'
      ? 0
      : chargeAboveThreshold(
          payReceived,
          config.studentLoans[input.studentLoanPlan].threshold,
          config.studentLoans[input.studentLoanPlan].rate,
        )

  const postgraduateLoan = input.hasPostgraduateLoan
    ? chargeAboveThreshold(
        payReceived,
        config.postgraduateLoan.threshold,
        config.postgraduateLoan.rate,
      )
    : 0

  const netAnnual =
    payReceived -
    incomeTax -
    nationalInsurance -
    studentLoan -
    postgraduateLoan -
    (deductPensionFromNet ? pensionCostToTakeHome : 0)

  return {
    taxYear: config.taxYear,
    region: config.region,
    verified: config.verified,

    grossAnnual: gross,
    pensionContribution,
    pensionCostToTakeHome,

    personalAllowance,
    taxableIncome,
    incomeTax,
    incomeTaxByBand,

    nationalInsurance,
    studentLoan,
    postgraduateLoan,

    // Everything standing between gross and net, by definition.
    totalDeductions: gross - netAnnual,
    netAnnual,
    netMonthly: Math.round(netAnnual / 12),
  }
}
