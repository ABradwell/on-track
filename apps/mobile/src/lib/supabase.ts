import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Database } from '@on-track/core'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { AppState } from 'react-native'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

/**
 * Whether the app has been given Supabase credentials.
 *
 * The app deliberately still runs without them, on placeholder data, so the
 * money engine and the skill tree can be worked on before the backend exists.
 * Anything that touches the network must check this first.
 */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * Session persistence uses AsyncStorage rather than SecureStore. SecureStore
 * caps a value at 2048 bytes and a Supabase session carrying a JWT can exceed
 * that, which fails as a confusing intermittent logout. If the session needs
 * hardening later, chunk it across SecureStore keys deliberately.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(url!, anonKey!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        // There is no URL to read a session back from on native.
        detectSessionInUrl: false,
      },
    })
  : null

/**
 * Refresh the token only while the app is in the foreground. Left running in
 * the background it burns battery and can fire refreshes the OS then suspends
 * mid-flight.
 */
if (supabase) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void supabase.auth.startAutoRefresh()
    } else {
      void supabase.auth.stopAutoRefresh()
    }
  })
}

/** Narrow the nullable client at a call site that genuinely requires it. */
export function requireSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and ' +
        'EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env.local. See docs/setup.md.',
    )
  }
  return supabase
}
