import { levelFromXp } from '@on-track/core'
import {
  PixelButton,
  PixelInput,
  PixelPanel,
  PixelProgressBar,
  PixelText,
} from '@on-track/pixel-ui'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useSession } from '@/features/auth/useSession'
import {
  useAcceptFollow,
  useActivity,
  useProfileSearch,
  useRemoveFollow,
  useRequestFollow,
  useSocial,
} from '@/features/social/useSocial'

function describe(kind: string, payload: Record<string, unknown>): string {
  if (kind === 'node_completed') {
    const node = String(payload.node_title ?? 'a skill')
    const tree = payload.tree_title ? ` in ${String(payload.tree_title)}` : ''
    return `learned ${node}${tree}`
  }

  if (kind === 'goal_completed') {
    return `saved up for ${String(payload.goal_name ?? 'a goal')}`
  }

  return kind.replace(/_/g, ' ')
}

function relative(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)

  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`
  return `${Math.floor(days / 30)} months ago`
}

export default function FriendsScreen() {
  const insets = useSafeAreaInsets()
  const { session } = useSession()
  const { following, stats, pendingRequests, isAvailable, isLoading, error } = useSocial()
  const { events } = useActivity()

  const [term, setTerm] = useState('')
  const { results, isSearching } = useProfileSearch(term)

  const request = useRequestFollow()
  const accept = useAcceptFollow()
  const remove = useRemoveFollow()

  const myId = session?.user.id ?? null
  const followingIds = new Set(following.map((edge) => edge.profile.id))

  const names = useMemo(() => {
    const map = new Map<string, string>()
    if (myId) map.set(myId, 'You')
    for (const stat of stats) map.set(stat.userId, stat.displayName)
    for (const edge of following) map.set(edge.profile.id, edge.profile.displayName)
    return map
  }, [myId, stats, following])

  if (!isAvailable) {
    return (
      <ScrollView
        className="flex-1 bg-void"
        contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 16 }}
      >
        <View className="flex-row items-end justify-between">
          <PixelText variant="display">FRIENDS</PixelText>
          <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
        </View>
        <PixelText variant="body" tone="arcane">
          Following needs Supabase configured and both of you signed in. See docs/setup.md.
        </PixelText>
      </ScrollView>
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
        <PixelText variant="display">FRIENDS</PixelText>
        <PixelButton label="BACK" tone="ghost" onPress={() => router.back()} />
      </View>

      <PixelPanel tone="ink" raised={false}>
        <PixelText variant="body" tone="steel">
          Friends see your skills and level. They never see your income, outgoings, goal costs or
          contribution amounts.
        </PixelText>
      </PixelPanel>

      {error ? (
        <PixelPanel tone="slate" borderTone="ember">
          <PixelText variant="body" tone="ember">
            {error.message}
          </PixelText>
        </PixelPanel>
      ) : null}

      {pendingRequests.length > 0 ? (
        <View className="gap-3">
          <PixelText variant="title" tone="gold">
            REQUESTS
          </PixelText>
          {pendingRequests.map((edge) => (
            <PixelPanel key={edge.profile.id} tone="slate">
              <PixelText variant="title">{edge.profile.displayName}</PixelText>
              <PixelText variant="body" tone="steel" className="mt-1">
                wants to follow your progress
              </PixelText>
              <View className="mt-3 flex-row gap-2">
                <PixelButton
                  label="ACCEPT"
                  className="flex-1"
                  disabled={accept.isPending}
                  onPress={() => accept.mutate(edge.profile.id)}
                />
                <PixelButton
                  label="DECLINE"
                  tone="danger"
                  disabled={remove.isPending}
                  onPress={() =>
                    myId && remove.mutate({ followerId: edge.profile.id, followeeId: myId })
                  }
                />
              </View>
            </PixelPanel>
          ))}
        </View>
      ) : null}

      <PixelPanel>
        <PixelText variant="title">FIND SOMEONE</PixelText>
        <PixelInput
          value={term}
          onChangeText={setTerm}
          placeholder="Their display name"
          autoCapitalize="none"
          className="mt-3"
        />

        {term.trim().length >= 2 ? (
          isSearching ? (
            <PixelText variant="body" tone="steel" className="mt-3">
              Searching…
            </PixelText>
          ) : results.length === 0 ? (
            <PixelText variant="body" tone="steel" className="mt-3">
              Nobody by that name.
            </PixelText>
          ) : (
            results.map((profile) => (
              <View key={profile.id} className="mt-3 flex-row items-center justify-between">
                <PixelText variant="body" tone="bone" className="flex-1 pr-2">
                  {profile.displayName}
                </PixelText>
                <PixelButton
                  label={followingIds.has(profile.id) ? 'ASKED' : 'FOLLOW'}
                  tone={followingIds.has(profile.id) ? 'ghost' : 'primary'}
                  disabled={followingIds.has(profile.id) || request.isPending}
                  onPress={() => request.mutate(profile.id)}
                />
              </View>
            ))
          )
        ) : null}
      </PixelPanel>

      <View className="mt-12 gap-3">
        <PixelText variant="title">FOLLOWING</PixelText>

        {isLoading ? (
          <PixelPanel tone="ink" raised={false}>
            <PixelText variant="body">Loading…</PixelText>
          </PixelPanel>
        ) : following.length === 0 ? (
          <PixelPanel tone="ink" raised={false}>
            <PixelText variant="body">
              Nobody yet. Search above to send a request; they see nothing until they accept.
            </PixelText>
          </PixelPanel>
        ) : (
          following.map((edge) => {
            const stat = stats.find((s) => s.userId === edge.profile.id)
            const level = stat ? levelFromXp(stat.earnedXp) : null

            return (
              <PixelPanel key={edge.profile.id}>
                <View className="flex-row items-center justify-between">
                  <PixelText variant="title" className="flex-1 pr-2">
                    {edge.profile.displayName}
                  </PixelText>
                  <PixelText variant="label" tone={edge.status === 'accepted' ? 'gold' : 'steel'}>
                    {edge.status === 'accepted' ? `LV ${level?.level ?? 1}` : 'PENDING'}
                  </PixelText>
                </View>

                {stat && level ? (
                  <>
                    <PixelProgressBar value={level.fraction} tone="gold" className="mt-3" />
                    <PixelText variant="body" tone="steel" className="mt-2">
                      {stat.nodesCompleted} skills · {stat.treesCompleted} trees finished
                    </PixelText>
                  </>
                ) : (
                  <PixelText variant="body" tone="steel" className="mt-2">
                    Waiting for them to accept.
                  </PixelText>
                )}

                <PixelButton
                  label={edge.status === 'accepted' ? 'UNFOLLOW' : 'WITHDRAW'}
                  tone="ghost"
                  className="mt-3"
                  disabled={remove.isPending}
                  onPress={() =>
                    myId && remove.mutate({ followerId: myId, followeeId: edge.profile.id })
                  }
                />
              </PixelPanel>
            )
          })
        )}
      </View>

      <View className="mt-12 gap-3">
        <PixelText variant="title">ACTIVITY</PixelText>

        {events.length === 0 ? (
          <PixelPanel tone="ink" raised={false}>
            <PixelText variant="body">
              Nothing yet. Finishing a skill or hitting a goal shows up here.
            </PixelText>
          </PixelPanel>
        ) : (
          events.map((event) => (
            <PixelPanel key={event.id} tone="ink" raised={false}>
              <PixelText variant="body" tone="bone">
                <PixelText variant="body" tone="gold">
                  {names.get(event.userId) ?? 'Someone'}
                </PixelText>{' '}
                {describe(event.kind, event.payload)}
              </PixelText>
              <PixelText variant="label" className="mt-1">
                {relative(event.createdAt)}
              </PixelText>
            </PixelPanel>
          ))
        )}
      </View>
    </ScrollView>
  )
}
