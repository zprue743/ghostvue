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
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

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
  outputs: Record<string, Record<string, string>>
  results: Record<string, JobResult>
}

function expand(text: string, { outputs, results }: Needs): string {
  return text
    .replace(
      /needs\.([\w-]+)\.outputs\.(\w+)/gu,
      (_, job: string, name: string) => `'${outputs[job]?.[name] ?? ''}'`,
    )
    .replace(
      /needs\.([\w-]+)\.result/gu,
      (_, job: string) => `'${results[job] ?? ''}'`,
    )
}

/**
 * Evaluates `&&` conditions of quoted `==` / `!=` comparisons. `succeeded` is
 * what `success()` answers.
 */
function evaluate(condition: string, needs: Needs, succeeded = true): boolean {
  return expand(condition, needs)
    .split('&&')
    .map((term) => term.trim())
    .every((term) => {
      if (term === 'success()') return succeeded
      if (term === '!cancelled()') return true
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
  /** What the files held before, when that decides the result. */
  before?: string
}

function classify({ files, event = 'pull_request', content, before }: Change) {
  const read = (file: string) =>
    content ??
    (existsSync(resolve(root, file))
      ? readFileSync(resolve(root, file), 'utf8')
      : '')
  const result = classifyChangedPaths({
    eventName: event,
    files,
    readAtBase: (file) => before ?? read(file),
    readAtHead: read,
  })
  const outputs = {
    skip_heavy: String(result.skipHeavy),
    run_nuxt: String(result.runNuxt),
    run_cross_browser: String(result.runCrossBrowser),
    run_browser: String(result.runBrowser),
    run_node24: String(result.runNode24),
    run_full_scaffold: String(result.runFullScaffold),
    e2e_scope: result.e2eScope,
  }
  return { ...result, outputs }
}

/** What one job does in a simulated run, instead of passing. */
interface JobOutcome {
  result: JobResult
  outputs?: Record<string, string>
}

/** Each job's result, when every job that starts passes or ends as given. */
function simulateRun(
  change: Change,
  outcomes: Record<string, JobOutcome> = {},
): Needs {
  const needs: Needs = {
    outputs: { changes: classify(change).outputs },
    results: { changes: 'success' },
  }
  for (const job of jobIds) {
    const condition =
      /^ {4}if: (?:\$\{\{ )?((?:success|!cancelled)\(\).*?)(?: \}\})?$/mu.exec(
        jobBlock(workflow, job),
      )?.[1]
    if (!condition) continue
    const succeeded = jobNeeds(job).every(
      (need) => needs.results[need] === 'success',
    )
    if (!evaluate(condition, needs, succeeded)) {
      needs.results[job] = 'skipped'
      continue
    }
    needs.results[job] = outcomes[job]?.result ?? 'success'
    needs.outputs[job] = outcomes[job]?.outputs ?? {}
  }
  return needs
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
  'bundle-size',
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
    // Manifests copy the approval text of a spec page.
    scripts: { 'docs-check': ['specs:check', 'manifests'] },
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
      'verify-build': [
        'consumer:packed',
        'published-exports',
        'exports:check',
        'themes:packed',
      ],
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
    change: {
      files: ['packages/vue/manifests/ghost-button.manifest.json'],
      before: '{ "name": "GhostButton", "spec": {} }',
    },
    jobs: everyHeavyJob,
    scripts: {
      'verify-static': ['manifests', 'specs:check', 'keyboard-evidence'],
    },
  },
  {
    input: 'bundle budgets',
    change: { files: ['scripts/bundle-size-budgets/button.json'] },
    jobs: everyHeavyJob,
    scripts: { 'bundle-size': ['size'] },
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
    input: 'a Vitest file',
    change: { files: ['tests/integration/component-styling-hooks.test.ts'] },
    jobs: everyHeavyJob.filter((job) => job !== 'browser-shard'),
    scripts: { 'build-browser-hosts': ['docs:links'] },
  },
  {
    input: 'a helper that Vitest files share',
    change: { files: ['tests/support/shared-source-files.ts'] },
    jobs: [...everyHeavyJob, 'browser-cross'],
    e2eScope: 'full',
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
      const run = simulateRun(change)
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
    const { results } = simulateRun({
      files: ['docs/philosophy.md', 'AGENTS.md'],
      content: '# Prose\n',
    })
    const ran = Object.keys(results).filter((job) => results[job] === 'success')
    expect(ran.sort()).toEqual(['changes', 'docs-check'])
  })

  it.each(['push', 'merge_group', 'schedule'])(
    'runs every partition on %s, even for a prose change',
    (event) => {
      const run = simulateRun({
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

  describe('a pull request that only edits Vitest files', () => {
    const change = {
      files: [
        'tests/integration/component-styling-hooks.test.ts',
        'packages/vue/src/GhostButton.test.ts',
      ],
    }

    it('passes without the browser jobs', () => {
      const run = simulateRun(change)
      expect(run.results['browser-shard']).toBe('skipped')
      expect(run.results['browser-cross']).toBe('skipped')
      expect(requiredChecksPass(run)).toBe(true)
    })

    it('runs no later step of the browser check', () => {
      const needs = simulateRun(change)
      const steps = jobSteps(jobBlock(workflow, 'browser'))
      const later = steps.slice(
        steps.findIndex((step) => step.includes('uses: ')),
      )
      expect(later.length).toBeGreaterThan(5)
      for (const step of later) {
        expect(step).toContain("needs.changes.outputs.run_browser != 'false'")
      }
      expect(requiredCheckPasses('browser', needs)).toBe(true)
    })

    it.each(['failure', 'cancelled'] as const)(
      'fails when a browser job ends as %s all the same',
      (result) => {
        const run = simulateRun(change)
        for (const job of ['browser-shard', 'browser-cross']) {
          const needs = { ...run, results: { ...run.results, [job]: result } }
          expect(requiredCheckPasses('browser', needs), job).toBe(false)
        }
      },
    )

    it('fails when the classifier gave no reason for the skip', () => {
      const run = simulateRun(change)
      const outputs = { ...run.outputs['changes'], run_browser: '' }
      const needs = { ...run, outputs: { changes: outputs } }
      // The jobs were skipped without a reason, so the check must not pass.
      expect(requiredCheckPasses('browser', needs)).toBe(false)
    })
  })

  describe('a bundle size limit that is exceeded', () => {
    const change = { files: ['packages/vue/src/GhostButton.vue'] }
    const browserJobs = ['browser-shard', 'browser-cross']

    it('stops the browser jobs and fails both required checks', () => {
      const run = simulateRun(change, {
        'bundle-size': {
          result: 'failure',
          outputs: { skip_browsers: 'true' },
        },
      })
      for (const job of browserJobs) expect(run.results[job]).toBe('skipped')
      for (const check of REQUIRED_CHECKS) {
        expect(requiredCheckPasses(check, run), check).toBe(false)
      }
      // The other checks still report what they find.
      expect(run.results['verify-build']).toBe('success')
      expect(run.results['nuxt-fixture']).toBe('success')
    })

    it.each(['failure', 'cancelled'] as const)(
      'keeps the browser jobs when the size job ends as %s without a result',
      (result) => {
        const run = simulateRun(change, { 'bundle-size': { result } })
        for (const job of browserJobs) expect(run.results[job]).toBe('success')
        expect(requiredCheckPasses('browser', run)).toBe(true)
        expect(requiredCheckPasses('verify', run)).toBe(false)
      },
    )

    it('stops only pull requests', () => {
      expect(jobBlock(workflow, 'bundle-size')).toContain(
        "skip_browsers: ${{ github.event_name == 'pull_request' && steps.size.outputs.failed == 'true' }}",
      )
    })

    it('starts no browser job when the hosts did not build', () => {
      const run = simulateRun(change, {
        'build-browser-hosts': { result: 'failure' },
      })
      for (const job of browserJobs) expect(run.results[job]).toBe('skipped')
      expect(requiredCheckPasses('browser', run)).toBe(false)
    })
  })

  describe('the size step', () => {
    let directory: string

    afterEach(() => {
      rmSync(directory, { recursive: true, force: true })
    })

    /** Runs the step's shell with a `pnpm` that behaves as given. */
    function runSizeStep(pnpm: string) {
      directory = mkdtempSync(join(tmpdir(), 'ghostvue-size-step-'))
      const output = join(directory, 'output.txt')
      writeFileSync(output, '')
      mkdirSync(join(directory, 'bin'))
      writeFileSync(join(directory, 'bin/pnpm'), `#!/bin/bash\n${pnpm}\n`, {
        mode: 0o755,
      })
      const step = jobSteps(jobBlock(workflow, 'bundle-size')).find((text) =>
        text.includes('id: size'),
      )
      if (step === undefined) throw new Error('No size step')
      const { status } = spawnSync(
        'bash',
        ['-e', '-c', step.slice(step.indexOf('run: |') + 'run: |'.length)],
        {
          cwd: directory,
          env: {
            ...process.env,
            PATH: `${join(directory, 'bin')}:${process.env['PATH'] ?? ''}`,
            BUNDLE_SIZE_REPORT: 'report.md',
            GITHUB_OUTPUT: output,
          },
        },
      )
      return { status, output: readFileSync(output, 'utf8') }
    }

    it('reports a failure that the size check wrote a report for', () => {
      expect(runSizeStep('echo over > report.md; exit 1')).toEqual({
        status: 1,
        output: 'failed=true\n',
      })
    })

    it('fails without that output when the check could not measure', () => {
      expect(runSizeStep('exit 1')).toEqual({ status: 1, output: '' })
    })

    it('passes within the limits', () => {
      expect(runSizeStep('echo ok > report.md')).toEqual({
        status: 0,
        output: '',
      })
    })
  })

  it('fails both required checks when the diff was not classified', () => {
    const run = simulateRun({ files: ['docs/philosophy.md'] })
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
