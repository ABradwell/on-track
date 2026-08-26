import {
  formatPence,
  monthlyExpenseTotal,
  parsePoundsToPence,
  toMonthly,
  type ExpenseFrequency,
} from '@on-track/core'
import { PixelButton, PixelInput, PixelPanel, PixelSelect, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useCreateExpense, useRemoveExpense } from '@/features/plan/mutations'
import { usePlan } from '@/features/plan/usePlan'

const FREQUENCIES: { value: ExpenseFrequency; label: string }[] = [
  { value: 'monthly', label: 'MONTHLY' },
  { value: 'weekly', label: 'WEEKLY' },
  { value: 'annual', label: 'ANNUAL' },
]

export default function ExpensesScreen() {
  const insets = useSafeAreaInsets()
  const { expenses, isDemo } = usePlan()
  const create = useCreateExpense()
  const remove = useRemoveExpense()

  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [frequency, setFrequency] = useState<ExpenseFrequency>('monthly')

  const amountPence = useMemo(() => parsePoundsToPence(amount), [amount])
  const monthlyTotal = useMemo(() => monthlyExpenseTotal(expenses), [expenses])

  const amountError = amount !== '' && amountPence === null ? 'Enter an amount like 950' : undefined
  const canAdd = label.trim() !== '' && amountPence !== null && !isDemo && !create.isPending

  const onAdd = () => {
    if (amountPence === null) return

    create.mutate(
      { label: label.trim(), amount: amountPence, frequency },
      {
        onSuccess: () => {
          setLabel('')
          setAmount('')
        },
      },
    )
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
        <PixelText variant="display">OUTGOINGS</PixelText>
        <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
      </View>

      <PixelPanel tone="slate">
        <PixelText variant="label">TOTAL PER MONTH</PixelText>
        <PixelText variant="stat" className="mt-1 text-xl">
          {formatPence(monthlyTotal)}
        </PixelText>
        <PixelText variant="body" tone="steel" className="mt-1">
          Weekly costs are spread across the full year, not counted as four weeks a month.
        </PixelText>
      </PixelPanel>

      <PixelPanel>
        <PixelText variant="title">ADD AN OUTGOING</PixelText>

        <PixelInput
          label="WHAT IS IT"
          value={label}
          onChangeText={setLabel}
          placeholder="Rent"
          className="mt-3"
        />
        <PixelInput
          label="AMOUNT"
          prefix="£"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          numeric
          placeholder="950"
          className="mt-4"
          {...(amountError ? { error: amountError } : {})}
        />
        <PixelSelect
          label="HOW OFTEN"
          value={frequency}
          options={FREQUENCIES}
          onChange={setFrequency}
          className="mt-4"
        />

        {amountPence !== null && frequency !== 'monthly' ? (
          <PixelText variant="body" tone="steel" className="mt-3">
            That is {formatPence(toMonthly(amountPence, frequency))} a month.
          </PixelText>
        ) : null}

        <PixelButton
          label={create.isPending ? 'ADDING…' : 'ADD'}
          disabled={!canAdd}
          onPress={onAdd}
          className="mt-4"
        />
      </PixelPanel>

      {(create.error ?? remove.error) ? (
        <PixelPanel tone="slate" borderTone="ember">
          <PixelText variant="body" tone="ember">
            {(create.error ?? remove.error)?.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      <View className="mt-12 gap-3">
        <PixelText variant="title">CURRENT</PixelText>

        {expenses.length === 0 ? (
          <PixelPanel tone="ink" raised={false}>
            <PixelText variant="body">
              Nothing recorded. Without outgoings the whole take-home counts as surplus, which will
              overstate what you can save.
            </PixelText>
          </PixelPanel>
        ) : (
          expenses.map((expense) => (
            <PixelPanel key={expense.id}>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <PixelText variant="title">{expense.label}</PixelText>
                  <PixelText variant="money" tone="gold" className="mt-2">
                    {formatPence(expense.amount)}
                    {expense.frequency === 'monthly'
                      ? ''
                      : ` = ${formatPence(toMonthly(expense.amount, expense.frequency))}/mo`}
                  </PixelText>
                  <PixelText variant="label" className="mt-1">
                    {expense.frequency}
                  </PixelText>
                </View>
                <PixelButton
                  label="REMOVE"
                  tone="danger"
                  disabled={isDemo || remove.isPending}
                  onPress={() => remove.mutate(expense.id)}
                />
              </View>
            </PixelPanel>
          ))
        )}
      </View>
    </ScrollView>
  )
}
