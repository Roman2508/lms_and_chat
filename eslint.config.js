import js from '@eslint/js'
import globals from 'globals'
import perfectionist from 'eslint-plugin-perfectionist'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // EMS UI wrappers export variants/helpers next to components (shadcn convention).
      'react-refresh/only-export-components': 'off',
      // EMS-verbatim components (for example app-pagination) synchronise state in effects.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      perfectionist,
    },
    rules: {
      'perfectionist/sort-imports': [
        'error',
        {
          type: 'natural',
          order: 'asc',
        },
      ],
    },
  },
  {
    // UI wrappers and shared libs are controlled copies of the EMS primitives — keep them byte-identical.
    files: ['src/components/ui/**/*.{ts,tsx}', 'src/lib/**/*.ts'],
    rules: {
      'perfectionist/sort-imports': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  },
])
