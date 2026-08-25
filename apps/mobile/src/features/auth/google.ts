import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin'

import { requireSupabase } from '@/lib/supabase'

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID

export const isGoogleConfigured = Boolean(webClientId)

/**
 * Configure Google Sign-In once at startup.
 *
 * `webClientId` is the OAuth *web* client, not the Android one, even though
 * this only runs on Android. Google issues the ID token against the web client,
 * and it is that client's ID and secret that Supabase's Google provider must be
 * configured with. Getting this wrong produces a token Supabase rejects with a
 * generic "invalid audience", which is a miserable thing to debug.
 */
export function configureGoogleSignIn(): void {
  if (!webClientId) return

  GoogleSignin.configure({
    webClientId,
    // Ask for an ID token rather than an auth code: it exchanges directly for
    // a Supabase session with no browser round trip.
    scopes: ['profile', 'email'],
  })
}

export class GoogleSignInCancelled extends Error {
  constructor() {
    super('Sign-in was cancelled')
    this.name = 'GoogleSignInCancelled'
  }
}

/**
 * Sign in natively, then exchange the Google ID token for a Supabase session.
 *
 * This requires a development build. Native Google Sign-In is not available in
 * Expo Go, and the failure there looks like a missing native module rather than
 * a configuration problem.
 */
export async function signInWithGoogle() {
  const supabase = requireSupabase()

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
    const response = await GoogleSignin.signIn()

    const idToken = response.data?.idToken
    if (!idToken) {
      throw new Error('Google returned no ID token. Check the webClientId configuration.')
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    })
    if (error) throw error

    return data
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) {
      throw new GoogleSignInCancelled()
    }
    throw error
  }
}

export async function signOut(): Promise<void> {
  const supabase = requireSupabase()

  // Sign out of both, or the next sign-in silently reuses the cached Google
  // account and looks like the sign-out did nothing.
  await GoogleSignin.signOut().catch(() => undefined)
  await supabase.auth.signOut()
}
