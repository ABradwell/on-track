import { PixelPanel, PixelText } from '@on-track/pixel-ui'
import type { ReactNode } from 'react'
import { View } from 'react-native'

import { isSupabaseConfigured } from '@/lib/supabase'
import { SignInScreen } from './SignInScreen'
import { useSession } from './useSession'

/**
 * Decides whether to show the app, the sign-in screen, or neither yet.
 *
 * With no Supabase credentials the app runs anyway, on placeholder data. That
 * is deliberate: the money engine and the skill tree canvas can be developed
 * and demonstrated before the backend exists, and a missing .env.local should
 * not present as a broken app.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const { session, loading } = useSession()

  if (!isSupabaseConfigured) return <>{children}</>

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-void px-6">
        <PixelPanel tone="ink" raised={false}>
          <PixelText variant="title">LOADING…</PixelText>
        </PixelPanel>
      </View>
    )
  }

  if (!session) return <SignInScreen />

  return <>{children}</>
}
