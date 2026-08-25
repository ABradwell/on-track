import {
  compareRoutes,
  computeNetPay,
  formatMonthKey,
  formatPence,
  monthKeyFromDate,
  monthlySurplus,
  restOfUk,
  ROUTE_LABELS,
} from '@on-track/core'
import { PixelButton, PixelPanel, PixelProgressBar, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { useMemo } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { DEMO_EXPENSES, DEMO_GOALS, DEMO_INCOME } from '@/features/plan/demoState'

/**
 * Tailwind scans source for complete class strings, so a colour class has to
 * be written out in full. Building one with `text-${tone}` produces a class
 * that is never generated and a value that silently renders unstyled.
 */
const ROW_TONES = {
  mist: 'text-mist',
  bone: 'text-bone',
  gold: 'text-gold',
  sky: 'text-sky',
  amber: 'text-amber',
  ember: 'text-ember',
  steel: 'text-steel',
} as const

type RowTone = keyof typeof ROW_TONES

function Row({ label, value, tone = 'mist' }: { label: string; value: string; tone?: RowTone }) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <PixelText variant="body">{label}</PixelText>
      <PixelText variant="body" className={ROW_TONES[tone]}>
        {value}
      </PixelText>
    </View>
  )
}

export default function PlanScreen() {
  const insets = useSafeAreaInsets()

  const plan = useMemo(() => {
    const netPay = computeNetPay(DEMO_INCOME, restOfUk)
    const surplus = monthlySurplus(netPay.netMonthly, DEMO_EXPENSES)

    // The clock is read here, at the edge, and passed in. Nothing inside the
    // engine reads it, which is what keeps projections reproducible.
    const startMonth = monthKeyFromDate(new Date())
    const comparison = compareRoutes(DEMO_GOALS, surplus, { startMonth })

    const recommended = comparison.routes.find((r) => r.routeId === comparison.recommended)

    return { netPay, surplus, comparison, recommended }
  }, [])

  const { netPay, surplus, comparison, recommended } = plan

  return (
    <ScrollView
      className="flex-1 bg-void"
      contentContainerStyle={{
        padding: 16,
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
        gap: 16,
      }}
    >
      <View className="flex-row items-end justify-between">
        <View>
          <PixelText variant="display">ON-TRACK</PixelText>
          <PixelText variant="label" className="mt-1">
            Your route forward
          </PixelText>
        </View>
        <PixelButton label="TREES" tone="ghost" onPress={() => router.push('/tree')} />
      </View>

      {!netPay.verified ? (
        <PixelPanel tone="slate" className="border-ember">
          <PixelText variant="title" className="text-ember">
            UNVERIFIED TAX YEAR
          </PixelText>
          <PixelText variant="body" className="mt-2">
            {netPay.taxYear} figures are seeded from the previous year and have not been checked
            against gov.uk. Treat these numbers as indicative until they are.
          </PixelText>
        </PixelPanel>
      ) : null}

      <PixelPanel>
        <PixelText variant="title">TAKE-HOME</PixelText>

        <View className="mt-3">
          <Row label="Gross" value={formatPence(netPay.grossAnnual)} tone="bone" />
          <Row label="Pension" value={`-${formatPence(netPay.pensionContribution)}`} />
          <Row label="Income tax" value={`-${formatPence(netPay.incomeTax)}`} />
          <Row label="National Insurance" value={`-${formatPence(netPay.nationalInsurance)}`} />
          {netPay.studentLoan > 0 ? (
            <Row label="Student loan" value={`-${formatPence(netPay.studentLoan)}`} />
          ) : null}
        </View>

        <View className="mt-3 border-t-2 border-steel pt-3">
          <Row label="Net monthly" value={formatPence(netPay.netMonthly)} tone="gold" />
        </View>
      </PixelPanel>

      <PixelPanel>
        <PixelText variant="title">MONTHLY SURPLUS</PixelText>
        <PixelText variant="stat" className="mt-2 text-2xl">
          {formatPence(surplus)}
        </PixelText>
        <PixelText variant="body" className="mt-1">
          after {formatPence(netPay.netMonthly - surplus)} of outgoings
        </PixelText>
      </PixelPanel>

      <PixelPanel tone="slate">
        <PixelText variant="title" className="text-gold">
          RECOMMENDED ROUTE
        </PixelText>
        <PixelText variant="stat" className="mt-2">
          {ROUTE_LABELS[comparison.recommended]}
        </PixelText>
        <PixelText variant="body" className="mt-2 text-bone">
          {comparison.rationale}
        </PixelText>
      </PixelPanel>

      <View className="gap-3">
        <PixelText variant="title">GOALS</PixelText>

        {DEMO_GOALS.map((goal) => {
          const completion = recommended?.completions.find((c) => c.goalId === goal.id)
          const allocation = recommended?.firstMonthAllocations.find((a) => a.goalId === goal.id)
          const progress = goal.saved / goal.targetCost

          return (
            <PixelPanel key={goal.id}>
              <View className="flex-row items-start justify-between">
                <PixelText variant="title" className="flex-1 pr-2">
                  {goal.name}
                </PixelText>
                <PixelText variant="body" className="text-gold">
                  {formatPence(goal.saved)} / {formatPence(goal.targetCost)}
                </PixelText>
              </View>

              <PixelProgressBar
                value={progress}
                tone={progress >= 1 ? 'jade' : 'gold'}
                className="mt-3"
              />

              <View className="mt-3">
                <Row
                  label="This month"
                  value={allocation ? formatPence(allocation.amount) : 'Nothing yet'}
                  tone={allocation ? 'sky' : 'steel'}
                />
                <Row
                  label="Lands"
                  value={completion ? formatMonthKey(completion.completesOn) : 'Out of reach'}
                  tone={completion ? 'bone' : 'ember'}
                />
                {goal.targetDate ? (
                  <Row label="Deadline" value={formatMonthKey(goal.targetDate)} tone="amber" />
                ) : null}
                {goal.prerequisiteGoalIds?.length ? (
                  <Row label="Needs first" value={goal.prerequisiteGoalIds.join(', ')} />
                ) : null}
              </View>
            </PixelPanel>
          )
        })}
      </View>
    </ScrollView>
  )
}
