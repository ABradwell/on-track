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
  { value: 'salary_sacrifice', label: 'SACRIFICE' },
  { value: 'net_pay', label: 'NET PAY' },
  { value: 'relief_at_source', label: 'AT SOURCE' },
]

const PLANS: { value: StudentLoanPlan; label: string }[] = [
  { value: 'none', label: 'NONE' },
  { value: 'plan_1', label: 'PLAN 1' },
  { value: 'plan_2', label: 'PLAN 2' },
  { value: 'plan_4', label: 'PLAN 4' },
  { value: 'plan_5', label: 'PLAN 5' },
]

const REGIONS: { value: Region; label: string }[] = [
  { value: 'rest_of_uk', label: 'ENGLAND / WALES / NI' },
  { value: 'scotland', label: 'SCOTLAND' },
]

const YES_NO = [
  { value: 'no', label: 'NO' },
  { value: 'yes', label: 'YES' },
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
      keyboardShouldPersistTaps="handled"
    >
      <View className="flex-row items-end justify-between">
        <PixelText variant="display">INCOME</PixelText>
        <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
      </View>

      {isDemo ? (
        <PixelText variant="body" tone="arcane">
          Placeholder mode. Sign in with Supabase configured to save changes.
        </PixelText>
      ) : null}

      <PixelPanel>
        <PixelInput
          label="GROSS ANNUAL SALARY"
          prefix="£"
          value={gross}
          onChangeText={setGross}
          keyboardType="decimal-pad"
          numeric
          placeholder="52000"
          {...(grossError ? { error: grossError } : {})}
        />

        <PixelInput
          label="PENSION CONTRIBUTION"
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
          label="PENSION SCHEME"
          value={scheme}
          options={SCHEMES}
          onChange={setScheme}
          className="mt-4"
        />
        <PixelText variant="body" tone="steel" className="mt-2">
          {scheme === 'salary_sacrifice'
            ? 'Given up before payment, so it reduces both income tax and National Insurance.'
            : scheme === 'net_pay'
              ? 'Deducted before income tax but after National Insurance.'
              : 'Taken from taxed pay; the provider reclaims basic rate relief.'}
        </PixelText>
      </PixelPanel>

      <PixelPanel>
        <PixelSelect label="STUDENT LOAN" value={plan} options={PLANS} onChange={setPlan} scroll />
        <PixelSelect
          label="POSTGRADUATE LOAN"
          value={postgrad}
          options={[...YES_NO]}
          onChange={setPostgrad}
          className="mt-4"
        />
      </PixelPanel>

      <PixelPanel>
        <PixelSelect
          label="WHERE YOU PAY TAX"
          value={region}
          options={REGIONS}
          onChange={setRegion}
        />
        <PixelText variant="body" tone="steel" className="mt-2">
          Scotland sets its own income tax bands. National Insurance and student loans are the same
          across the UK.
        </PixelText>
      </PixelPanel>

      {grossPence !== null ? (
        <PixelPanel tone="slate">
          <PixelText variant="label">SALARY ENTERED</PixelText>
          <PixelText variant="stat" className="mt-1">
            {formatPence(grossPence)}
          </PixelText>
        </PixelPanel>
      ) : null}

      {save.error ? (
        <PixelPanel tone="slate" borderTone="ember">
          <PixelText variant="body" tone="ember">
            {save.error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      <PixelButton
        label={save.isPending ? 'SAVING…' : 'SAVE'}
        disabled={!canSave}
        onPress={onSave}
      />
    </ScrollView>
  )
}
