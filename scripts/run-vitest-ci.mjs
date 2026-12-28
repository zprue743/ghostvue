#!/usr/bin/env node
import { execPackageManagerSync } from './lib/package-manager.js'

const [mode, ...extraArgs] = process.argv.slice(2)

if (
  mode !== 'integration-heavy' &&
  mode !== 'unit-exclude' &&
  mode !== 'build-exclude'
) {
  throw new Error(
    'Usage: node scripts/run-vitest-ci.mjs <integration-heavy|unit-exclude|build-exclude> [...vitestArgs]',
  )
}

// Projects from vitest.config.ts. Vitest ignores `--exclude` with projects.
const selectedProjects = {
  'integration-heavy': ['heavy'],
  'unit-exclude': ['dom', 'process'],
  'build-exclude': ['dom', 'process', 'heavy'],
}[mode]
const selectionArgs = selectedProjects.flatMap((name) => ['--project', name])

try {
  execPackageManagerSync(
    'pnpm',
    ['exec', 'vitest', 'run', ...extraArgs, ...selectionArgs],
    { stdio: 'inherit' },
  )
} catch (error) {
  if (
    error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof error.status === 'number'
  ) {
    process.exit(error.status)
  }
  throw error
}
