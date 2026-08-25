import { ACHIEVEMENTS, formatPence } from '@on-track/core'
import { PixelButton, PixelPanel, PixelProgressBar, PixelText } from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { usePlayer } from '@/features/player/usePlayer'

function Stat({ label, value, tone = 'bone' }: { label: string; value: string; tone?: string }) {
  const TONES: Record<string, string> = {
    bone: 'text-bone',
    gold: 'text-gold',
    sky: 'text-sky',
    ember: 'text-ember',
  }

  return (
    <View className="min-w-[45%] flex-1 border-4 border-steel bg-ink p-3">
      <PixelText variant="label">{label}</PixelText>
      <PixelText variant="stat" className={`mt-2 ${TONES[tone] ?? TONES.bone}`}>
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
        padding: 16,
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 32,
        gap: 16,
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
        <PixelPanel tone="slate" className="border-arcane">
          <PixelText variant="body" className="text-arcane">
            Placeholder player. Sign in with Supabase configured to see your own.
          </PixelText>
        </PixelPanel>
      ) : null}

      {error ? (
        <PixelPanel tone="slate" className="border-ember">
          <PixelText variant="body" className="text-ember">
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
              <PixelText variant="display" className="text-gold">
                LV {level.level}
              </PixelText>
              <PixelText variant="body" className="text-mist">
                {level.xpIntoLevel} / {level.xpForNextLevel} XP
              </PixelText>
            </View>

            <PixelProgressBar value={level.fraction} tone="gold" segments={20} className="mt-3" />

            <PixelText variant="body" className="mt-2 text-steel">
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
            <PixelPanel tone="slate" className="border-amber">
              <PixelText variant="body" className="text-amber">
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
                      <PixelText variant="label" className="text-gold">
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
