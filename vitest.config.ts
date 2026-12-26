import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { normalizePath } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

import {
  coverageSourceDirectories,
  lineCoverageThreshold,
} from './scripts/coverage-policy.mjs'
import { directEntryImports } from './tests/direct-entry-imports.js'
import { SlowFirstSequencer } from './tests/slow-first-sequencer.js'

const deferCoverageThresholds = Boolean(
  process.env.VITEST_DEFER_COVERAGE_THRESHOLDS,
)

// Each fork has its own heap. Leave capacity for overlapping local runs. CI
// uses every core; Vitest alone would leave one free.
const localMaxWorkers = Math.max(
  1,
  Math.min(8, Math.floor(availableParallelism() / 2)),
)

export default defineConfig({
  // SFC tests need the same Vue compiler the package build uses.
  plugins: [vue(), directEntryImports()],
  server: {
    watch: {
      // Reports can contain entire workspace copies and large generated outputs.
      ignored: ['./reports', './coverage', './playwright-report'].map(
        (directory) =>
          normalizePath(fileURLToPath(new URL(directory, import.meta.url))),
      ),
    },
  },
  resolve: {
    // Package exports point at dist, which `pnpm test` does not build.
    alias: [
      {
        find: /^@ghostvue\/core\/([\w-]+)$/,
        replacement: fileURLToPath(
          new URL('./packages/core/src/$1.ts', import.meta.url),
        ),
      },
      {
        find: '@ghostvue/vue',
        replacement: fileURLToPath(
          new URL('./packages/vue/src/index.ts', import.meta.url),
        ),
      },
      // Opt-in recipes imported by examples resolve to their source file,
      // as copy-css.mjs publishes `src/ghost-<slug>.css`.
      {
        find: /^@ghostvue\/themes\/recipes\/([\w-]+)\.css$/,
        replacement: fileURLToPath(
          new URL('./packages/themes/src/ghost-$1.css', import.meta.url),
        ),
      },
      // Palettes that an example offers, built from the tokens into `generated/`.
      {
        find: /^@ghostvue\/themes\/(calm|vibrant|mono)\.css$/,
        replacement: fileURLToPath(
          new URL('./packages/themes/src/generated/$1.css', import.meta.url),
        ),
      },
      // Docs theme SFCs import the themed recipes by package name; exact match
      // so CSS subpaths (`@ghostvue/themes/default.css`) are not rewritten.
      {
        find: /^@ghostvue\/themes$/,
        replacement: fileURLToPath(
          new URL('./packages/themes/src/index.ts', import.meta.url),
        ),
      },
    ],
  },
  test: {
    maxWorkers: process.env.CI ? availableParallelism() : localMaxWorkers,
    environment: 'jsdom',
    // Tests that read the whole repository take seconds on a shared CI runner,
    // and more with every component. The 5 s default failed them at random.
    testTimeout: process.env.CI ? 30_000 : 5000,
    sequence: { sequencer: SlowFirstSequencer },
    include: ['packages/**/*.test.ts', 'tests/integration/**/*.test.{ts,mjs}'],
    exclude: [...configDefaults.exclude, '**/fixtures/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary', 'lcovonly'],
      reportOnFailure: true,
      // Measure publishable package sources (including Node-side theme compilers
      // in packages/themes/scripts/lib); CLI entry scripts (.mjs), generated
      // token outputs, build artifacts, and type-test fixtures are not unit targets.
      include: ['packages/**/*.{ts,js,vue}'],
      exclude: [
        '**/dist/**',
        '**/generated/**',
        '**/fixtures/**',
        '**/type-tests/**',
        '**/vite.config.*',
        '**/*.d.ts',
        '**/*.test.ts',
        '**/*.spec.ts',
        '**/.registries/**',
        '**/.declaration-build/**',
        '**/.cache/**',
      ],
      // Sharded CI runs merge coverage in the required `verify` job; defer gates there.
      thresholds: deferCoverageThresholds
        ? undefined
        : {
            lines: lineCoverageThreshold,
            ...Object.fromEntries(
              coverageSourceDirectories.map((directory) => [
                `${directory}/**`,
                { lines: lineCoverageThreshold },
              ]),
            ),
          },
    },
  },
})
