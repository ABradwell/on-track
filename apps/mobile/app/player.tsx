import { ACHIEVEMENTS, formatPence } from '@on-track/core'
import { PixelButton, PixelPanel, PixelProgressBar, PixelText, type Tone } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { usePlayer } from '@/features/player/usePlayer'

function Stat({ label, value, tone = 'bone' }: { label: string; value: string; tone?: Tone }) {
  return (
    <View className="min-w-[45%] flex-1 border-4 border-steel bg-ink p-3">
      <PixelText variant="label">{label}</PixelText>
      <PixelText variant="stat" tone={tone} className="mt-2">
        {value}
      </PixelText>
    </View>
  )
}

export default function PlayerScreen() {
  const insets = useSafeAreaInsets()
  const { stats, level, streak, unlocked, isDemo, isLoading, error } = usePlayer()

  const unlockedSet = new Set(unlocked)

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
        <PixelText variant="display">PLAYER</PixelText>
        <View className="flex-row gap-2">
          <PixelButton label="FRIENDS" tone="ghost" onPress={() => router.push('/friends')} />
          <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
        </View>
      </View>

      {isDemo ? (
        <PixelText variant="body" tone="arcane">
          Placeholder player. Sign in with Supabase configured to see your own.
        </PixelText>
      ) : null}

      {error ? (
        <PixelPanel tone="slate" borderTone="ember">
          <PixelText variant="body" tone="ember">
            {error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      {isLoading ? (
        <PixelPanel tone="ink" raised={false}>
          <PixelText variant="title">LOADING…</PixelText>
        </PixelPanel>
      ) : (
        <>
          <PixelPanel tone="slate">
            <View className="flex-row items-baseline justify-between">
              <PixelText variant="display" tone="gold">
                LV {level.level}
              </PixelText>
              <PixelText variant="body" tone="mist">
                {level.xpIntoLevel} / {level.xpForNextLevel} XP
              </PixelText>
            </View>

            <PixelProgressBar value={level.fraction} tone="gold" segments={20} className="mt-3" />

            <PixelText variant="body" tone="steel" className="mt-2">
              {level.xpForNextLevel - level.xpIntoLevel} XP to level {level.level + 1}
            </PixelText>
          </PixelPanel>

          <View className="flex-row flex-wrap gap-3">
            <Stat label="GOLD SAVED" value={formatPence(stats.totalSaved)} tone="gold" />
            <Stat
              label="STREAK"
              value={`${streak.current} MO`}
              tone={streak.atRisk ? 'ember' : 'sky'}
            />
            <Stat label="SKILLS" value={String(stats.nodesCompleted)} />
            <Stat label="GOALS HIT" value={String(stats.goalsCompleted)} />
          </View>

          {streak.atRisk && streak.current > 0 ? (
            <PixelPanel tone="slate" borderTone="amber">
              <PixelText variant="body" tone="amber">
                Nothing logged this month yet. Your {streak.current} month streak is still alive
                until the month ends.
              </PixelText>
            </PixelPanel>
          ) : null}

          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <PixelText variant="title">ACHIEVEMENTS</PixelText>
              <PixelText variant="label">
                {unlockedSet.size}/{ACHIEVEMENTS.length}
              </PixelText>
            </View>

            {ACHIEVEMENTS.map((achievement) => {
              const earned = unlockedSet.has(achievement.key)

              return (
                <View
                  key={achievement.key}
                  className={`border-4 p-3 ${earned ? 'border-gold bg-slate' : 'border-steel bg-ink'}`}
                >
                  <View className="flex-row items-center justify-between">
                    <PixelText variant="title" className={earned ? 'text-gold' : 'text-steel'}>
                      {achievement.title}
                    </PixelText>
                    {earned ? (
                      <PixelText variant="label" tone="gold">
                        EARNED
                      </PixelText>
                    ) : null}
                  </View>
                  <PixelText
                    variant="body"
                    className={earned ? 'mt-1 text-bone' : 'mt-1 text-steel'}
                  >
                    {achievement.description}
                  </PixelText>
                </View>
              )
            })}
          </View>
        </>
      )}
    </ScrollView>
  )
}
