import { addMonths, compareMonths, monthsBetween } from '../money/month'
import type { MonthKey } from '../money/types'

export interface StreakState {
  current: number
  longest: number
  /** True when this month has no contribution yet but the streak is alive. */
  atRisk: boolean
}

/**
 * Streaks over months with at least one contribution.
 *
 * The current streak survives a month that has not finished yet. Someone who
 * contributed in June and July should not see their streak reported as broken
 * on the 3rd of August, so a run ending last month still counts — flagged as at
 * risk rather than lost. Breaking a streak for a month someone is still in
 * would punish them for the calendar.
 */
export function computeStreaks(
  contributionMonths: MonthKey[],
  currentMonth: MonthKey,
): StreakState {
  if (contributionMonths.length === 0) {
    return { current: 0, longest: 0, atRisk: false }
  }

  const months = [...new Set(contributionMonths)].sort(compareMonths)

  let longest = 1
  let run = 1
  for (let i = 1; i < months.length; i++) {
    run = monthsBetween(months[i - 1]!, months[i]!) === 1 ? run + 1 : 1
    if (run > longest) longest = run
  }

  const seen = new Set(months)
  const contributedThisMonth = seen.has(currentMonth)
  const previousMonth = addMonths(currentMonth, -1)

  // Count back from this month if it has a contribution, otherwise from last
  // month; a run ending any earlier than that is genuinely over.
  const anchor = contributedThisMonth
    ? currentMonth
    : seen.has(previousMonth)
      ? previousMonth
      : null

  if (anchor === null) {
    return { current: 0, longest, atRisk: false }
  }

  let current = 0
  let cursor = anchor
  while (seen.has(cursor)) {
    current += 1
    cursor = addMonths(cursor, -1)
  }

  return { current, longest, atRisk: !contributedThisMonth }
}

/** Months, deduplicated, from contribution dates. */
export function monthsFromDates(dates: string[]): MonthKey[] {
  return [...new Set(dates.map((date) => date.slice(0, 7)))]
}
