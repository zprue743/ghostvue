/** @vitest-environment node */

/**
 * Proves that a change to a protected input still runs the CI job that checks
 * it, and that the job's result decides a required check.
 *
 * A path-scoped pull request runs a reduced suite. `verify` and `browser` are
 * the required checks, so each case below classifies a diff, evaluates the
 * `if:` of every job in ci.yml, and runs the shell of the two required jobs
 * with the resulting job results.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  ciBuildCoveredIntegrationTestFiles,
  heavyIntegrationTestFiles,
} from '../../scripts/ci-heavy-integration-tests.mjs'
import { classifyChangedPaths } from '../../scripts/lib/ci-changed-paths.js'
import { jobBlock, jobSteps } from './workflow-text'

const root = process.cwd()
const workflow = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8')
const { scripts } = JSON.parse(
  readFileSync(resolve(root, 'package.json'), 'utf8'),
) as { scripts: Record<string, string> }

type JobResult = 'success' | 'failure' | 'cancelled' | 'skipped'

const REQUIRED_CHECKS = ['verify', 'browser'] as const
type RequiredCheck = (typeof REQUIRED_CHECKS)[number]

const jobIds = [
  ...workflow
    .slice(workflow.indexOf('\njobs:\n'))
    .matchAll(/^ {2}([\w-]+):$/gmu),
].map((match) => match[1] ?? '')

function jobNeeds(job: string): string[] {
  const needs = /^ {4}needs:\s*(?:\[([^\]]+)\]|(\S+))/mu.exec(
    jobBlock(workflow, job),
  )
  return (needs?.[1] ?? needs?.[2] ?? '')
    .split(',')
    .map((need) => need.trim())
    .filter(Boolean)
}

/** The parts of the Actions `needs` context that ci.yml reads. */
interface Needs {
  outputs: Record<string, string>
  results: Record<string, JobResult>
}

function expand(text: string, { outputs, results }: Needs): string {
  return text
    .replace(
      /needs\.changes\.outputs\.(\w+)/gu,
      (_, name: string) => `'${outputs[name] ?? ''}'`,
    )
    .replace(
      /needs\.([\w-]+)\.result/gu,
      (_, job: string) => `'${results[job] ?? ''}'`,
    )
}

/** Evaluates `&&` conditions of quoted `==` / `!=` comparisons. */
function evaluate(condition: string, needs: Needs): boolean {
  return expand(condition, needs)
    .split('&&')
    .map((term) => term.trim())
    .every((term) => {
      if (term === 'success()') return true
      const comparison = /^'([^']*)' (==|!=) '([^']*)'$/u.exec(term)
      // Fail on syntax this reader doesn't know instead of guessing.
      if (!comparison) throw new Error(`Unsupported condition: ${term}`)
      const equal = comparison[1] === comparison[3]
      return comparison[2] === '==' ? equal : !equal
    })
}

interface Change {
  files: string[]
  event?: string
  content?: string
}

function classify({ files, event = 'pull_request', content }: Change) {
  const read = (file: string) =>
    content ??
    (existsSync(resolve(root, file))
      ? readFileSync(resolve(root, file), 'utf8')
      : '')
  const result = classifyChangedPaths({
    eventName: event,
    files,
    readAtBase: read,
    readAtHead: read,
  })
  const outputs = {
    skip_heavy: String(result.skipHeavy),
    run_nuxt: String(result.runNuxt),
    run_cross_browser: String(result.runCrossBrowser),
    run_node24: String(result.runNode24),
    run_full_scaffold: String(result.runFullScaffold),
    e2e_scope: result.e2eScope,
  }
  return { ...result, outputs }
}

/** Each job's result when every selected job passes. */
function passingRun(change: Change): Needs {
  const { outputs } = classify(change)
  const results: Record<string, JobResult> = { changes: 'success' }
  for (const job of jobIds) {
    const condition = /^ {4}if: (success\(\).*)$/mu.exec(
      jobBlock(workflow, job),
    )?.[1]
    if (!condition) continue
    results[job] = evaluate(condition, { outputs, results })
      ? 'success'
      : 'skipped'
  }
  return { outputs, results }
}

/** Runs the result checks a required job makes before it checks out code. */
function requiredCheckPasses(check: RequiredCheck, needs: Needs): boolean {
  const steps = jobSteps(jobBlock(workflow, check))
  const gates = steps.slice(
    0,
    steps.findIndex((step) => step.includes('uses: ')),
  )
  expect(gates.length).toBeGreaterThan(0)
  return gates.every((step) => {
    const condition = /^ {8}if: (.*)$/mu.exec(step)?.[1]
    if (condition && !evaluate(condition, needs)) return true
    const inline = /^ {8}run: (?!\|)(.*)$/mu.exec(step)?.[1]
    const script =
      inline ?? step.slice(step.indexOf('run: |') + 'run: |'.length)
    const shell = script.replace(/\$\{\{ (.*?) \}\}/gu, (_, value: string) =>
      expand(value, needs).slice(1, -1),
    )
    return spawnSync('bash', ['-e', '-c', shell]).status === 0
  })
}

function requiredChecksPass(needs: Needs): boolean {
  return REQUIRED_CHECKS.every((check) => requiredCheckPasses(check, needs))
}

/** The pnpm scripts a job runs, including the ones those scripts call. */
function jobScripts(job: string): Set<string> {
  const found = new Set<string>()
  const visit = (text: string) => {
    for (const [, name = ''] of text.matchAll(/pnpm (?:run )?([\w:-]+)/gu)) {
      if (!(name in scripts) || found.has(name)) continue
      found.add(name)
      visit(scripts[name] ?? '')
    }
    // `pnpm run "/^static:/"` runs every script with a matching name at once.
    for (const [, pattern = ''] of text.matchAll(/pnpm run "\/(.+?)\/"/gu)) {
      const names = Object.keys(scripts).filter((name) =>
        new RegExp(pattern, 'u').test(name),
      )
      visit(names.map((name) => `pnpm ${name}`).join('\n'))
    }
  }
  visit(jobBlock(workflow, job))
  return found
}

const everyHeavyJob = [
  'verify-static',
  'verify-unit',
  'verify-integration',
  'verify-build',
  'build-browser-hosts',
  'browser-shard',
]

/**
 * `jobs` are the owners that must run for the change. `scripts` names the
 * check inside a job, so moving it elsewhere fails here too.
 */
const protections: {
  input: string
  change: Change
  jobs: string[]
  scripts?: Record<string, string[]>
  e2eScope?: 'docs' | 'full'
}[] = [
  {
    input: 'component behavior',
    change: { files: ['packages/vue/src/components/button/GhostButton.vue'] },
    jobs: [...everyHeavyJob, 'browser-cross', 'nuxt-fixture'],
    e2eScope: 'full',
  },
  {
    input: 'theme CSS',
    change: { files: ['packages/themes/src/components/ghost-button.css'] },
    jobs: [...everyHeavyJob, 'browser-cross', 'nuxt-fixture'],
    scripts: { verify: ['contrast'] },
    e2eScope: 'full',
  },
  {
    // Component specs mount examples in the playground, in every browser.
    input: 'an example and its scoped CSS',
    change: { files: ['examples/button/themed.vue'] },
    jobs: [...everyHeavyJob, 'browser-cross'],
    e2eScope: 'full',
  },
  {
    input: 'docs site code and CSS',
    change: { files: ['apps/docs/.vitepress/theme/custom.css'] },
    jobs: [...everyHeavyJob, 'browser-cross'],
    scripts: { 'build-browser-hosts': ['docs:links'] },
    e2eScope: 'docs',
  },
  {
    input: 'a docs page with live examples',
    change: { files: ['docs/components/button.md'] },
    jobs: everyHeavyJob,
    scripts: { 'verify-static': ['docs:api'] },
    e2eScope: 'docs',
  },
  {
    input: 'a prose docs page',
    change: { files: ['docs/philosophy.md'], content: '# Prose\n' },
    jobs: ['docs-check'],
  },
  {
    input: 'the agent guide consumers copy from',
    change: { files: ['docs/tooling/ai-agents.md'], content: '# Prose\n' },
    jobs: everyHeavyJob,
    scripts: { 'verify-build': ['agents-guide'] },
  },
  {
    input: 'the packed consumer apps',
    change: { files: ['tests/fixtures/consumer-packed/vite-app/src/App.vue'] },
    jobs: everyHeavyJob,
    scripts: {
      'verify-build': ['consumer:packed', 'published-exports', 'exports:check'],
    },
  },
  {
    input: 'the MCP package and its compact assets',
    change: { files: ['packages/mcp/src/index.ts'] },
    jobs: everyHeavyJob,
    scripts: { 'verify-build': ['mcp:packed'] },
  },
  {
    input: 'component manifests',
    change: { files: ['packages/vue/manifests/ghost-button.manifest.json'] },
    jobs: everyHeavyJob,
    scripts: {
      'verify-static': ['manifests', 'specs:check', 'keyboard-evidence'],
    },
  },
  {
    input: 'bundle budgets',
    change: { files: ['scripts/bundle-size-budgets/button.json'] },
    jobs: everyHeavyJob,
    scripts: { 'verify-build': ['size'] },
  },
  {
    input: 'the Nuxt module',
    change: { files: ['packages/nuxt/src/module.ts'] },
    jobs: [...everyHeavyJob, 'nuxt-fixture'],
    scripts: { 'nuxt-fixture': ['test:nuxt'] },
  },
  {
    input: 'the Nuxt fixture app',
    change: { files: ['apps/nuxt-fixture/app/app.vue'] },
    jobs: ['nuxt-fixture'],
  },
  {
    input: 'the Nuxt browser spec',
    change: { files: ['tests/nuxt/nuxt-fixture.spec.ts'] },
    jobs: ['nuxt-fixture'],
  },
  {
    input: 'a benchmark',
    change: { files: ['tests/bench/board-model.bench.ts'] },
    jobs: everyHeavyJob,
    scripts: { 'verify-static': ['typecheck:root', 'lint'] },
  },
  {
    input: 'a docs spec that also runs in Firefox and WebKit',
    change: { files: ['tests/e2e/docs-showcases.spec.ts'] },
    jobs: ['browser-shard', 'browser-cross'],
    e2eScope: 'docs',
  },
  {
    input: 'the component scaffold',
    change: { files: ['scripts/lib/new-component.js'] },
    jobs: [...everyHeavyJob, 'verify-scaffold'],
  },
  {
    input: 'the lockfile',
    change: { files: ['pnpm-lock.yaml'] },
    jobs: [
      ...everyHeavyJob,
      'browser-cross',
      'nuxt-fixture',
      'verify-unit-node24',
    ],
  },
  {
    input: 'a path no rule knows',
    change: { files: ['somewhere/new.txt'] },
    jobs: everyHeavyJob,
    e2eScope: 'full',
  },
]

describe('required CI checks', () => {
  it.each(protections)(
    'runs and requires the checks for $input',
    ({ change, jobs, scripts: owned = {}, e2eScope }) => {
      const run = passingRun(change)
      expect(requiredChecksPass(run)).toBe(true)
      if (e2eScope) expect(classify(change).e2eScope).toBe(e2eScope)

      for (const job of jobs) {
        expect(run.results[job], job).toBe('success')
        for (const result of ['failure', 'cancelled', 'skipped'] as const) {
          const needs = { ...run, results: { ...run.results, [job]: result } }
          expect(requiredChecksPass(needs), `${job}: ${result}`).toBe(false)
        }
      }
      for (const [job, names] of Object.entries(owned)) {
        expect([...jobScripts(job)], job).toEqual(expect.arrayContaining(names))
      }
    },
  )

  it('keeps the prose fast path to the docs check', () => {
    const { results } = passingRun({
      files: ['docs/philosophy.md', 'AGENTS.md'],
      content: '# Prose\n',
    })
    const ran = Object.keys(results).filter((job) => results[job] === 'success')
    expect(ran.sort()).toEqual(['changes', 'docs-check'])
  })

  it.each(['push', 'merge_group', 'schedule'])(
    'runs every partition on %s, even for a prose change',
    (event) => {
      const run = passingRun({
        event,
        files: event === 'schedule' ? [] : ['docs/philosophy.md'],
        content: '# Prose\n',
      })
      const skipped = Object.keys(run.results).filter(
        (job) => run.results[job] === 'skipped',
      )
      // The full scaffold run is weekly; docs-check only covers the fast path.
      expect(skipped.sort()).toEqual(
        event === 'schedule'
          ? ['docs-check']
          : ['docs-check', 'verify-scaffold'],
      )
      expect(classify({ event, files: [] }).e2eScope).toBe('full')
      expect(requiredChecksPass(run)).toBe(true)
    },
  )

  it('fails both required checks when the diff was not classified', () => {
    const run = passingRun({ files: ['docs/philosophy.md'] })
    for (const result of ['failure', 'cancelled', 'skipped'] as const) {
      const needs: Needs = {
        outputs: {},
        results: { ...run.results, changes: result },
      }
      for (const check of REQUIRED_CHECKS) {
        expect(requiredCheckPasses(check, needs), check).toBe(false)
      }
    }
  })

  it('feeds every job into a required check', () => {
    // It only posts a comment, so it must not decide a merge.
    const informational = ['bundle-size-comment']
    const gated = new Set<string>([
      ...REQUIRED_CHECKS,
      ...REQUIRED_CHECKS.flatMap(jobNeeds),
    ])
    expect(jobIds).toContain('verify-static')
    expect(jobIds.filter((job) => !gated.has(job))).toEqual(informational)
  })

  it('checks both merged reports for test files that ran nothing', () => {
    expect(jobBlock(workflow, 'docs-check')).toContain(
      'run: node scripts/check-test-report.mjs vitest .artifacts/vitest/results.json --docs-check',
    )
    expect(jobBlock(workflow, 'verify')).toContain(
      'run: node scripts/check-test-report.mjs vitest .artifacts/vitest/results.json\n',
    )
    const browser = jobBlock(workflow, 'browser')
    expect(browser).toContain(
      'run: node scripts/check-test-report.mjs playwright .artifacts/playwright/results.json',
    )
    expect(browser).toContain(
      'E2E_SCOPE: ${{ needs.changes.outputs.e2e_scope }}',
    )
    expect(browser).toContain(
      'RUN_CROSS_BROWSER: ${{ needs.changes.outputs.run_cross_browser }}',
    )
  })

  it('lists only existing files in the separate Vitest partitions', () => {
    // Vitest ignores a filter that matches nothing when another one matches,
    // so a moved file would silently change jobs.
    const listed = [
      ...heavyIntegrationTestFiles,
      ...ciBuildCoveredIntegrationTestFiles,
    ]
    expect(listed.filter((file) => !existsSync(resolve(root, file)))).toEqual(
      [],
    )
    expect(new Set(listed).size).toBe(listed.length)
  })
})
