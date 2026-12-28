#!/usr/bin/env node
import {
  docsCheckTestFiles,
  heavyIntegrationTestFiles,
} from './ci-heavy-integration-tests.mjs'

const mode = process.argv[2]
if (mode === 'integration-heavy') {
  process.stdout.write(heavyIntegrationTestFiles.join(' '))
  process.exit(0)
}
if (mode === 'docs-check') {
  process.stdout.write(docsCheckTestFiles.join(' '))
  process.exit(0)
}
if (mode === 'unit-exclude') {
  // Projects from vitest.config.ts. Vitest ignores `--exclude` with projects.
  process.stdout.write('--project dom --project process')
  process.exit(0)
}

throw new Error(
  `Usage: node scripts/vitest-ci-args.mjs <integration-heavy|docs-check|unit-exclude>`,
)
