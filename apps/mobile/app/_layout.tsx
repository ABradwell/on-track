import '../global.css'

import { PixelifySans_400Regular, PixelifySans_700Bold } from '@expo-google-fonts/pixelify-sans'
import { PressStart2P_400Regular, useFonts } from '@expo-google-fonts/press-start-2p'
import { BlurTargetProvider, COLORS } from '@on-track/pixel-ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SplashScreen, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect, useMemo, useState, type RefObject } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { BlurTargetView } from 'expo-blur'

import { SkyBackdrop } from '@/canvas/SkyBackdrop'
import { AuthGate } from '@/features/auth/AuthGate'
import { configureGoogleSignIn } from '@/features/auth/google'

// Configure Google Sign-In once, at module load, before any screen can call
// it. It is a no-op when the client ID is not set.
configureGoogleSignIn()

// Hold the splash until the pixel fonts are ready. A flash of system font
// before Press Start 2P loads undoes the aesthetic in the first half second.
void SplashScreen.preventAutoHideAsync()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

const ABSOLUTE = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const

export default function RootLayout() {
  /*
    A plain ref would not be enough. `BlurView` decides whether to re-read its
    target by comparing `prevProps.blurTarget?.current` against
    `this.props.blurTarget?.current` — and if both props hold the same ref
    object, those two reads are the same value by definition. A ref filled in on
    mount is therefore undetectable, and every panel stays unblurred.

    So the node lives in state and the object handed down is rebuilt when it
    changes. `attach` is stable on purpose: a changing ref callback would make
    React detach and reattach on every render, which with a setState inside is a
    loop.
  */
  const [skyNode, setSkyNode] = useState<View | null>(null)
  const attach = useCallback((node: View | null) => setSkyNode(node), [])
  const blurTarget = useMemo(() => ({ current: skyNode }), [skyNode])

  const [fontsLoaded, fontError] = useFonts({
    PressStart2P_400Regular,
    PixelifySans_400Regular,
    PixelifySans_700Bold,
  })

  useEffect(() => {
    if (fontsLoaded || fontError) void SplashScreen.hideAsync()
  }, [fontsLoaded, fontError])

  // Render nothing until fonts resolve, but do not block forever on failure.
  if (!fontsLoaded && !fontError) return null

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.void }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          {/*
            One Canvas for the whole app, mounted outside AuthGate so the sign-in
            screen and the auth loading state sit on the same field the app does.
            It must not live inside a screen: every screen's root is a ScrollView,
            and an absolutely-filled child of one sizes to the content rather than
            to the viewport.
          */}
          <BlurTargetProvider value={blurTarget}>
            <View className="flex-1">
              {/* expo-blur types `ref` as a RefObject, but React has always accepted a
                  callback ref here and it is what lets the node reach state. */}
              <BlurTargetView
                ref={attach as unknown as RefObject<View | null>}
                style={ABSOLUTE}
                pointerEvents="none"
              >
                <SkyBackdrop />
              </BlurTargetView>
              <AuthGate>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    // Transparent, or each route paints a black rectangle over the
                    // sky. `fade` because sliding a screen across a fixed
                    // atmosphere reveals that the atmosphere is not moving.
                    animation: 'fade',
                    contentStyle: { backgroundColor: 'transparent' },
                  }}
                />
              </AuthGate>
            </View>
          </BlurTargetProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
