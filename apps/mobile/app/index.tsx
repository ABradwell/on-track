import { formatMonthKey, formatPence, ROUTE_LABELS, type Goal } from '@on-track/core'
import { PixelButton, PixelPanel, PixelProgressBar, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { usePlan } from '@/features/plan/usePlan'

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

function Screen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets()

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
        <View className="flex-row gap-2">
          <PixelButton label="ME" tone="ghost" onPress={() => router.push('/player')} />
          <PixelButton label="TREES" tone="ghost" onPress={() => router.push('/trees')} />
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
        <PixelText variant="title" className="flex-1 pr-2">
          {goal.name}
        </PixelText>
        <PixelText variant="body" className="text-gold">
          {formatPence(goal.saved)} / {formatPence(goal.targetCost)}
        </PixelText>
      </View>

      <PixelProgressBar value={progress} tone={progress >= 1 ? 'jade' : 'gold'} className="mt-3" />

      <View className="mt-3">
        <Row
          label="This month"
          value={allocation !== undefined ? formatPence(allocation) : 'Nothing yet'}
          tone={allocation !== undefined ? 'sky' : 'steel'}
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
        <PixelPanel tone="ink" raised={false}>
          <PixelText variant="title">LOADING…</PixelText>
        </PixelPanel>
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen>
        <PixelPanel tone="slate" className="border-ember">
          <PixelText variant="title" className="text-ember">
            COULD NOT LOAD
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
          <PixelText variant="title">NO INCOME YET</PixelText>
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
      {isDemo ? (
        <PixelPanel tone="slate" className="border-arcane">
          <PixelText variant="title" className="text-arcane">
            PLACEHOLDER DATA
          </PixelText>
          <PixelText variant="body" className="mt-2">
            Supabase is not configured, so none of this is yours. See docs/setup.md.
          </PixelText>
        </PixelPanel>
      ) : null}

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
        <View className="flex-row items-center justify-between">
          <PixelText variant="title">TAKE-HOME</PixelText>
          <PixelButton label="EDIT" tone="ghost" onPress={() => router.push('/income')} />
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
          <Row label="Net monthly" value={formatPence(netPay.netMonthly)} tone="gold" />
        </View>
      </PixelPanel>

      <PixelPanel>
        <PixelText variant="title">MONTHLY SURPLUS</PixelText>
        <PixelText
          variant="stat"
          className={monthlySurplus < 0 ? 'mt-2 text-2xl text-ember' : 'mt-2 text-2xl'}
        >
          {formatPence(monthlySurplus)}
        </PixelText>
        <PixelText variant="body" className="mt-1">
          after {formatPence(monthlyOutgoings)} of outgoings
        </PixelText>
        <PixelButton
          label="EDIT OUTGOINGS"
          tone="ghost"
          className="mt-4"
          onPress={() => router.push('/expenses')}
        />
      </PixelPanel>

      {goals.length > 0 ? (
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
      ) : null}

      <View className="gap-3">
        <View className="flex-row items-center justify-between">
          <PixelText variant="title">GOALS</PixelText>
          <PixelButton label="MANAGE" tone="ghost" onPress={() => router.push('/goals')} />
        </View>

        {goals.length === 0 ? (
          <PixelPanel tone="ink" raised={false}>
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
