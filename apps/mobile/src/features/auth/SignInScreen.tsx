import { PixelButton, PixelPanel, PixelText } from '@on-track/pixel-ui'
import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { GoogleSignInCancelled, isGoogleConfigured, signInWithGoogle } from './google'

export function SignInScreen() {
  const insets = useSafeAreaInsets()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSignIn = useCallback(async () => {
    setBusy(true)
    setError(null)

    try {
      await signInWithGoogle()
    } catch (caught) {
      // Cancelling is a normal thing to do, not an error worth showing.
      if (caught instanceof GoogleSignInCancelled) return
      setError(caught instanceof Error ? caught.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }, [])

  return (
    <View
      className="flex-1 justify-center bg-void px-6"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View className="mb-10 items-center">
        <PixelText variant="display">ON-TRACK</PixelText>
        <PixelText variant="label" className="mt-3">
          Behaviour, levelled up
        </PixelText>
      </View>

      {isGoogleConfigured ? (
        <PixelButton
          label={busy ? 'SIGNING IN…' : 'SIGN IN WITH GOOGLE'}
          onPress={() => void onSignIn()}
          disabled={busy}
        />
      ) : (
        <PixelPanel tone="slate" className="border-ember">
          <PixelText variant="title" className="text-ember">
            NOT CONFIGURED
          </PixelText>
          <PixelText variant="body" className="mt-2">
            EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set. See docs/setup.md.
          </PixelText>
        </PixelPanel>
      )}

      {error ? (
        <PixelPanel tone="slate" className="mt-4 border-ember">
          <PixelText variant="body" className="text-ember">
            {error}
          </PixelText>
        </PixelPanel>
      ) : null}
    </View>
  )
}
