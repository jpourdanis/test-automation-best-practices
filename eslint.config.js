const eslint = require('@eslint/js')
const tsPlugin = require('@typescript-eslint/eslint-plugin')
const reactHooks = require('eslint-plugin-react-hooks')
const globals = require('globals')

const tsRecommended = [tsPlugin.configs['flat/recommended']].flat()

module.exports = [
  {
    // mobile/ is linted by its own eslint.config.mjs (Expo/React Native rules)
    ignores: ['packages/shared/dist/**', 'build/**', 'coverage/**', 'node_modules/**', 'mobile/**']
  },

  // Base JS rules for all files
  eslint.configs.recommended,

  // TypeScript rules for all TS/TSX files
  ...tsRecommended,

  // React hooks — src only (e2e uses Playwright's test.use(), not React hooks)
  {
    files: ['src/**/*.{ts,tsx,js,jsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: {
      globals: { ...globals.browser }
    },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules
    }
  },

  // k6 scripts: handleSummary data, browser events and remote jslib modules
  // (https://jslib.k6.io/...) ship without TypeScript types.
  {
    files: ['performance/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off'
    }
  },

  // Playwright fixtures that use no other fixtures must destructure an empty
  // object (`async ({}, use) => ...`); Playwright rejects a plain parameter.
  {
    files: ['e2e/**/*.ts'],
    rules: {
      'no-empty-pattern': 'off'
    }
  },

  // Node.js CommonJS files (config scripts, server-side JS)
  {
    files: ['**/*.js', '**/*.cjs'],
    ignores: ['src/**', 'e2e/**', 'performance/**'],
    languageOptions: {
      globals: { ...globals.node, ...globals.commonjs },
      sourceType: 'commonjs'
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off'
    }
  },

  // Contract tests run under Jest
  {
    files: ['contract/**/*.test.js'],
    languageOptions: {
      globals: { ...globals.jest }
    }
  }
]
