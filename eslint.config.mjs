import eslint from '@eslint/js'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import tseslint from 'typescript-eslint'

import { skipInGenericSfc } from './scripts/lib/eslint-generic-sfc.js'

// vue-eslint-parser types `<script setup generic="...">` parameters as their
// constraints. When a public type's default equals that constraint, this rule
// calls an explicit `<TParam>` redundant and its autofix erases it; the code
// still compiles but consumers' narrow types collapse to the base type. The
// wrapped copy skips only generic SFCs, so the check stays on for `.ts` files
// and for every other `.vue` file.
const genericSfcSafeRules = {
  'no-unnecessary-type-arguments': skipInGenericSfc(
    tseslint.plugin.rules['no-unnecessary-type-arguments'],
  ),
}

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/.vitepress/cache/**',
      '**/.vitepress/dist/**',
      'playwright-report/**',
      'test-results/**',
      'reports/**',
      'packages/themes/src/generated/**',
      '**/.registries/**',
      '**/.publish-index.generated.ts',
      '**/.publish-build/**',
      '**/.declaration-build/**',
      '**/.cache/declaration-build/**',
      'packages/vue/type-tests-negative/**',
      'packages/themes/type-tests-strict/**',
      'packages/themes/type-tests-strict-layout/**',
      // Opaque bytes the MCP get_examples tests serve as text; never compiled.
      'packages/mcp/test/fixtures/**/*.vue',
      // Plain-JS consumer projects that `pnpm consumer:packed` installs and
      // lints with their own config; Invalid.vue must stay invalid.
      'tests/fixtures/consumer-packed/**',
      '**/.nuxt/**',
      '**/.output/**',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.{js,mjs,cjs}'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.{ts,tsx,mts,vue}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      // Public library code must use explicit unknown boundaries instead of
      // allowing unsafe values to spread silently through consumer-facing APIs.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  {
    files: ['**/*.test.ts', '**/*.bench.ts'],
    rules: {
      // Inline harness components are the usual way to exercise composables.
      'vue/one-component-per-file': 'off',
    },
  },
  {
    files: ['**/*.vue'],
    plugins: { ghostvue: { rules: genericSfcSafeRules } },
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        projectService: true,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      'vue/block-lang': ['error', { script: { lang: 'ts' } }],
      'vue/component-api-style': ['error', ['script-setup']],
      'vue/multi-word-component-names': 'off',
      // Prettier owns Vue template layout; these recommended rules fight it.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/html-indent': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      // Hyphenated ARIA attrs stay fallthrough; camel-casing would redeclare them as props.
      'vue/prop-name-casing': [
        'warn',
        'camelCase',
        { ignoreProps: ['/^aria-/'] },
      ],
      // Replaced by the generic-SFC-aware copy defined at the top of this file.
      '@typescript-eslint/no-unnecessary-type-arguments': 'off',
      'ghostvue/no-unnecessary-type-arguments': 'error',
    },
  },
  {
    // The Nuxt fixture relies on auto-imports whose declarations Nuxt generates
    // into `.nuxt/` during `pnpm test:nuxt`, which then type-checks the app
    // with vue-tsc. Static lint runs before any Nuxt build, so type-aware rules
    // and `no-undef` cannot see those globals here.
    files: ['apps/nuxt-fixture/**/*.{ts,vue}'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        projectService: false,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      ...tseslint.configs.disableTypeChecked.rules,
      // The generic-SFC-aware copy needs type information too.
      'ghostvue/no-unnecessary-type-arguments': 'off',
      'no-undef': 'off',
    },
  },
)
