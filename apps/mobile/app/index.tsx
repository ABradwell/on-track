import { formatMonthKey, formatPence, ROUTE_LABELS, type Goal } from '@on-track/core'
import { PixelButton, PixelPanel, PixelProgressBar, PixelText, type Tone } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { usePlan } from '@/features/plan/usePlan'

/**
 * A label and its value. The value renders in the display face because
 * Pixelify Sans draws `5` almost identically to `S` at body size, which turns
 * "£350" into "£3S0" on a figure someone is deciding against.
 */
function Row({
  label,
  value,
  tone = 'mist',
  strong = false,
}: {
  label: string
  value: string
  tone?: Tone
  /** The one value in the group that the rest add up to. */
  strong?: boolean
}) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <PixelText variant="body">{label}</PixelText>
      {/*
        Deductions sit at the inline size. At the full money size they became
        the loudest thing in the panel, out-weighing both their own labels and
        the net figure they sum to. Still Press Start 2P, so still unambiguous.
      */}
      <PixelText variant={strong ? 'money' : 'moneyInline'} tone={tone}>
        {value}
      </PixelText>
    </View>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets()

  return (
    <ScrollView
      className="flex-1 bg-void"
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: insets.top + 48,
        // 96px of empty ground below the last element. The page margin is the
        // cheapest way to stop a screen feeling crowded at the bottom.
        paddingBottom: insets.bottom + 96,
        // 24px binds a group. Section roots add mt-12 on top for the wider
        // break, so there are two intervals rather than one uniform gap — which
        // is what let a border become the only available separator before.
        gap: 24,
      }}
    >
      <View className="flex-row items-end justify-between">
        <View>
          <PixelText variant="display">ON-TRACK</PixelText>
          <PixelText variant="meta" className="mt-1">
            Your route forward
          </PixelText>
        </View>
        <View className="flex-row gap-2">
          <PixelButton label="ME" tone="link" onPress={() => router.push('/player')} />
          <PixelButton label="TREES" tone="link" onPress={() => router.push('/trees')} />
        </View>
      </View>

      {children}
    </ScrollView>
  )
}

function GoalCard({
  goal,
  allocation,
  landsOn,
}: {
  goal: Goal
  allocation: number | undefined
  landsOn: string | undefined
}) {
  const progress = goal.saved / goal.targetCost

  return (
    <PixelPanel>
      <View className="flex-row items-start justify-between">
        <PixelText variant="heading" className="flex-1 pr-2">
          {goal.name}
        </PixelText>
        <PixelText variant="money" tone="gold">
          {formatPence(goal.saved)} / {formatPence(goal.targetCost)}
        </PixelText>
      </View>

      <PixelProgressBar value={progress} tone={progress >= 1 ? 'jade' : 'gold'} className="mt-3" />

      <View className="mt-3">
        <Row
          label="This month"
          value={allocation !== undefined ? formatPence(allocation) : 'Nothing yet'}
          tone={allocation !== undefined ? 'sky' : 'mist'}
        />
        <Row
          label="Lands"
          value={landsOn ? formatMonthKey(landsOn) : 'Out of reach'}
          tone={landsOn ? 'bone' : 'ember'}
        />
        {goal.targetDate ? (
          <Row label="Deadline" value={formatMonthKey(goal.targetDate)} tone="amber" />
        ) : null}
      </View>
    </PixelPanel>
  )
}

export default function PlanScreen() {
  const { plan, goals, isDemo, isLoading, error, needsIncome } = usePlan()

  if (isLoading) {
    return (
      <Screen>
        <PixelPanel tone="wash">
          <PixelText variant="heading">LOADING…</PixelText>
        </PixelPanel>
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen>
        <PixelPanel tone="wash">
          <PixelText variant="heading" tone="ember">
            Could not load
          </PixelText>
          <PixelText variant="body" className="mt-2">
            {error.message}
          </PixelText>
        </PixelPanel>
      </Screen>
    )
  }

  if (needsIncome || !plan) {
    return (
      <Screen>
        <PixelPanel>
          <PixelText variant="heading">No income yet</PixelText>
          <PixelText variant="body" className="mt-2">
            Add your salary and outgoings and this screen will work out which goal to fund first,
            and when each one lands.
          </PixelText>
          <PixelButton label="ADD INCOME" className="mt-4" onPress={() => router.push('/income')} />
        </PixelPanel>
      </Screen>
    )
  }

  const { netPay, monthlySurplus, monthlyOutgoings, comparison, recommended } = plan

  return (
    <Screen>
      {/* Both of these were full bordered panels permanently occupying the top
          of the screen, competing with the content they were annotating. They
          keep their meaning as single lines at the point where each one
          actually applies. */}
      {isDemo ? (
        <PixelText variant="body" tone="mist" className="mt-2">
          Placeholder data — Supabase is not configured, so none of this is yours.
        </PixelText>
      ) : null}

      <PixelPanel className="mt-12">
        <View className="flex-row items-center justify-between">
          <PixelText variant="heading">Take-home</PixelText>
          <PixelButton label="EDIT" tone="link" onPress={() => router.push('/income')} />
        </View>

        <View className="mt-3">
          <Row label="Gross" value={formatPence(netPay.grossAnnual)} tone="bone" />
          {netPay.pensionContribution > 0 ? (
            <Row label="Pension" value={`-${formatPence(netPay.pensionContribution)}`} />
          ) : null}
          <Row label="Income tax" value={`-${formatPence(netPay.incomeTax)}`} />
          <Row label="National Insurance" value={`-${formatPence(netPay.nationalInsurance)}`} />
          {netPay.studentLoan > 0 ? (
            <Row label="Student loan" value={`-${formatPence(netPay.studentLoan)}`} />
          ) : null}
          {netPay.postgraduateLoan > 0 ? (
            <Row label="Postgraduate loan" value={`-${formatPence(netPay.postgraduateLoan)}`} />
          ) : null}
        </View>

        <View className="mt-3 border-t-2 border-steel pt-3">
          <Row label="Net monthly" value={formatPence(netPay.netMonthly)} tone="gold" strong />
        </View>

        {/* The caveat sits under the figure it qualifies, where it is read,
            rather than in a red slab at the top that gets learned and skipped. */}
        {!netPay.verified ? (
          <PixelText variant="body" tone="amber" className="mt-3">
            {netPay.taxYear} tables are seeded from the previous year and unchecked against gov.uk.
            Treat these as indicative.
          </PixelText>
        ) : null}
      </PixelPanel>

      <PixelPanel>
        <PixelText variant="heading">Monthly surplus</PixelText>
        <PixelText
          variant="figure"
          tone={monthlySurplus < 0 ? 'ember' : 'gold'}
          className="mt-2 text-2xl"
        >
          {formatPence(monthlySurplus)}
        </PixelText>
        {/* Nested so the figure gets the legible face while the sentence
            around it stays in body copy. */}
        <PixelText variant="body" className="mt-1">
          after <PixelText variant="moneyInline">{formatPence(monthlyOutgoings)}</PixelText> of
          outgoings
        </PixelText>
        <PixelButton
          label="EDIT OUTGOINGS"
          tone="link"
          className="mt-4"
          onPress={() => router.push('/expenses')}
        />
      </PixelPanel>

      {goals.length > 0 ? (
        <PixelPanel tone="wash">
          <PixelText variant="heading" tone="gold">
            Recommended route
          </PixelText>
          <PixelText variant="figure" className="mt-2">
            {ROUTE_LABELS[comparison.recommended]}
          </PixelText>
          <PixelText variant="body" tone="bone" className="mt-2">
            {comparison.rationale}
          </PixelText>
        </PixelPanel>
      ) : null}

      <View className="mt-12 gap-3">
        <View className="flex-row items-center justify-between">
          <PixelText variant="heading">Goals</PixelText>
          <PixelButton label="MANAGE" tone="link" onPress={() => router.push('/goals')} />
        </View>

        {goals.length === 0 ? (
          <PixelPanel tone="wash">
            <PixelText variant="body">
              Nothing to save for yet. Add a goal and it will appear here with a date.
            </PixelText>
          </PixelPanel>
        ) : (
          goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              allocation={
                recommended?.firstMonthAllocations.find((a) => a.goalId === goal.id)?.amount
              }
              landsOn={recommended?.completions.find((c) => c.goalId === goal.id)?.completesOn}
            />
          ))
        )}
      </View>
    </Screen>
  )
}
