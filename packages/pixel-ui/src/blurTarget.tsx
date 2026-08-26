import { createContext, useContext, type RefObject } from 'react'
import type { View } from 'react-native'

/**
 * The view that frosted surfaces sample when they blur.
 *
 * Android's blur is not a filter over whatever happens to be behind the view.
 * It samples one nominated target view and blurs that, and `expo-blur` silently
 * falls back to a flat semi-transparent fill when no target is given — the
 * effect degrades into exactly the thing it was meant to replace, with only a
 * console warning to say so.
 *
 * The target is the sky, and only the sky. That is also the behaviour we want:
 * a panel should blur the dusk field behind it, never other content that
 * happens to be underneath.
 */
const BlurTargetContext = createContext<RefObject<View | null> | null>(null)

export const BlurTargetProvider = BlurTargetContext.Provider

export function useBlurTarget() {
  return useContext(BlurTargetContext)
}
