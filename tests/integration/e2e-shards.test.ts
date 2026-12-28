/** @vitest-environment node */

import { spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_TEST_MS,
  buildTimingTable,
  buildUnits,
  collectReportTests,
  formatTestList,
  isDocsScopedSpec,
  measureTimingDrift,
  parseShardArg,
  planShards,
  unitKey,
  type ListedTest,
} from '../../scripts/lib/e2e-shards.js'

function listed(project: string, file: string, count: number): ListedTest[] {
  return Array.from({ length: count }, () => ({ project, file }))
}

function report(
  specs: {
    project: string
    file: string
    status?: string
    durations?: number[]
  }[],
): unknown {
  return {
    suites: [
      {
        title: 'root',
        specs: [],
        suites: specs.map((spec) => ({
          file: spec.file,
          specs: [
            {
              file: spec.file,
              tests: [
                {
                  projectName: spec.project,
                  status: spec.status,
                  results: (spec.durations ?? []).map((duration) => ({
                    duration,
                  })),
                },
              ],
            },
          ],
        })),
      },
    ],
  }
}

describe('e2e shard planning', () => {
  it('parses Playwright-style shard arguments and rejects invalid ones', () => {
    expect(parseShardArg('2/3')).toEqual({ current: 2, total: 3 })
    for (const value of ['0/3', '4/3', '1/0', '1', 'a/b', '1/3/4']) {
      expect(() => parseShardArg(value), value).toThrow(/--shard/)
    }
  })

  it('collects nested report tests and costs every retry attempt', () => {
    const tests = collectReportTests(
      report([
        {
          project: 'chromium-e2e',
          file: 'a.spec.ts',
          status: 'flaky',
          durations: [30_000, 2_000],
        },
      ]),
    )
    expect(tests).toEqual([
      {
        project: 'chromium-e2e',
        file: 'a.spec.ts',
        durationMs: 32_000,
        status: 'flaky',
      },
    ])
  })

  it('builds timings from passing tests and falls back to failures only when nothing passed', () => {
    const table = buildTimingTable(
      report([
        {
          project: 'p',
          file: 'a.spec.ts',
          status: 'expected',
          durations: [1000],
        },
        {
          project: 'p',
          file: 'a.spec.ts',
          status: 'expected',
          durations: [3000],
        },
        // A failing screenshot waits out its assertion timeout; ignore it.
        {
          project: 'p',
          file: 'a.spec.ts',
          status: 'unexpected',
          durations: [9000],
        },
        {
          project: 'p',
          file: 'b.spec.ts',
          status: 'unexpected',
          durations: [5000],
        },
      ]),
    )
    expect(table).toEqual({
      [unitKey('p', 'a.spec.ts')]: 2000,
      [unitKey('p', 'b.spec.ts')]: 5000,
    })
  })

  it('costs unknown units at the project median, or the default without any timings', () => {
    const units = buildUnits(
      [
        ...listed('p', 'known.spec.ts', 2),
        ...listed('p', 'new.spec.ts', 3),
        ...listed('other', 'x.spec.ts', 1),
      ],
      {
        [unitKey('p', 'known.spec.ts')]: 100,
        [unitKey('p', 'gone-1.spec.ts')]: 300,
        [unitKey('p', 'gone-2.spec.ts')]: 500,
      },
    )
    const cost = Object.fromEntries(units.map((u) => [u.key, u.estimatedMs]))
    expect(cost).toEqual({
      [unitKey('p', 'known.spec.ts')]: 200,
      [unitKey('p', 'new.spec.ts')]: 900,
      [unitKey('other', 'x.spec.ts')]: DEFAULT_TEST_MS,
    })
  })

  it('balances heavy and light units by duration rather than test count', () => {
    // Many cheap screenshot tests and a few heavy flows: an equal-count split
    // would put all the heavy work on one shard.
    const tests = [
      ...listed('chromium', 'visual.spec.ts', 400),
      ...listed('e2e', 'heavy-a.spec.ts', 10),
      ...listed('e2e', 'heavy-b.spec.ts', 10),
    ]
    const timings = {
      [unitKey('chromium', 'visual.spec.ts')]: 100,
      [unitKey('e2e', 'heavy-a.spec.ts')]: 4000,
      [unitKey('e2e', 'heavy-b.spec.ts')]: 4000,
    }
    const shards = planShards(buildUnits(tests, timings), 3)
    expect(shards.map((shard) => shard.estimatedMs)).toEqual([
      40_000, 40_000, 40_000,
    ])
    expect(shards.map((shard) => shard.tests).sort((a, b) => a - b)).toEqual([
      10, 10, 400,
    ])
  })

  it('assigns every unit to exactly one shard, deterministically', () => {
    const tests = Array.from({ length: 40 }, (_, index) =>
      listed(
        index % 2 ? 'a' : 'b',
        `f${String(index)}.spec.ts`,
        (index % 5) + 1,
      ),
    ).flat()
    const timings = Object.fromEntries(
      Array.from({ length: 40 }, (_, index) => [
        unitKey(index % 2 ? 'a' : 'b', `f${String(index)}.spec.ts`),
        ((index * 37) % 11) * 100 + 50,
      ]),
    )
    const units = buildUnits(tests, timings)
    const first = planShards(units, 3)
    // Input order must not change the plan: every matrix job computes it.
    const second = planShards([...units].reverse(), 3)
    expect(second).toEqual(first)

    const assigned = first.flatMap((shard) => shard.units.map((u) => u.key))
    expect(assigned.sort()).toEqual(units.map((u) => u.key).sort())
    expect(first.reduce((sum, shard) => sum + shard.tests, 0)).toBe(
      tests.length,
    )
  })

  it('leaves extra shards empty instead of failing when units run out', () => {
    const shards = planShards(buildUnits(listed('p', 'a.spec.ts', 2), {}), 3)
    expect(shards.map((shard) => shard.units.length)).toEqual([1, 0, 0])
    const [, empty] = shards
    if (!empty) throw new Error('Expected a second shard')
    expect(formatTestList(empty)).toBe('')
    expect(() => planShards([], 0)).toThrow(/positive integer/)
  })

  it('renders Playwright --test-list lines that select a project file', () => {
    const [shard] = planShards(
      buildUnits(
        [
          ...listed('chromium-e2e', 'b.spec.ts', 1),
          ...listed('chromium', 'a.spec.ts', 1),
        ],
        {},
      ),
      1,
    )
    if (!shard) throw new Error('Expected one shard')
    expect(formatTestList(shard)).toBe(
      '[chromium-e2e] › b.spec.ts\n[chromium] › a.spec.ts\n',
    )
  })

  it('has a committed timing table keyed by project and spec file', () => {
    const table = JSON.parse(
      readFileSync(
        resolve(process.cwd(), 'scripts/e2e-shard-timings.json'),
        'utf8',
      ),
    ) as Record<string, unknown>
    const keys = Object.keys(table)
    expect(keys.length).toBeGreaterThan(0)
    for (const key of keys) {
      expect(key).toMatch(/^\[[\w-]+\] › [\w./-]+\.spec\.ts$/)
      expect(table[key]).toBeTypeOf('number')
    }
  })
})

describe('timing drift', () => {
  const options = { total: 2, projects: ['chromium-e2e'] }
  function run(durations: Record<string, number>, project = 'chromium-e2e') {
    return report(
      Object.entries(durations).map(([file, duration]) => ({
        project,
        file,
        status: 'expected',
        durations: [duration],
      })),
    )
  }
  const timings = {
    [unitKey('chromium-e2e', 'a.spec.ts')]: 1000,
    [unitKey('chromium-e2e', 'b.spec.ts')]: 1000,
  }

  it('accepts a table that still matches the run', () => {
    expect(
      measureTimingDrift(
        run({ 'a.spec.ts': 1050, 'b.spec.ts': 1000 }),
        timings,
        options,
      ),
    ).toMatchObject({
      units: 2,
      unmatched: [],
      unmatchedShare: 0,
      stale: [],
      drifted: false,
    })
  })

  it('flags shards whose measured time moved apart', () => {
    const drift = measureTimingDrift(
      run({ 'a.spec.ts': 4000, 'b.spec.ts': 1000 }),
      timings,
      options,
    )
    expect(drift.shards.map((shard) => shard.measuredMs).sort()).toEqual([
      1000, 4000,
    ])
    expect(drift.spread).toBe(0.75)
    expect(drift.drifted).toBe(true)
  })

  it('does not flag the gap that runner speed alone causes', () => {
    // The largest gap in 30 full runs with a current table was 37%.
    const drift = measureTimingDrift(
      run({ 'a.spec.ts': 1000, 'b.spec.ts': 630 }),
      timings,
      options,
    )
    expect(drift.spread).toBeCloseTo(0.37)
    expect(drift.drifted).toBe(false)
  })

  it('reports units without a timing by measured share, and timings without a unit', () => {
    const drift = measureTimingDrift(
      run({ 'a.spec.ts': 1000, 'new.spec.ts': 3000 }),
      timings,
      options,
    )
    expect(drift.unmatched).toEqual([
      { key: unitKey('chromium-e2e', 'new.spec.ts'), measuredMs: 3000 },
    ])
    expect(drift.unmatchedShare).toBe(0.75)
    expect(drift.stale).toEqual([unitKey('chromium-e2e', 'b.spec.ts')])
    expect(drift.drifted).toBe(true)
  })

  it('ignores projects that are not sharded, and an empty report', () => {
    for (const other of [run({ 'a.spec.ts': 9000 }, 'webkit-e2e'), run({})]) {
      expect(measureTimingDrift(other, timings, options)).toMatchObject({
        units: 0,
        unmatchedShare: 0,
        spread: 0,
        drifted: false,
      })
    }
  })

  it('averages several reports into one table', () => {
    expect(
      buildTimingTable(run({ 'a.spec.ts': 1000 }), run({ 'a.spec.ts': 2000 })),
    ).toEqual({ [unitKey('chromium-e2e', 'a.spec.ts')]: 1500 })
  })

  it('prints a summary, and the refreshed table only when it drifted', () => {
    const directory = mkdtempSync(join(tmpdir(), 'ghostvue-shard-drift-'))
    try {
      const path = join(directory, 'results.json')
      writeFileSync(path, JSON.stringify(run({ 'brand-new.spec.ts': 60_000 })))
      const result = spawnSync(
        process.execPath,
        ['scripts/e2e-shard-plan.mjs', `--drift=${path}`, '--shards=4'],
        { encoding: 'utf8' },
      )
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('| 1 | ')
      expect(result.stdout).toContain(
        '- No timing: [chromium-e2e] › brand-new.spec.ts (60s)',
      )
      expect(result.stderr).toContain('::warning title=')
      expect(result.stderr).toContain(
        '"[chromium-e2e] › brand-new.spec.ts": 60000',
      )
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
})

describe('isDocsScopedSpec', () => {
  it('keeps docs and example specs by name', () => {
    expect(isDocsScopedSpec('tests/e2e/docs-showcases.spec.ts', '')).toBe(true)
    expect(isDocsScopedSpec('tests/e2e/examples.spec.ts', '')).toBe(true)
    expect(isDocsScopedSpec('tests/e2e/examples-visual.spec.ts', '')).toBe(true)
  })

  it('adds other specs that open a docs page', () => {
    expect(
      isDocsScopedSpec(
        'tests/e2e/ghost-tags-input.spec.ts',
        "test('docs', async ({ page, docsUrl }) => {})",
      ),
    ).toBe(true)
    expect(
      isDocsScopedSpec(
        'tests/e2e/ghost-scroll-area.spec.ts',
        "await startStaticServer('apps/docs/.vitepress/dist')",
      ),
    ).toBe(true)
    expect(
      isDocsScopedSpec(
        'tests/e2e/ghost-tabs.spec.ts',
        "import { docsTest } from '../support/docs'",
      ),
    ).toBe(true)
  })

  it('leaves playground-only component specs out', () => {
    expect(
      isDocsScopedSpec(
        'tests/e2e/ghost-tabs.spec.ts',
        "await page.goto('/?example=tabs')",
      ),
    ).toBe(false)
    // A docs- prefix in a directory name is not a docs spec.
    expect(isDocsScopedSpec('tests/docs-e2e/ghost-tabs.spec.ts', '')).toBe(
      false,
    )
  })

  it('selects the billing showcase check that a docs-only PR broke (PR 740)', () => {
    const dir = resolve(process.cwd(), 'tests/e2e')
    const selected = readdirSync(dir)
      .filter((name) => name.endsWith('.spec.ts'))
      .filter((name) =>
        isDocsScopedSpec(name, readFileSync(resolve(dir, name), 'utf8')),
      )
    expect(selected).toContain('ghost-segmented-control.spec.ts')
    expect(selected).toContain('docs-showcases.spec.ts')
  })
})
