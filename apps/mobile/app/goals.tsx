import {
  addMonths,
  formatMonthKey,
  formatPence,
  monthKeyFromDate,
  parsePoundsToPence,
  type Goal,
  type MonthKey,
} from '@on-track/core'
import {
  PixelButton,
  PixelInput,
  PixelPanel,
  PixelProgressBar,
  PixelSelect,
  PixelText,
} from '@on-track/pixel-ui'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useAddContribution, useArchiveGoal, useCreateGoal } from '@/features/plan/mutations'
import { usePlan } from '@/features/plan/usePlan'

const PRIORITIES = [
  { value: '1', label: '1 SOMEDAY' },
  { value: '2', label: '2' },
  { value: '3', label: '3 NORMAL' },
  { value: '4', label: '4' },
  { value: '5', label: '5 URGENT' },
]

/** The next three years of months, plus an explicit "no deadline". */
function useMonthOptions() {
  return useMemo(() => {
    const start = monthKeyFromDate(new Date())
    const months = Array.from({ length: 36 }, (_, i) => {
      const key = addMonths(start, i)
      return { value: key, label: formatMonthKey(key).toUpperCase() }
    })

    return [{ value: 'none', label: 'NO DEADLINE' }, ...months]
  }, [])
}

function GoalRow({ goal }: { goal: Goal }) {
  const { isDemo } = usePlan()
  const contribute = useAddContribution()
  const archive = useArchiveGoal()

  const [amount, setAmount] = useState('')
  const amountPence = useMemo(() => parsePoundsToPence(amount), [amount])

  const progress = goal.saved / goal.targetCost
  const remaining = Math.max(0, goal.targetCost - goal.saved)
  const canLog = amountPence !== null && amountPence > 0 && !isDemo && !contribute.isPending

  const onLog = () => {
    if (amountPence === null) return

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    contribute.mutate({ goalId: goal.id, amount: amountPence }, { onSuccess: () => setAmount('') })
  }

  return (
    <PixelPanel>
      <View className="flex-row items-start justify-between">
        <PixelText variant="title" className="flex-1 pr-2">
          {goal.name}
        </PixelText>
        <PixelText variant="money" tone="gold">
          {formatPence(goal.saved)} / {formatPence(goal.targetCost)}
        </PixelText>
      </View>

      <PixelProgressBar value={progress} tone={progress >= 1 ? 'jade' : 'gold'} className="mt-3" />

      <PixelText variant="body" tone="steel" className="mt-2">
        {remaining === 0 ? 'Fully funded' : `${formatPence(remaining)} to go`}
        {goal.targetDate ? ` · due ${formatMonthKey(goal.targetDate)}` : ''}
      </PixelText>

      <View className="mt-3 flex-row items-end gap-2">
        <PixelInput
          prefix="£"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          numeric
          placeholder="Add to this"
          className="flex-1"
        />
        <PixelButton
          label={contribute.isPending ? '…' : 'LOG'}
          disabled={!canLog}
          onPress={onLog}
        />
      </View>

      <PixelButton
        label="ARCHIVE"
        tone="ghost"
        className="mt-3"
        disabled={isDemo || archive.isPending}
        onPress={() => archive.mutate(goal.id)}
      />
    </PixelPanel>
  )
}

export default function GoalsScreen() {
  const insets = useSafeAreaInsets()
  const { goals, isDemo } = usePlan()
  const create = useCreateGoal()
  const monthOptions = useMonthOptions()

  const [name, setName] = useState('')
  const [cost, setCost] = useState('')
  const [priority, setPriority] = useState('3')
  const [deadline, setDeadline] = useState('none')

  const costPence = useMemo(() => parsePoundsToPence(cost), [cost])
  const costError =
    cost !== '' && (costPence === null || costPence === 0) ? 'Enter an amount like 1200' : undefined
  const canAdd = name.trim() !== '' && costPence !== null && costPence > 0 && !isDemo

  const onAdd = () => {
    if (costPence === null) return

    create.mutate(
      {
        name: name.trim(),
        targetCost: costPence,
        priority: Number(priority),
        ...(deadline !== 'none' ? { targetMonth: deadline as MonthKey } : {}),
      },
      {
        onSuccess: () => {
          setName('')
          setCost('')
          setDeadline('none')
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
        <PixelText variant="display">GOALS</PixelText>
        <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
      </View>

      <PixelPanel>
        <PixelText variant="title">NEW GOAL</PixelText>

        <PixelInput
          label="WHAT ARE YOU SAVING FOR"
          value={name}
          onChangeText={setName}
          placeholder="Jewellery bench"
          className="mt-3"
        />
        <PixelInput
          label="COST"
          prefix="£"
          value={cost}
          onChangeText={setCost}
          keyboardType="decimal-pad"
          numeric
          placeholder="1200"
          className="mt-4"
          {...(costError ? { error: costError } : {})}
        />
        <PixelSelect
          label="PRIORITY"
          value={priority}
          options={PRIORITIES}
          onChange={setPriority}
          scroll
          className="mt-4"
        />
        <PixelSelect
          label="DEADLINE"
          value={deadline}
          options={monthOptions}
          onChange={setDeadline}
          scroll
          className="mt-4"
        />
        <PixelText variant="body" tone="steel" className="mt-2">
          A deadline reserves what this needs each month before anything else is funded. Without
          one, priority decides its share.
        </PixelText>

        <PixelButton
          label={create.isPending ? 'ADDING…' : 'ADD GOAL'}
          disabled={!canAdd}
          onPress={onAdd}
          className="mt-4"
        />
      </PixelPanel>

      {create.error ? (
        <PixelPanel tone="slate" borderTone="ember">
          <PixelText variant="body" tone="ember">
            {create.error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      {goals.length === 0 ? (
        <PixelPanel tone="ink" raised={false}>
          <PixelText variant="body">Nothing yet. Add a goal and it will get a date.</PixelText>
        </PixelPanel>
      ) : (
        goals.map((goal) => <GoalRow key={goal.id} goal={goal} />)
      )}
    </ScrollView>
  )
}
