#!/usr/bin/env node
/**
 * Fails when a test file that this CI run selected has no passing test in the
 * merged report, for example after a move out of the test globs or when every
 * test in it is skipped.
 *
 *   node scripts/check-test-report.mjs vitest <report.json> [--docs-check]
 *   node scripts/check-test-report.mjs playwright <report.json>
 *
 * Run it after the jobs it covers have passed. `playwright` reads the job
 * selection from E2E_SCOPE and RUN_CROSS_BROWSER (the `changes` job outputs).
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'

import {
  ciBuildCoveredIntegrationTestFiles,
  docsCheckTestFiles,
} from './ci-heavy-integration-tests.mjs'
import {
  missingPlaywrightSpecs,
  missingVitestFiles,
} from './lib/test-report.js'

const [runner, reportPath, ...flags] = process.argv.slice(2)
if ((runner !== 'vitest' && runner !== 'playwright') || !reportPath) {
  throw new Error(
    'Usage: node scripts/check-test-report.mjs <vitest|playwright> <report.json> [--docs-check]',
  )
}
const report = JSON.parse(readFileSync(reportPath, 'utf8'))

/** Every tracked Vitest file, except the wrappers `verify-build` covers. */
function trackedVitestFiles() {
  return execFileSync('git', ['ls-files', '*.test.ts', '*.test.mjs'], {
    encoding: 'utf8',
  })
    .split('\n')
    .filter(
      (file) =>
        file !== '' &&
        !file.includes('/fixtures/') &&
        !ciBuildCoveredIntegrationTestFiles.includes(file),
    )
}

/** @type {string[]} */
let missing
if (runner === 'vitest') {
  const expected = flags.includes('--docs-check')
    ? docsCheckTestFiles
    : trackedVitestFiles()
  missing = missingVitestFiles({ expected, report, root: process.cwd() })
} else {
  const specs = readdirSync('tests/e2e', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.spec.ts'))
    .map((file) => ({
      file: file.replaceAll('\\', '/'),
      source: readFileSync(`tests/e2e/${file}`, 'utf8'),
    }))
  missing = missingPlaywrightSpecs({
    specs,
    report,
    // Only an exact `docs` narrows the check, so a missing value can't.
    docsScope: process.env.E2E_SCOPE === 'docs',
    crossBrowser: process.env.RUN_CROSS_BROWSER !== 'false',
  })
}

if (missing.length > 0) {
  console.error(
    `${missing.length} test file(s) reported no passing test in this run. ` +
      'A file outside the test globs or with every test skipped checks nothing:\n' +
      missing.map((file) => `  - ${file}`).join('\n'),
  )
  process.exit(1)
}
console.log(`Every selected ${runner} test file reported a passing test.`)
