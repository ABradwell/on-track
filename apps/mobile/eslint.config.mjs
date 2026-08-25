import expoConfig from 'eslint-config-expo/flat.js'
import prettier from 'eslint-config-prettier'

import base from '../../eslint.config.mjs'

export default [
  ...base,
  ...expoConfig,
  {
    ignores: ['.expo/**', 'expo-env.d.ts', 'android/**', 'ios/**'],
  },
  // Prettier stays last so formatting rules never fight the formatter.
  prettier,
]
