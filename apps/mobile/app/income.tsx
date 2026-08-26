import {
  formatPence,
  formatPenceForInput,
  parsePoundsToPence,
  type IncomeInput,
  type PensionScheme,
  type Region,
  type StudentLoanPlan,
} from '@on-track/core'
import { PixelButton, PixelInput, PixelPanel, PixelSelect, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useSaveIncome } from '@/features/plan/mutations'
import { usePlan } from '@/features/plan/usePlan'

const SCHEMES: { value: PensionScheme; label: string }[] = [
  { value: 'salary_sacrifice', label: 'Sacrifice' },
  { value: 'net_pay', label: 'Net pay' },
  { value: 'relief_at_source', label: 'At source' },
]

const PLANS: { value: StudentLoanPlan; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'plan_1', label: 'Plan 1' },
  { value: 'plan_2', label: 'Plan 2' },
  { value: 'plan_4', label: 'Plan 4' },
  { value: 'plan_5', label: 'Plan 5' },
]

const REGIONS: { value: Region; label: string }[] = [
  { value: 'rest_of_uk', label: 'ENGLAND / WALES / NI' },
  { value: 'scotland', label: 'Scotland' },
]

const YES_NO = [
  { value: 'no', label: 'NO' },
  { value: 'yes', label: 'Yes' },
] as const

export default function IncomeScreen() {
  const insets = useSafeAreaInsets()
  const { income, region: savedRegion, isDemo } = usePlan()
  const save = useSaveIncome()

  const [gross, setGross] = useState(() => (income ? formatPenceForInput(income.grossAnnual) : ''))
  const [pension, setPension] = useState(() =>
    income ? String(Math.round(income.pensionPct * 1000) / 10) : '0',
  )
  const [scheme, setScheme] = useState<PensionScheme>(income?.pensionScheme ?? 'salary_sacrifice')
  const [plan, setPlan] = useState<StudentLoanPlan>(income?.studentLoanPlan ?? 'none')
  const [postgrad, setPostgrad] = useState<'yes' | 'no'>(income?.hasPostgraduateLoan ? 'yes' : 'no')
  const [region, setRegion] = useState<Region>(savedRegion)

  const grossPence = useMemo(() => parsePoundsToPence(gross), [gross])
  const pensionPct = useMemo(() => {
    const value = Number(pension)
    return Number.isFinite(value) && value >= 0 && value <= 100 ? value / 100 : null
  }, [pension])

  const grossError = gross !== '' && grossPence === null ? 'Enter an amount like 52000' : undefined
  const pensionError = pensionPct === null ? 'Enter a percentage between 0 and 100' : undefined
  const canSave = grossPence !== null && pensionPct !== null && !isDemo && !save.isPending

  const onSave = () => {
    if (grossPence === null || pensionPct === null) return

    const next: IncomeInput = {
      grossAnnual: grossPence,
      pensionPct,
      pensionScheme: scheme,
      studentLoanPlan: plan,
      hasPostgraduateLoan: postgrad === 'yes',
    }

    save.mutate({ income: next, region }, { onSuccess: () => router.back() })
  }

  return (
    <ScrollView
      className="flex-1"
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
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-end justify-between">
        <PixelText variant="title">Income</PixelText>
        <PixelButton label="Back" tone="link" onPress={() => router.back()} />
      </View>

      {isDemo ? (
        <PixelText variant="body" tone="mist">
          Placeholder mode. Sign in with Supabase configured to save changes.
        </PixelText>
      ) : null}

      <PixelPanel>
        <PixelInput
          label="Gross annual salary"
          prefix="£"
          value={gross}
          onChangeText={setGross}
          keyboardType="decimal-pad"
          numeric
          placeholder="52000"
          {...(grossError ? { error: grossError } : {})}
        />

        <PixelInput
          label="Pension contribution"
          prefix="%"
          value={pension}
          onChangeText={setPension}
          keyboardType="decimal-pad"
          numeric
          placeholder="5"
          className="mt-4"
          {...(pensionError ? { error: pensionError } : {})}
        />

        <PixelSelect
          label="Pension scheme"
          value={scheme}
          options={SCHEMES}
          onChange={setScheme}
          className="mt-4"
        />
        <PixelText variant="body" tone="mist" className="mt-2">
          {scheme === 'salary_sacrifice'
            ? 'Given up before payment, so it reduces both income tax and National Insurance.'
            : scheme === 'net_pay'
              ? 'Deducted before income tax but after National Insurance.'
              : 'Taken from taxed pay; the provider reclaims basic rate relief.'}
        </PixelText>
      </PixelPanel>

      <PixelPanel>
        <PixelSelect label="Student loan" value={plan} options={PLANS} onChange={setPlan} scroll />
        <PixelSelect
          label="Postgraduate loan"
          value={postgrad}
          options={[...YES_NO]}
          onChange={setPostgrad}
          className="mt-4"
        />
      </PixelPanel>

      <PixelPanel>
        <PixelSelect
          label="Where you pay tax"
          value={region}
          options={REGIONS}
          onChange={setRegion}
        />
        <PixelText variant="body" tone="mist" className="mt-2">
          Scotland sets its own income tax bands. National Insurance and student loans are the same
          across the UK.
        </PixelText>
      </PixelPanel>

      {grossPence !== null ? (
        <PixelPanel tone="wash">
          <PixelText variant="meta">Salary entered</PixelText>
          <PixelText variant="title" className="mt-1">
            {formatPence(grossPence)}
          </PixelText>
        </PixelPanel>
      ) : null}

      {save.error ? (
        <PixelPanel tone="wash">
          <PixelText variant="body" tone="ember">
            {save.error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      <PixelButton
        label={save.isPending ? 'Saving…' : 'Save'}
        disabled={!canSave}
        onPress={onSave}
      />
    </ScrollView>
  )
}
