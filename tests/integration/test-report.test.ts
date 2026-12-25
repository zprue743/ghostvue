/** @vitest-environment node */

import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { docsCheckTestFiles } from '../../scripts/ci-heavy-integration-tests.mjs'
import {
  missingPlaywrightSpecs,
  missingVitestFiles,
} from '../../scripts/lib/test-report.js'

function vitestReport(root: string, files: Record<string, string[]>) {
  return {
    testResults: Object.entries(files).map(([file, statuses]) => ({
      name: `${root}/${file}`,
      status: 'passed',
      assertionResults: statuses.map((status) => ({ status })),
    })),
  }
}

function playwrightReport(tests: [string, string, string][]) {
  return {
    suites: tests.map(([project, file, status]) => ({
      specs: [{ file, tests: [{ projectName: project, status, results: [] }] }],
    })),
  }
}

describe('missingVitestFiles', () => {
  it('accepts files with a passing test', () => {
    expect(
      missingVitestFiles({
        root: '/repo',
        expected: ['a.test.ts'],
        report: vitestReport('/repo', { 'a.test.ts': ['skipped', 'passed'] }),
      }),
    ).toEqual([])
  })

  it('reports moved, empty and fully skipped files', () => {
    expect(
      missingVitestFiles({
        root: '/repo',
        expected: ['moved.test.ts', 'empty.test.ts', 'skipped.test.ts'],
        report: vitestReport('/repo', {
          'elsewhere/moved.test.ts': ['passed'],
          'empty.test.ts': [],
          'skipped.test.ts': ['skipped', 'todo'],
        }),
      }),
    ).toEqual(['moved.test.ts', 'empty.test.ts', 'skipped.test.ts'])
  })
})

describe('missingPlaywrightSpecs', () => {
  const specs = [
    { file: 'button.spec.ts', source: "test('works', () => {})" },
    { file: 'tabs.spec.ts', source: "test('arrows @cross-browser', () => {})" },
    { file: 'docs-landing.spec.ts', source: '' },
  ]
  const full = playwrightReport([
    ['chromium', 'button.spec.ts', 'expected'],
    ['chromium-e2e', 'tabs.spec.ts', 'flaky'],
    ['firefox-e2e', 'tabs.spec.ts', 'expected'],
    ['webkit-e2e', 'tabs.spec.ts', 'expected'],
    ['chromium-e2e', 'docs-landing.spec.ts', 'expected'],
  ])

  it('accepts a complete full run', () => {
    expect(
      missingPlaywrightSpecs({
        specs,
        report: full,
        docsScope: false,
        crossBrowser: true,
      }),
    ).toEqual([])
  })

  it('reports specs that were dropped, skipped or missing from one browser', () => {
    expect(
      missingPlaywrightSpecs({
        specs,
        report: playwrightReport([
          ['chromium-e2e', 'button.spec.ts', 'skipped'],
          ['chromium-e2e', 'tabs.spec.ts', 'expected'],
          ['firefox-e2e', 'tabs.spec.ts', 'expected'],
          ['webkit-e2e', 'tabs.spec.ts', 'skipped'],
        ]),
        docsScope: false,
        crossBrowser: true,
      }),
    ).toEqual([
      'button.spec.ts (chromium)',
      'tabs.spec.ts (webkit-e2e)',
      'docs-landing.spec.ts (chromium)',
    ])
  })

  it('expects only docs specs from a docs-scoped run', () => {
    const report = playwrightReport([
      ['chromium-e2e', 'docs-landing.spec.ts', 'expected'],
    ])
    const scope = { specs, docsScope: true, crossBrowser: false }
    expect(missingPlaywrightSpecs({ ...scope, report })).toEqual([])
    expect(
      missingPlaywrightSpecs({ ...scope, report: playwrightReport([]) }),
    ).toEqual(['docs-landing.spec.ts (chromium)'])
  })
})

describe('check-test-report CLI', () => {
  let directory: string | undefined

  afterEach(() => {
    if (directory) rmSync(directory, { recursive: true, force: true })
  })

  function run(files: Record<string, string[]>) {
    directory = mkdtempSync(join(tmpdir(), 'ghostvue-test-report-'))
    const path = join(directory, 'results.json')
    writeFileSync(path, JSON.stringify(vitestReport(process.cwd(), files)))
    return spawnSync(
      process.execPath,
      ['scripts/check-test-report.mjs', 'vitest', path, '--docs-check'],
      { encoding: 'utf8' },
    )
  }

  it('fails and names a docs test file that ran nothing', () => {
    const [skipped = '', ...rest] = docsCheckTestFiles
    const passing = Object.fromEntries(rest.map((file) => [file, ['passed']]))
    const result = run({ ...passing, [skipped]: ['skipped'] })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(skipped)

    expect(run({ ...passing, [skipped]: ['passed'] }).status).toBe(0)
  })
})
