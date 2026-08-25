import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

import { supabase } from '@/lib/supabase'

export interface SessionState {
  session: Session | null
  /** True until the persisted session has been read back from storage. */
  loading: boolean
}

/**
 * Track the Supabase session.
 *
 * Reads the persisted session first so a returning user is not bounced to the
 * sign-in screen for a frame, then subscribes to changes.
 */
export function useSession(): SessionState {
  const [session, setSession] = useState<Session | null>(null)
  // Derive the initial value rather than correcting it inside the effect:
  // with no client there is nothing to load, and setting state synchronously
  // in an effect body triggers a cascading render.
  const [loading, setLoading] = useState(() => Boolean(supabase))

  useEffect(() => {
    if (!supabase) return

    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  return { session, loading }
}
