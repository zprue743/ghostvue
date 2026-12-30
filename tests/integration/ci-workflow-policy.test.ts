/** @vitest-environment node */

/**
 * Guards the CI supply-chain policy in docs/contributing/ci.md (GHO-53).
 *
 * Workflows are read as text rather than parsed as YAML so the guard needs no
 * extra development dependency. The assertions rely only on this repository's
 * Prettier-formatted layout: two-space indentation and one `uses:` per line.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  ciBuildCoveredIntegrationTestFiles,
  docsCheckTestFiles,
  heavyIntegrationTestFiles,
} from '../../scripts/ci-heavy-integration-tests.mjs'
import { jobBlock, jobSteps } from './workflow-text'

const repositoryRoot = process.cwd()
const workflowsDir = resolve(repositoryRoot, '.github/workflows')

function readRepoFile(relativePath: string): string {
  return readFileSync(resolve(repositoryRoot, relativePath), 'utf8')
}

const workflowFiles = readdirSync(workflowsDir)
  .filter((file) => /\.ya?ml$/.test(file))
  .sort()

/** Returns `key: value` pairs nested directly under a `permissions:` line. */
function permissionsUnder(
  block: string,
  indent: string,
): Record<string, string> {
  const lines = block.split('\n')
  const start = lines.indexOf(`${indent}permissions:`)
  if (start === -1) throw new Error('permissions block not found')
  const entries: Record<string, string> = {}
  for (const line of lines.slice(start + 1)) {
    const match = new RegExp(`^${indent}  ([a-z-]+): ([a-z]+)$`).exec(line)
    if (match?.[1] && match[2]) {
      entries[match[1]] = match[2]
      continue
    }
    // Comments inside the block document why each scope is granted.
    if (new RegExp(`^${indent}  #`).test(line)) continue
    break
  }
  return entries
}

interface ActionRef {
  file: string
  action: string
  ref: string
  comment: string | undefined
}

/** Lines of `run:` scripts that expand a `${{ }}` expression (script injection). */
function runScriptsWithExpressions(workflow: string): string[] {
  const runScripts = workflow
    .split('\n')
    .reduce<{ lines: string[]; indent: number | null }>(
      (state, line) => {
        const run = /^(\s*)(?:- )?run: ?(.*)$/.exec(line)
        if (run) {
          state.lines.push(run[2] ?? '')
          state.indent = (run[1] ?? '').length
        } else if (
          state.indent !== null &&
          (line.trim() === '' ||
            line.length - line.trimStart().length > state.indent)
        ) {
          state.lines.push(line)
        } else {
          state.indent = null
        }
        return state
      },
      { lines: [], indent: null },
    ).lines
  expect(runScripts.length).toBeGreaterThan(0)
  return runScripts.filter((line) => line.includes('${{'))
}

const actionRefs: ActionRef[] = workflowFiles.flatMap((file) =>
  readRepoFile(`.github/workflows/${file}`)
    .split('\n')
    .flatMap((line) => {
      const match = /^\s*(?:- )?uses:\s*([^@\s]+)@(\S+)(?:\s+#\s*(.*))?$/.exec(
        line,
      )
      return match?.[1] && match[2]
        ? [{ file, action: match[1], ref: match[2], comment: match[3] }]
        : []
    }),
)

describe('GitHub Actions pinning', () => {
  it('finds workflow action references to check', () => {
    expect(workflowFiles).toEqual(
      expect.arrayContaining(['ci.yml', 'codeql.yml']),
    )
    expect(actionRefs.length).toBeGreaterThan(0)
  })

  it('pins every action to a full commit SHA with an exact version comment', () => {
    const offenders = actionRefs
      .filter(
        ({ ref, comment }) =>
          !/^[0-9a-f]{40}$/.test(ref) ||
          !/^v\d+\.\d+\.\d+$/.test(comment ?? ''),
      )
      .map(
        ({ file, action, ref, comment }) =>
          `${file}: ${action}@${ref} # ${comment ?? '(missing)'}`,
      )
    expect(offenders).toEqual([])
  })

  it('uses one SHA and version per action repository across workflows', () => {
    const byRepository = new Map<string, Set<string>>()
    for (const { action, ref, comment } of actionRefs) {
      // github/codeql-action/init and /analyze must share one release.
      const repository = action.split('/').slice(0, 2).join('/')
      const pins = byRepository.get(repository) ?? new Set<string>()
      pins.add(`${ref} # ${comment ?? ''}`)
      byRepository.set(repository, pins)
    }
    const inconsistent = [...byRepository]
      .filter(([, pins]) => pins.size > 1)
      .map(([repository, pins]) => `${repository}: ${[...pins].join(', ')}`)
    expect(inconsistent).toEqual([])
  })
})

describe('CodeQL workflow', () => {
  const workflow = readRepoFile('.github/workflows/codeql.yml')
  const analyze = jobBlock(workflow, 'analyze')

  it('scans master pushes, pull requests to master, and a weekly schedule', () => {
    expect(workflow).toMatch(
      /^ {2}push:\n {4}branches: \[master\]\n {4}paths:\n(?: {6}- .+\n)+/m,
    )
    expect(workflow).toMatch(
      /^ {2}pull_request:\n {4}branches: \[master\]\n {4}paths:\n(?: {6}- .+\n)+/m,
    )
    expect(workflow).toMatch(
      /^ {2}schedule:\n(?: {4}#.*\n)* {4}- cron: '[^']+'$/m,
    )
  })

  it('grants no workflow-level token scopes and least privilege to the job', () => {
    expect(workflow).toMatch(/^permissions: \{\}$/m)
    expect(permissionsUnder(analyze, '    ')).toEqual({
      actions: 'read',
      contents: 'read',
      'security-events': 'write',
    })
  })

  it('analyzes JavaScript/TypeScript without a build', () => {
    expect(analyze).toMatch(
      /language: \[[^\]]*\bjavascript-typescript\b[^\]]*\]/,
    )
    expect(analyze).toMatch(/build-mode: none/)
  })
})

describe('CI workflow', () => {
  it('cancels a run only when the pull request it checks has a newer commit', () => {
    // A cancelled run on master is never repeated. While merges kept arriving,
    // each one cancelled the run before it, so Firefox, WebKit and Node 24
    // results never came in.
    const concurrency = /^concurrency:\n(?: {2}.*\n)+/m.exec(
      readRepoFile('.github/workflows/ci.yml'),
    )?.[0]
    expect(concurrency).toContain(
      "  cancel-in-progress: ${{ github.event_name == 'pull_request' }}\n",
    )
    // A waiting run is replaced by a newer one in its group. The weekly run
    // also belongs to master, so the event name keeps a push from replacing it.
    expect(concurrency).toContain(
      '  group: ${{ github.workflow }}-${{ github.event_name }}-${{ github.ref }}\n',
    )
  })

  const workflow = readRepoFile('.github/workflows/ci.yml')

  it('keeps the default token read-only', () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read$/m)
  })

  it('runs static and coverage unit checks on Node 22 and unit compatibility on Node 24', () => {
    const engines = (
      JSON.parse(readRepoFile('package.json')) as { engines: { node: string } }
    ).engines.node
    // CI's Node 22 jobs resolve the latest 22.x, so the declared floor must
    // stay on that line. 22.12 is the oldest release Vite 8 and axe install on.
    expect(engines).toBe('>=22.12.0')

    for (const jobId of ['verify-static', 'verify-unit']) {
      const block = jobBlock(workflow, jobId)
      expect(block, jobId).toMatch(/node-version: 22/)
    }

    const node24 = jobBlock(workflow, 'verify-unit-node24')
    expect(node24).toMatch(/node-version: 24/)
    expect(node24).toContain('--reporter=default')
    expect(node24).not.toContain('--coverage')
  })

  it('makes the aggregate verify check depend on every verify partition', () => {
    const needs = /needs:\s*\[([^\]]+)\]/.exec(jobBlock(workflow, 'verify'))
    expect(needs?.[1]?.split(',').map((need) => need.trim())).toEqual(
      expect.arrayContaining([
        'verify-static',
        'verify-unit',
        'verify-unit-node24',
      ]),
    )
  })

  it('keeps unit and integration Vitest blobs from overwriting each other', () => {
    // `verify` downloads every `vitest-blob-*` artifact into one directory.
    // An unsharded run writes `.vitest-reports/blob.json` by default, so a
    // second unsharded job without its own name would silently replace the
    // first job's coverage before the thresholds are enforced.
    const unit = jobBlock(workflow, 'verify-unit')
    expect(unit).toContain('--outputFile.blob=.vitest-reports/blob-unit.json')
    expect(unit).not.toMatch(/--shard=/)
    expect(unit).toContain('name: vitest-blob-unit\n')

    const integration = jobBlock(workflow, 'verify-integration')
    expect(integration).not.toMatch(/--outputFile\.blob=\S*blob-unit\.json/)
    expect(integration).toContain('name: vitest-blob-integration')
    expect(jobBlock(workflow, 'verify')).toContain('pattern: vitest-blob-*')
  })

  it('prints failing Vitest tests in the job log alongside the blob report', () => {
    // A blob-only run writes the artifact but logs nothing about which test
    // failed, so each Vitest job also keeps the `default` reporter (GHO-218).
    for (const jobId of ['verify-unit', 'verify-integration']) {
      const run =
        /run: pnpm exec vitest run .*$/m.exec(jobBlock(workflow, jobId))?.[0] ??
        ''
      expect(run, jobId).toContain('--reporter=default')
      expect(run, jobId).toContain('--reporter=blob')
    }
  })

  it('runs the full scaffold verify in its own job that gates verify', () => {
    // The nested `pnpm verify` takes most of half an hour. Sharing a runner
    // with the other heavy integration tests left verify-integration close
    // to its limit, so it runs alone and only when the classifier asks.
    const scaffold = jobBlock(workflow, 'verify-scaffold')
    expect(scaffold).toMatch(/^ {4}needs: changes$/m)
    expect(scaffold).toContain(
      "if: success() && needs.changes.outputs.skip_heavy != 'true' && needs.changes.outputs.run_full_scaffold == 'true'",
    )
    expect(scaffold).toMatch(/node-version: 22/)
    expect(scaffold).toContain("RUN_FULL_SCAFFOLD_VERIFY: '1'")
    expect(scaffold).toContain(
      'run: pnpm exec vitest run --reporter=default tests/integration/new-component.test.ts',
    )
    // The test fails itself after 42 minutes with the stage log; the job
    // timeout must leave room for that plus setup.
    const timeout = Number(/timeout-minutes: (\d+)/.exec(scaffold)?.[1])
    expect(timeout).toBeGreaterThanOrEqual(44)

    // verify-integration keeps the targeted scaffold check (and its coverage)
    // but never the full nested verify.
    const integration = jobBlock(workflow, 'verify-integration')
    expect(integration).not.toContain('RUN_FULL_SCAFFOLD_VERIFY')
    expect(integration).not.toContain('run_full_scaffold')
    expect(heavyIntegrationTestFiles).toContain(
      'tests/integration/new-component.test.ts',
    )
    expect(workflow.match(/RUN_FULL_SCAFFOLD_VERIFY:/g)).toHaveLength(1)

    // Required when the classifier selects it; skipped counts as a pass.
    const verify = jobBlock(workflow, 'verify')
    const needs = /needs:\s*\[([^\]]+)\]/.exec(verify)
    expect(needs?.[1]?.split(',').map((need) => need.trim())).toContain(
      'verify-scaffold',
    )
    expect(verify).toContain(
      'if [[ "${{ needs.changes.outputs.run_full_scaffold }}" == "true" ]]; then\n            if [[ "${{ needs.verify-scaffold.result }}" != "success" ]]; then',
    )
    expect(verify).toContain(
      'elif [[ "${{ needs.verify-scaffold.result }}" != "skipped" && "${{ needs.verify-scaffold.result }}" != "success" ]]; then',
    )
  })

  it('runs the docs tests on docs-only PRs and gates verify on them', () => {
    // A docs-only PR skips verify-unit, so before this job a prose edit that
    // broke a docs test passed review and first failed on master.
    const docs = jobBlock(workflow, 'docs-check')
    expect(docs).toMatch(/^ {4}needs: changes$/m)
    expect(docs).toContain(
      "if: success() && needs.changes.outputs.skip_heavy == 'true'",
    )
    expect(docs).toMatch(/node-version: 22/)
    expect(docs).toContain(
      'run: pnpm exec vitest run --reporter=default --reporter=json --outputFile.json=.artifacts/vitest/results.json $(node scripts/vitest-ci-args.mjs docs-check)',
    )
    expect(docs).toContain(
      'run: pnpm exec prettier --check docs AGENTS.md CLAUDE.md',
    )
    expect(docs).not.toContain('--coverage')

    const verify = jobBlock(workflow, 'verify')
    const needs = /needs:\s*\[([^\]]+)\]/.exec(verify)
    expect(needs?.[1]?.split(',').map((need) => need.trim())).toContain(
      'docs-check',
    )
    const skipStep = jobSteps(verify).find((step) =>
      step.includes('name: Skip heavy verify'),
    )
    expect(skipStep).toContain("if: needs.changes.outputs.skip_heavy == 'true'")
    expect(skipStep).toContain(
      'if [[ "${{ needs.docs-check.result }}" != "success" ]]; then',
    )
    expect(skipStep).toContain('exit 1')
  })

  it('keeps the docs test list runnable and covered by verify-unit', () => {
    expect(docsCheckTestFiles).toContain(
      'tests/integration/docs-english-copy.test.ts',
    )
    for (const file of docsCheckTestFiles) {
      expect(existsSync(resolve(repositoryRoot, file)), file).toBe(true)
      // On code PRs these run in verify-unit, which runs every test the two
      // lists below leave out. docs-check builds no packages.
      expect(heavyIntegrationTestFiles, file).not.toContain(file)
      expect(ciBuildCoveredIntegrationTestFiles, file).not.toContain(file)
    }
    expect(new Set(docsCheckTestFiles).size).toBe(docsCheckTestFiles.length)
  })

  it('runs browsers from the Playwright image matching @playwright/test', () => {
    const playwrightVersion =
      (
        JSON.parse(readRepoFile('package.json')) as {
          devDependencies: Record<string, string>
        }
      ).devDependencies['@playwright/test'] ?? ''
    expect(playwrightVersion).toMatch(/^\d+\.\d+\.\d+$/)
    const image = `mcr.microsoft.com/playwright:v${playwrightVersion}-noble`

    // The image doubles as the browser cache (Chromium preinstalled), so a
    // mismatched tag would silently run a different browser than the runner.
    for (const jobId of ['browser-shard', 'browser-cross', 'nuxt-fixture']) {
      expect(jobBlock(workflow, jobId), jobId).toContain(`image: ${image}`)
    }
    const candidate = readRepoFile('.github/workflows/vue-candidate.yml')
    for (const jobId of ['apps', 'browser']) {
      expect(jobBlock(candidate, jobId), jobId).toContain(`image: ${image}`)
    }
    expect(readRepoFile('scripts/lib/test-visual-docker.js')).toContain(image)
    expect(readRepoFile('.cursor/environment.json')).toContain(image)
    const firefoxInstall = 'run: pnpm exec playwright install firefox'
    expect(jobBlock(workflow, 'browser-cross')).toContain(firefoxInstall)
    expect(workflow.match(/run:.*playwright install[^\r\n]*/g)).toEqual([
      firefoxInstall,
    ])
  })

  it('keeps project defaults for agent privacy', () => {
    expect(JSON.parse(readRepoFile('.claude/settings.json'))).toMatchObject({
      attribution: { sessionUrl: false },
    })
    const cursorIgnore = readRepoFile('.cursorignore')
    expect(cursorIgnore).toMatch(/^\.env\*$/mu)
    expect(cursorIgnore).toMatch(/^!\.env\.example$/mu)
  })

  it('gates the aggregate verify check on the Nuxt SSR fixture', () => {
    const fixture = jobBlock(workflow, 'nuxt-fixture')
    expect(fixture).toContain('run: pnpm test:nuxt')
    expect(fixture).toMatch(/timeout-minutes: \d+/)
    const verify = jobBlock(workflow, 'verify')
    const needs = /needs:\s*\[([^\]]+)\]/.exec(verify)
    expect(needs?.[1]?.split(',').map((need) => need.trim())).toContain(
      'nuxt-fixture',
    )
    expect(verify).toContain('${{ needs.nuxt-fixture.result }}')
  })

  it('starts both browser jobs from the shared host artifact while package checks run independently', () => {
    const hosts = jobBlock(workflow, 'build-browser-hosts')
    const packages = jobBlock(workflow, 'verify-build')
    const size = jobBlock(workflow, 'bundle-size')
    for (const producer of [hosts, packages, size]) {
      expect(producer).toMatch(/^ {4}needs: changes$/m)
      expect(producer).toContain("needs.changes.outputs.skip_heavy != 'true'")
    }
    expect(hosts).toContain('name: e2e-prebuilt-dist')
    expect(hosts).toContain('run: pnpm docs:links')
    expect(packages).toContain('run: pnpm verify:packed')
    expect(size).toContain('pnpm size')
    for (const jobId of ['browser-shard', 'browser-cross']) {
      const consumer = jobBlock(workflow, jobId)
      expect(consumer).toMatch(
        /needs:\s*\[changes,\s*build-browser-hosts,\s*bundle-size\]/,
      )
      expect(consumer).toContain('name: e2e-prebuilt-dist')
    }
    const verify = jobBlock(workflow, 'verify')
    const needs = /needs:\s*\[([^\]]+)\]/.exec(verify)
    expect(needs?.[1]?.split(',').map((need) => need.trim())).toEqual(
      expect.arrayContaining([
        'verify-build',
        'bundle-size',
        'build-browser-hosts',
      ]),
    )
    for (const jobId of [
      'verify-build',
      'bundle-size',
      'build-browser-hosts',
    ]) {
      expect(verify).toContain('${{ needs.' + jobId + '.result }}')
    }
    const browser = jobBlock(workflow, 'browser')
    expect(browser).toMatch(
      /needs:\s*\[changes,\s*build-browser-hosts,\s*bundle-size,\s*browser-shard,\s*browser-cross\]/,
    )
    expect(browser).toContain('needs.build-browser-hosts.result')
  })

  it('runs Chromium shards and one job each for Firefox and WebKit behind the browser check', () => {
    const shard = jobBlock(workflow, 'browser-shard')
    expect(shard).toMatch(
      /run: pnpm test:e2e:prebuilt --project=chromium --project=chromium-e2e /,
    )

    const cross = jobBlock(workflow, 'browser-cross')
    // A dropped engine would leave the job green with half the coverage.
    expect(cross).toMatch(/^ {8}browser: \[firefox, webkit\]$/m)
    expect(cross).not.toMatch(/^\s+(?:include|exclude):/m)
    expect(cross).toMatch(
      /run: pnpm test:e2e:prebuilt --project=\$\{\{ matrix\.browser \}\}-e2e$/m,
    )
    // One engine's failure must not cancel the other engine's report.
    expect(cross).toContain('fail-fast: false')
    // Blob names must not collide with each other or with the Chromium shard
    // reports when the `browser` job merges every `playwright-blob-*` artifact.
    expect(cross).toContain(
      'PLAYWRIGHT_BLOB_OUTPUT_NAME: report-${{ matrix.browser }}.zip',
    )
    expect(cross).toContain('name: playwright-blob-${{ matrix.browser }}')

    const aggregate = jobBlock(workflow, 'browser')
    expect(aggregate).toContain('needs.browser-cross.result')
    expect(aggregate).toContain('pattern: playwright-blob-*')
  })

  it('runs duration-balanced Chromium shards that the plan and blob names agree on', () => {
    const shard = jobBlock(workflow, 'browser-shard')
    const matrix = /shard: \[([^\]]+)\]/.exec(shard)
    const shards = matrix?.[1]?.split(',').map((value) => value.trim()) ?? []
    expect(shards.length).toBeGreaterThan(0)
    // Each planned part runs exactly once: a repeated number would leave
    // another part, and its tests, without a job.
    expect(shards).toEqual(shards.map((_, index) => String(index + 1)))

    // Every plan step must split into exactly as many shards as the matrix
    // runs, or some planned tests would never execute.
    const plans = [
      ...shard.matchAll(
        /scripts\/e2e-shard-plan\.mjs --shard=\$\{\{ matrix\.shard \}\}\/(\d+) /g,
      ),
    ]
    expect(plans.length).toBe(2)
    for (const plan of plans) expect(Number(plan[1])).toBe(shards.length)
    // The drift report replays the plan, so it needs the same shard count.
    expect(jobBlock(workflow, 'browser')).toContain(
      `--drift=.artifacts/playwright/results.json --shards=${String(shards.length)} `,
    )
    // Docs-only PRs also run component specs that open docs pages.
    expect(shard).toMatch(/e2e-shard-plan\.mjs [^\n]*--docs-scope /)

    expect(shard).toContain('--test-list .artifacts/e2e-shard-tests.txt')
    // Playwright's own count-based --shard must not be layered on top.
    expect(shard).not.toMatch(/test:e2e:prebuilt[^\n]*--shard=/)
    // Distinct blob names so merge-multiple never overwrites a shard's report.
    expect(shard).toContain(
      'PLAYWRIGHT_BLOB_OUTPUT_NAME: report-chromium-${{ matrix.shard }}.zip',
    )
    expect(shard).toMatch(/timeout-minutes: \d+/)
  })

  it('checks mapped keyboard evidence against the merged browser results', () => {
    const aggregate = jobBlock(workflow, 'browser')
    expect(aggregate).toContain(
      'PLAYWRIGHT_JSON_OUTPUT_FILE: .artifacts/playwright/results.json',
    )
    expect(aggregate).toContain(
      'run: pnpm exec playwright merge-reports --reporter=html,github,json ./all-blob-reports',
    )
    const merge = aggregate.indexOf('merge-reports')
    const check = aggregate.indexOf(
      'run: node scripts/check-keyboard-evidence.mjs --report .artifacts/playwright/results.json',
    )
    expect(check).toBeGreaterThan(merge)
  })

  it('reports retry passes from the merged results without gating browser CI', () => {
    const aggregate = jobBlock(workflow, 'browser')
    const summary = aggregate.indexOf('id: playwright-retries')
    expect(summary).toBeGreaterThan(aggregate.indexOf('merge-reports'))
    expect(
      aggregate.slice(summary, aggregate.indexOf('\n      #', summary)),
    ).toContain('continue-on-error: true')
    expect(aggregate).toContain(
      'scripts/summarize-playwright-retries.mjs .artifacts/playwright/results.json >> "$GITHUB_STEP_SUMMARY"',
    )
    expect(aggregate).toContain(
      "failure() || steps.playwright-retries.outputs.has_flakes == 'true'",
    )
  })

  it('limits Firefox and WebKit projects to functional @cross-browser specs', () => {
    const config = readRepoFile('playwright.config.ts')
    for (const project of ['firefox-e2e', 'webkit-e2e']) {
      const block = new RegExp(
        `name: '${project}',\\n\\s+grep: CROSS_BROWSER_TAG,\\n\\s+grepInvert: VISUAL_TAG,`,
      )
      expect(config, project).toMatch(block)
    }
    expect(config).toMatch(/const CROSS_BROWSER_TAG = \/@cross-browser\//)
    // Visual baselines stay on the single Chromium project.
    expect(config.match(/grep: VISUAL_TAG/g)).toHaveLength(1)
  })
})

describe('Dependabot configuration', () => {
  const dependabotConfig = readRepoFile('.github/dependabot.yml')

  function ecosystemBlock(ecosystem: 'npm' | 'github-actions'): string {
    const marker = `  - package-ecosystem: ${ecosystem}`
    const start = dependabotConfig.indexOf(marker)
    if (start === -1) throw new Error(`Ecosystem ${ecosystem} not found`)
    const rest = dependabotConfig.slice(start + marker.length)
    const next = rest.indexOf('\n  - package-ecosystem:')
    return next === -1 ? rest : rest.slice(0, next)
  }

  it('replaces Renovate with a checked-in Dependabot v2 config', () => {
    expect(existsSync(resolve(repositoryRoot, 'renovate.json'))).toBe(false)
    expect(dependabotConfig).toMatch(/^version: 2$/m)
  })

  it('schedules weekly Monday UTC updates with PR limits and labels', () => {
    const npm = ecosystemBlock('npm')
    expect(npm).toContain('directory: /')
    expect(npm).toContain('interval: weekly')
    expect(npm).toContain('day: monday')
    expect(npm).toContain("time: '05:00'")
    expect(npm).toContain('timezone: UTC')
    expect(npm).toContain('open-pull-requests-limit: 5')
    expect(npm).toContain('- dependencies')

    const actions = ecosystemBlock('github-actions')
    expect(actions).toContain('directory: /')
    expect(actions).toContain('interval: weekly')
    expect(actions).toContain('day: monday')
    expect(actions).toContain("time: '05:00'")
    expect(actions).toContain('timezone: UTC')
    expect(actions).toContain('open-pull-requests-limit: 2')
    expect(actions).toContain('- dependencies')
  })

  it('enforces a 3-day release cooldown, exact versioning, and grouping', () => {
    const npm = ecosystemBlock('npm')
    expect(npm).toContain('versioning-strategy: increase')
    expect(npm).toMatch(/cooldown:\n\s+default-days: 3/)
    expect(npm).toMatch(/playwright:\n\s+patterns:/)
    expect(npm).toContain("'@playwright/test'")
    expect(npm).toContain('- playwright\n')
    expect(npm).toContain('- playwright-core\n')
    for (const dep of ['node', "'@types/node'", 'pnpm']) {
      expect(npm).toContain(`dependency-name: ${dep}`)
    }

    const actions = ecosystemBlock('github-actions')
    expect(actions).toMatch(/github-actions:\n\s+patterns:\n\s+- '\*'/)
  })
})

describe('Update visual baselines workflow', () => {
  const workflow = readRepoFile('.github/workflows/update-baselines.yml')

  it('is opt-in and never runs fork code with write access', () => {
    expect(workflow).toMatch(/^ {2}pull_request:\n {4}types: \[labeled\]$/m)
    // A dispatched run executes PR code in the default branch's context and
    // cache scope (CodeQL cache poisoning), so the label is the only trigger.
    expect(workflow).not.toMatch(/^\s*workflow_dispatch:|\binputs\./m)
    expect(workflow).not.toMatch(/^\s*pull_request_target:/m)
    expect(workflow).not.toMatch(/workflow_run|^ {2}push:/m)
    expect(jobBlock(workflow, 'prepare')).toContain(
      "github.event.label.name == 'update-baselines'",
    )
    expect(jobBlock(workflow, 'prepare')).toContain(
      'github.event.pull_request.head.repo.full_name == github.repository',
    )
  })

  it('grants least privilege and keeps the push token out of the test job', () => {
    expect(workflow).toMatch(/^permissions: \{\}$/m)
    expect(permissionsUnder(jobBlock(workflow, 'prepare'), '    ')).toEqual({
      'pull-requests': 'read',
    })
    expect(permissionsUnder(jobBlock(workflow, 'regenerate'), '    ')).toEqual({
      contents: 'read',
    })
    expect(permissionsUnder(jobBlock(workflow, 'report'), '    ')).toEqual({
      'pull-requests': 'write',
    })
    // This file runs from the PR branch, so it holds no secret and no push
    // job; publish-baselines.yml pushes.
    expect(workflow).not.toContain('secrets.')
    expect(workflow).not.toMatch(/^ {2}publish:$/m)
    expect(workflow).not.toMatch(/^\s+environment:/m)
    expect(jobBlock(workflow, 'regenerate')).toContain(
      'persist-credentials: false',
    )
  })

  it('only accepts the label from an account with write access', () => {
    const prepare = jobBlock(workflow, 'prepare')
    expect(prepare).toContain('LABELLED_BY: ${{ github.event.sender.login }}')
    expect(prepare).toContain('getCollaboratorPermissionLevel')
    expect(prepare).toContain("['admin', 'write'].includes(permission)")
  })

  it('keeps the regenerate job out of every shared cache', () => {
    // The job installs and runs PR code, so it must not write any cache that
    // later runs could restore.
    const regenerate = jobBlock(workflow, 'regenerate')
    expect(regenerate).not.toMatch(/^\s+cache(?:-dependency-path)?:/m)
    expect(regenerate).not.toMatch(/actions\/cache|store-path|STORE_PATH/)
  })

  it('regenerates in the Playwright image CI uses', () => {
    const version = (
      JSON.parse(readRepoFile('package.json')) as {
        devDependencies: Record<string, string>
      }
    ).devDependencies['@playwright/test']
    expect(jobBlock(workflow, 'regenerate')).toContain(
      `image: mcr.microsoft.com/playwright:v${String(version)}-noble`,
    )
  })

  it('never expands untrusted pull request fields inside run scripts', () => {
    expect(runScriptsWithExpressions(workflow)).toEqual([])
  })
})

describe('Publish visual baselines workflow', () => {
  const workflow = readRepoFile('.github/workflows/publish-baselines.yml')

  it('runs only from the default branch after a regenerate run', () => {
    // workflow_run always uses the default branch's copy of this file, so a
    // PR branch cannot change the job that holds the push token.
    expect(workflow).toMatch(
      /^on:\n {2}workflow_run:\n {4}workflows: \[Update visual baselines\]\n {4}types: \[completed\]\n\n/m,
    )
    expect(readRepoFile('.github/workflows/update-baselines.yml')).toMatch(
      /^name: Update visual baselines$/m,
    )
    expect(workflow).not.toMatch(
      /^\s*(?:pull_request|pull_request_target|push|workflow_dispatch):/m,
    )
    const check = jobBlock(workflow, 'check')
    expect(check).toContain("github.event.workflow_run.event == 'pull_request'")
    expect(check).toContain("github.event.workflow_run.conclusion == 'success'")
    expect(check).toContain(
      'github.event.workflow_run.head_repository.full_name == github.repository',
    )
  })

  it('re-checks the PR and the labeller before pushing', () => {
    const check = jobBlock(workflow, 'check')
    expect(check).toContain('username: run.triggering_actor.login')
    expect(check).toContain("['admin', 'write'].includes(permission)")
    expect(check).toContain('pr.head.sha !== run.head_sha')
    expect(check).toContain("reason = 'fork'")
    expect(check).toContain("reason = 'default-branch'")
    expect(check).toContain(
      "core.setOutput('ok', reason === '' ? 'true' : 'false')",
    )
    expect(jobBlock(workflow, 'publish')).toContain(
      "if: needs.check.outputs.ok == 'true'",
    )
  })

  it('grants least privilege and keeps the push token in publish only', () => {
    expect(workflow).toMatch(/^permissions: \{\}$/m)
    expect(permissionsUnder(jobBlock(workflow, 'check'), '    ')).toEqual({
      actions: 'read',
      'pull-requests': 'read',
    })
    expect(permissionsUnder(jobBlock(workflow, 'publish'), '    ')).toEqual({
      actions: 'read',
      contents: 'read',
    })
    expect(permissionsUnder(jobBlock(workflow, 'report'), '    ')).toEqual({
      actions: 'read',
      'pull-requests': 'write',
    })
    expect(jobBlock(workflow, 'check')).not.toContain('secrets.')
    expect(jobBlock(workflow, 'report')).not.toContain('secrets.')
    expect(jobBlock(workflow, 'publish')).not.toMatch(/pnpm|playwright/)
  })

  it('keeps the push token in the baseline-push environment', () => {
    // The environment only allows the default branch to deploy, so a job from
    // a PR branch cannot read the secret. That replaces a required reviewer.
    expect(jobBlock(workflow, 'publish')).toMatch(
      /^ {4}environment: baseline-push$/m,
    )
    for (const job of ['check', 'report']) {
      expect(jobBlock(workflow, job)).not.toMatch(/^\s+environment:/m)
    }
  })

  it('runs only trusted code in publish and limits the push token to git push', () => {
    const publish = jobBlock(workflow, 'publish')
    const steps = jobSteps(publish)
    const checkouts = steps.filter((step) =>
      step.includes('uses: actions/checkout@'),
    )
    expect(checkouts).toHaveLength(2)
    const [base, head] = checkouts as [string, string]

    expect(base).toContain('ref: ${{ github.event.repository.default_branch }}')
    expect(base).toContain('path: base')
    expect(base).toContain('persist-credentials: false')
    expect(base).not.toMatch(/token:/)
    expect(head).toContain('ref: ${{ needs.check.outputs.head_sha }}')
    expect(head).toContain('path: head')
    expect(head).toContain('persist-credentials: false')
    expect(head).not.toMatch(/token:/)

    // The helper script comes from the default-branch checkout, never the PR.
    expect(publish).toContain(
      'BASELINES_SCRIPT: ${{ github.workspace }}/base/scripts/update-visual-baselines.mjs',
    )
    const scriptRuns = publish.match(/node [^\n]*/g) ?? []
    expect(scriptRuns.length).toBeGreaterThan(0)
    expect(
      scriptRuns.filter((run) => !run.startsWith('node "$BASELINES_SCRIPT" ')),
    ).toEqual([])

    // The secret value enters exactly one step: the push, through its env.
    // The token check step only sees whether it is set.
    const secretSteps = steps.filter((step) =>
      step.includes('${{ secrets.BASELINES_PUSH_TOKEN }}'),
    )
    expect(secretSteps).toHaveLength(1)
    const push = secretSteps[0] ?? ''
    expect(push).toContain('id: push')
    expect(publish.match(/secrets\./g)).toHaveLength(2)
    const check = steps.find((step) => step.includes('id: token')) ?? ''
    expect(check).toContain(
      "HAS_PUSH_TOKEN: ${{ secrets.BASELINES_PUSH_TOKEN != '' }}",
    )
    expect(steps.indexOf(check)).toBe(0)
    expect(push).toMatch(
      /^ {10}BASELINES_PUSH_TOKEN: \$\{\{ secrets\.BASELINES_PUSH_TOKEN \}\}$/m,
    )
    // Never persisted: no `git config` and no remote rewrite with the token.
    expect(push).not.toMatch(/git config|remote set-url|credential/)
    expect(push).toContain('::add-mask::')
    // No PR hooks run with the token in reach.
    const gitWrites = steps.filter(
      (step) => /\bgit\b/.test(step) && /\b(?:commit|push)\b/.test(step),
    )
    expect(gitWrites).toHaveLength(2)
    for (const step of gitWrites) {
      expect(step).toContain('core.hooksPath=/dev/null')
      expect(step).toContain('--no-verify')
    }
  })

  it('never expands untrusted pull request fields inside run scripts', () => {
    expect(runScriptsWithExpressions(workflow)).toEqual([])
  })
})
