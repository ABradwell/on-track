import '../global.css'

import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter'
import { PressStart2P_400Regular, useFonts } from '@expo-google-fonts/press-start-2p'
import { BlurTargetProvider, COLORS } from '@on-track/pixel-ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SplashScreen, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useRef, useState, type RefObject } from 'react'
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
    Handing the panels the ref itself would not work. `BlurView` decides whether
    to re-read its target by comparing `prevProps.blurTarget?.current` against
    `this.props.blurTarget?.current` — and if both props hold the same ref
    object, those two reads are equal by definition. A ref filled in on mount is
    therefore undetectable, and every panel stays unblurred.

    So the ref attaches normally and an effect publishes a fresh object once the
    node exists. The effect matters: setting state from the ref callback itself
    updates a component React does not consider mounted yet, which it warns
    about, and there is no reason to be that early — one unblurred frame is
    invisible.
  */
  const skyRef = useRef<View | null>(null)
  const [blurTarget, setBlurTarget] = useState<RefObject<View | null> | null>(null)

  useEffect(() => {
    if (skyRef.current) setBlurTarget({ current: skyRef.current })
  }, [])

  const [fontsLoaded, fontError] = useFonts({
    // Press Start 2P is still loaded, but only the wordmark uses it now.
    PressStart2P_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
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
              <BlurTargetView ref={skyRef} style={ABSOLUTE} pointerEvents="none">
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
