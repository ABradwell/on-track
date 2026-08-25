import js from '@eslint/js'
import expoConfig from 'eslint-config-expo/flat.js'
import prettier from 'eslint-config-prettier'
import tseslint, { configs as tsConfigs } from 'typescript-eslint'

/**
 * The single ESLint config for the whole workspace.
 *
 * It is deliberately not split per package. lint-staged runs `eslint` from the
 * repo root with a list of file paths, so ESLint resolves config from the root
 * regardless of which package a file lives in. A per-package config would mean
 * the pre-commit hook and `pnpm lint` silently enforced different rules — which
 * is exactly what happened before this was consolidated.
 */
export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.turbo/**',
      '**/.expo/**',
      '**/coverage/**',
      '**/android/**',
      '**/ios/**',
      '**/*.d.ts',
      '**/expo-env.d.ts',
      'packages/core/src/db/generated.ts',
    ],
  },
  js.configs.recommended,
  ...tsConfigs.recommended,
  ...expoConfig,
  {
    // Build-time config files and the CommonJS palette run in Node, not in the
    // app bundle, so they need Node globals rather than browser ones.
    files: ['**/*.cjs', '**/*.js', '**/*.config.mjs'],
    languageOptions: {
      globals: {
        __dirname: 'readonly',
        __filename: 'readonly',
        exports: 'writable',
        module: 'writable',
        process: 'readonly',
        require: 'readonly',
      },
    },
    rules: {
      // Metro, Babel and Tailwind load their configs with require() at build
      // time. These files cannot be ES modules.
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    files: ['apps/mobile/**/*.{ts,tsx}'],
    rules: {
      // The React Compiler's immutability rule treats writing to a Reanimated
      // shared value as mutating a hook argument. Shared value mutation is
      // precisely how Reanimated works — every gesture handler and animation
      // does it — so the rule reports only false positives in the app.
      //
      // Scoped to the app: packages/core and packages/pixel-ui keep the rule,
      // and that is where a genuine mutation bug would matter most.
      'react-hooks/immutability': 'off',
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // TypeScript resolves imports itself, including the `@/` path alias, and
      // `pnpm typecheck` fails on a genuinely missing module. The import plugin
      // would need its own resolver configured per package to agree, and would
      // only ever duplicate what tsc already checks.
      'import/no-unresolved': 'off',
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  // Prettier stays last so formatting rules never fight the formatter.
  prettier,
)
