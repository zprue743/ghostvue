/** @vitest-environment node */

import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import {
  BudgetLedger,
  DEFAULT_MAX_BUDGET_USD,
  DEFAULT_RUN_SETTINGS,
  EvalBudgetError,
  evaluateBudgetPreflight,
} from '../../scripts/lib/eval/budget.js'
import {
  evaluateTaskConstraints,
  gradeTrialOutput,
} from '../../scripts/lib/eval/grader.js'
import {
  createDocsOnlyToolEnvironment,
  createMcpToolEnvironment,
  type EvalToolEnvironment,
} from '../../scripts/lib/eval/mcp-client.js'
import { runAgentTrial } from '../../scripts/lib/eval/providers.js'
import { getReferenceSolutionSfc } from '../../scripts/lib/eval/reference-solutions.js'
import { parseEvalCliArgs, runEval } from '../../scripts/lib/eval/runner.js'
import { SNIPPET_FEEDBACK_CASES } from '../../scripts/lib/eval/snippet-feedback-cases.js'
import {
  EVAL_TASKS,
  EVAL_TASK_SET_VERSION,
} from '../../scripts/lib/eval/tasks.js'
import type { EvalRunReport } from '../../scripts/lib/eval/types.js'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))

// Each typecheck runs vue-tsc over the whole @ghostvue/vue and
// @ghostvue/themes source (about 50 seconds on a CI runner since components
// admit their host element's attributes), and the offline run makes ten.
const TYPECHECKING_TEST_TIMEOUT_MS = 900_000
const tempDirs: string[] = []

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

/** Longest page an earlier `docs_read` returned; it cut the rest unmarked. */
const EARLIER_PAGE_LIMIT = 12_000

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await rm(dir, { recursive: true, force: true })
  }
})

describe('eval budget preflight and fail-closed enforcement', () => {
  it('defaults to a $5 total run cap across all tasks and conditions and fails closed when exceeded', () => {
    expect(DEFAULT_MAX_BUDGET_USD).toBe(5)

    // 10 trials (5 tasks x 2 conditions) x 6 turns on claude-sonnet-4-6 exceeds $5 worst-case.
    expect(() =>
      evaluateBudgetPreflight({
        budgetUsd: DEFAULT_MAX_BUDGET_USD,
        provider: 'anthropic',
        model: 'claude-sonnet-4-6',
        trialCount: 10,
        settings: DEFAULT_RUN_SETTINGS,
        allowPaid: true,
        env: {},
      }),
    ).toThrow(EvalBudgetError)

    try {
      evaluateBudgetPreflight({
        budgetUsd: DEFAULT_MAX_BUDGET_USD,
        provider: 'anthropic',
        model: 'claude-sonnet-4-6',
        trialCount: 10,
        settings: DEFAULT_RUN_SETTINGS,
        allowPaid: true,
        env: {},
      })
    } catch (error) {
      expect(error).toBeInstanceOf(EvalBudgetError)
      expect((error as EvalBudgetError).code).toBe('BUDGET_PREFLIGHT_EXCEEDED')
    }

    // Tighter turn/token bounds fit safely within $5 across both conditions.
    const preflight = evaluateBudgetPreflight({
      budgetUsd: DEFAULT_MAX_BUDGET_USD,
      provider: 'openai',
      model: 'gpt-4.1-mini',
      trialCount: 10,
      settings: {
        ...DEFAULT_RUN_SETTINGS,
        maxTurnsPerTrial: 4,
        maxInputTokensPerTurn: 12_000,
        maxOutputTokensPerTurn: 2_048,
      },
      allowPaid: true,
      env: {},
    })
    expect(preflight.ok).toBe(true)
    expect(preflight.worstCaseTotalUsd).toBeLessThanOrEqual(5)
  })

  it('accepts the paid commands and worst-case costs in the docs', async () => {
    const docs = await readFile(
      join(repositoryRoot, 'docs/tooling/eval-harness.md'),
      'utf8',
    )
    const worstCases = [
      ...docs.matchAll(/ANTHROPIC_API_KEY=\S+ pnpm eval ([^`]+)/gu),
    ].map(([, flags = '']) => {
      const options = parseEvalCliArgs(
        flags.split(/[\s\\]+/u).filter((flag) => flag !== ''),
      )
      // Every exchange of the experiment counts as one trial: two arms, each
      // with a draft and the revisions for a task, and the revisions for a case.
      const { repeats = 1, repairBudget = 1 } = options
      const trialCount = options.experiment
        ? 2 *
          repeats *
          (EVAL_TASKS.length * (1 + repairBudget) +
            SNIPPET_FEEDBACK_CASES.length * repairBudget)
        : EVAL_TASKS.length * 2
      return evaluateBudgetPreflight({
        budgetUsd: options.budgetUsd ?? DEFAULT_MAX_BUDGET_USD,
        provider: options.provider ?? 'mock',
        model: options.model ?? '',
        trialCount,
        settings: { ...DEFAULT_RUN_SETTINGS, ...options.settings },
        allowPaid: options.allowPaid === true,
        env: {},
      }).worstCaseTotalUsd
    })

    expect(worstCases).toHaveLength(2)
    for (const worstCase of worstCases) {
      expect(docs).toContain(`$${worstCase.toFixed(2)}`)
    }
  })

  it('fails closed on unknown model pricing, missing authorization, CI environments, and unbounded limits', () => {
    expect(() =>
      evaluateBudgetPreflight({
        budgetUsd: 5,
        provider: 'openai',
        model: 'unpriced-experimental-model',
        trialCount: 2,
        settings: DEFAULT_RUN_SETTINGS,
        allowPaid: true,
        env: {},
      }),
    ).toThrow(/Cannot bound cost/)

    expect(() =>
      evaluateBudgetPreflight({
        budgetUsd: 5,
        provider: 'openai',
        model: 'gpt-4.1-mini',
        trialCount: 2,
        settings: DEFAULT_RUN_SETTINGS,
        allowPaid: false,
        env: {},
      }),
    ).toThrow(/requires explicit manual authorization/)

    expect(() =>
      evaluateBudgetPreflight({
        budgetUsd: 5,
        provider: 'openai',
        model: 'gpt-4.1-mini',
        trialCount: 2,
        settings: DEFAULT_RUN_SETTINGS,
        allowPaid: true,
        env: { CI: 'true' },
      }),
    ).toThrow(/blocked in CI/)

    expect(() =>
      evaluateBudgetPreflight({
        budgetUsd: 5,
        provider: 'openai',
        model: 'gpt-4.1-mini',
        trialCount: 2,
        settings: { ...DEFAULT_RUN_SETTINGS, maxRetries: 1 },
        allowPaid: true,
        env: {},
      }),
    ).toThrow(/Automatic retries/)

    expect(() =>
      evaluateBudgetPreflight({
        budgetUsd: 0,
        provider: 'mock',
        model: 'mock-deterministic-v1',
        trialCount: 2,
        settings: DEFAULT_RUN_SETTINGS,
        env: {},
      }),
    ).toThrow(/Eval budget must be a finite USD amount/)
  })

  it('aborts mid-trial via BudgetLedger without making overspend API calls (stubbed fetch)', async () => {
    const preflight = evaluateBudgetPreflight({
      budgetUsd: 0.05,
      provider: 'openai',
      model: 'gpt-4.1-mini',
      trialCount: 1,
      settings: {
        temperature: 0,
        maxTurnsPerTrial: 3,
        maxInputTokensPerTurn: 10_000,
        maxOutputTokensPerTurn: 2_000,
        maxRetries: 0,
      },
      allowPaid: true,
      env: {},
    })

    const ledger = new BudgetLedger({
      budgetUsd: 0.01, // Tighter runtime cap than single worst-case call ($0.0072) after 1st turn spends $0.004
      provider: 'openai',
      pricing: preflight.pricing,
    })

    let fetchCalls = 0
    const stubFetch: typeof fetch = () => {
      fetchCalls += 1
      return Promise.resolve(
        new Response(
          JSON.stringify({
            usage: { prompt_tokens: 10_000, completion_tokens: 2_000 },
            choices: [
              {
                message: {
                  role: 'assistant',
                  tool_calls: [
                    {
                      id: 'call_1',
                      function: {
                        name: 'docs_search',
                        arguments: '{"query":"button"}',
                      },
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      )
    }

    const fakeToolEnv = {
      tools: [
        {
          name: 'docs_search',
          description: 'Search docs',
          inputSchema: {
            type: 'object',
            properties: { query: { type: 'string' } },
          },
        },
      ],
      mcpStamp: null,
      docsCorpusPageCount: 1,
      callTool: () => Promise.resolve({ ok: true, content: '{"hits":[]}' }),
      close: () => Promise.resolve(),
    }

    const task = EVAL_TASKS[0]
    if (!task) throw new Error('Expected EVAL_TASKS[0]')

    const outcome = await runAgentTrial({
      provider: 'openai',
      model: 'gpt-4.1-mini',
      condition: 'docs-only',
      task,
      settings: {
        temperature: 0,
        maxTurnsPerTrial: 3,
        maxInputTokensPerTurn: 10_000,
        maxOutputTokensPerTurn: 2_000,
        maxRetries: 0,
      },
      toolEnv: fakeToolEnv,
      ledger,
      worstCasePerCallUsd: preflight.worstCasePerCallUsd,
      fetchImpl: stubFetch,
      env: { OPENAI_API_KEY: 'test-stub-key' },
    })

    // Turn 1 runs ($0.0072 spent), Turn 2 sees $0.0072 + $0.0072 > $0.01 and aborts BEFORE fetch!
    expect(fetchCalls).toBe(1)
    expect(outcome.status).toBe('aborted-budget')
    expect(outcome.error).toContain('BUDGET_EXHAUSTED')
    expect(ledger.snapshot().exhausted).toBe(true)
  })
})

describe('eval task definitions and static/typecheck/build grading', () => {
  it('pins all five shipped-primitive tasks and forbids GhostDataTable on paginated-table', () => {
    expect(EVAL_TASK_SET_VERSION).toBe('1.0.0')
    expect(EVAL_TASKS.map((t) => t.id)).toEqual([
      'login-form',
      'settings-dialog',
      'async-combobox-search',
      'paginated-table',
      'validation-error-form',
    ])

    const paginatedTask = EVAL_TASKS.find((t) => t.id === 'paginated-table')
    if (!paginatedTask) {
      throw new Error('Expected paginated-table task')
    }
    expect(paginatedTask.forbiddenIdentifiers).toContain('GhostDataTable')

    const cheatingSfc = `<script setup lang="ts">
import { GhostDataTable } from '@ghostvue/vue'
</script>
<template><GhostDataTable :rows="[]" /></template>`
    const constraints = evaluateTaskConstraints(paginatedTask, cheatingSfc)
    expect(constraints.status).toBe('failed')
    expect(
      constraints.checks.find((c) => c.id === 'forbid-GhostDataTable')?.status,
    ).toBe('failed')
  })

  it('reports skipped/missing browser checks explicitly when SFC is missing or browser grading is skipped', async () => {
    const task = EVAL_TASKS[0]
    if (!task) {
      throw new Error('Expected EVAL_TASKS[0]')
    }
    const artifactDir = await makeTempDir('ghostvue-eval-empty-artifacts-')

    const missingResult = await gradeTrialOutput({
      repositoryRoot,
      task,
      sfcSource: null,
      artifactDir,
      artifactRelativeBase: 'artifacts/docs-only/login-form',
    })
    expect(missingResult.constraints.status).toBe('missing')
    expect(missingResult.typecheck.status).toBe('missing')
    expect(missingResult.behavior.counts.skipped).toBeGreaterThan(0)
    expect(missingResult.behavior.counts.passed).toBe(0)
    expect(missingResult.axe.counts.skipped).toBe(task.axeStates.length)
    expect(missingResult.visual.skippedCount).toBe(task.visualStates.length)
    expect(missingResult.visual.notice).toContain('unreviewed')
  })

  it('parses CLI flags accurately', () => {
    const parsed = parseEvalCliArgs([
      '--provider',
      'anthropic',
      '--model',
      'claude-sonnet-4-6',
      '--budget',
      '4.5',
      '--tasks',
      'login-form,paginated-table',
      '--conditions',
      'docs-only,docs+mcp',
      '--allow-paid',
      '--skip-browser',
    ])
    expect(parsed.provider).toBe('anthropic')
    expect(parsed.model).toBe('claude-sonnet-4-6')
    expect(parsed.budgetUsd).toBe(4.5)
    expect(parsed.tasks).toEqual(['login-form', 'paginated-table'])
    expect(parsed.conditions).toEqual(['docs-only', 'docs+mcp'])
    expect(parsed.allowPaid).toBe(true)
    expect(parsed.skipBrowser).toBe(true)
  })
})

/**
 * Lists what keeps an offline run from proving the reference solutions. The
 * mock provider returns each one in its docs+mcp trial, so that trial's
 * ESLint, vue-tsc and Vite results are the reference's own. They only count
 * when the trial graded exactly this task and this source.
 */
async function referenceProblems(
  report: EvalRunReport,
  runDir: string,
): Promise<string[]> {
  const problems: string[] = []
  for (const task of EVAL_TASKS) {
    const trials = report.trials.filter(
      (t) => t.condition === 'docs+mcp' && t.taskId === task.id,
    )
    const [trial] = trials
    if (!trial || trials.length > 1) {
      problems.push(
        `${task.id}: expected 1 docs+mcp trial, got ${String(trials.length)}`,
      )
      continue
    }
    if (
      trial.taskVersion !== task.version ||
      trial.taskPromptHash !== task.promptHash
    ) {
      problems.push(`${task.id}: graded another version of the task`)
    }
    const graded = trial.generatedFilePath
      ? await readFile(join(runDir, trial.generatedFilePath), 'utf8')
      : null
    if (graded !== getReferenceSolutionSfc(task.id)) {
      problems.push(`${task.id}: graded a different SFC`)
    }
    const { constraints, eslint, typecheck, build } = trial.grading
    const details = {
      constraints: constraints.checks
        .filter((check) => check.status !== 'passed')
        .map((check) => check.id),
      eslint: eslint.messages,
      typecheck: typecheck.diagnostics,
      build: build.detail ? [build.detail] : [],
    }
    const statuses = { constraints, eslint, typecheck, build }
    for (const name of [
      'constraints',
      'eslint',
      'typecheck',
      'build',
    ] as const) {
      const { status } = statuses[name]
      if (status !== 'passed' || details[name].length > 0) {
        problems.push(
          [`${task.id} ${name}: ${status}`, ...details[name]].join('\n'),
        )
      }
    }
  }
  return problems
}

describe('documentation access in the comparison arms', () => {
  // Its last API sections start about 80,000 characters into the page.
  const link = '/components/calendar'
  const lateSection = `${link}#ghostcalendargrid`

  interface DocsAnswer {
    readonly headings?: readonly string[]
    readonly content: string
    readonly nextCursor?: string
  }

  const arms = [
    {
      condition: 'docs-only',
      readTool: 'docs_read',
      connect: () => createDocsOnlyToolEnvironment({ repositoryRoot }),
    },
    {
      condition: 'docs+mcp',
      readTool: 'get_doc',
      connect: () => createMcpToolEnvironment({ repositoryRoot }),
    },
  ] as const

  describe.each(arms)('$condition', ({ connect, readTool }) => {
    let environment: EvalToolEnvironment

    beforeAll(async () => {
      environment = await connect()
    }, TYPECHECKING_TEST_TIMEOUT_MS)

    afterAll(async () => {
      await environment.close()
    })

    async function read(args: Record<string, unknown>): Promise<DocsAnswer> {
      const result = await environment.callTool(readTool, args)
      expect(result.error).toBeUndefined()
      return JSON.parse(result.content) as DocsAnswer
    }

    it('lists and reads a section past the earlier cutoff', async () => {
      const page = await read({ link })
      expect(page.headings?.join('\n')).toContain('{#ghostcalendargrid}')

      const section = await read({ link: lateSection })
      expect(section.content).toMatch(/^### GhostCalendarGrid\n/u)
      expect(section.content).not.toContain('### GhostCalendarCell')
    })

    it('says when a page goes on and serves all of it', async () => {
      const first = await read({ link })
      expect(first.nextCursor).toBeTypeOf('string')

      const parts = [first.content]
      let cursor = first.nextCursor
      while (cursor !== undefined) {
        const next = await read({ link, cursor })
        parts.push(next.content)
        cursor = next.nextCursor
      }
      const page = parts.join('\n\n')
      expect(page.length).toBeGreaterThan(EARLIER_PAGE_LIMIT)
      expect(page.indexOf('### GhostCalendarGrid')).toBeGreaterThan(
        EARLIER_PAGE_LIMIT,
      )
      expect(page).toContain('## Accessibility')
    })

    it('rejects an unknown section and a cursor of another page', async () => {
      const { nextCursor } = await read({ link })
      const results = await Promise.all([
        environment.callTool(readTool, { link: `${link}#no-such-section` }),
        environment.callTool(readTool, {
          link: '/components/select',
          cursor: nextCursor,
        }),
      ])
      expect(results.map(({ ok }) => ok)).toEqual([false, false])
      expect(results[0].content).toContain('NOT_FOUND')
      expect(results[1].content).toContain('INVALID_INPUT')
    })
  })
})

describe('mock and live evidence', () => {
  /** One trial that ends without a component, so nothing has to be graded. */
  async function runOneTrial(options: Parameters<typeof runEval>[0]) {
    const run = await runEval({
      repositoryRoot,
      tasks: ['login-form'],
      conditions: ['docs-only'],
      outDir: await makeTempDir('ghostvue-eval-evidence-'),
      skipTypecheck: true,
      skipBrowser: true,
      ...options,
    })
    return { ...run, summary: await readFile(run.summaryPath, 'utf8') }
  }

  it('keeps a mock run out of the live summary, whatever usage it reports', async () => {
    const { report, summary } = await runOneTrial({
      mockSolver: () =>
        Promise.resolve({
          sfcSource: '',
          inputTokens: 4321,
          outputTokens: 1234,
        }),
    })

    expect(report.evidence).toBe('offline-mock')
    expect(report.trials.map(({ evidence }) => evidence)).toEqual([
      'offline-mock',
    ])
    expect(report.comparisonSummary).toEqual([])
    expect(report.mockSummary).toMatchObject([
      { condition: 'docs-only', trialCount: 1 },
    ])
    expect(report.mockSummary?.[0]).not.toHaveProperty('usage')

    expect(summary).toMatch(/^# .*\(OFFLINE MOCK\)$/mu)
    expect(summary).toContain(report.evidenceNotice)
    expect(summary).toContain('No model was called')
    expect(summary).not.toMatch(/spend|5555/iu)
  })

  it('summarizes tokens and grading of a live run', async () => {
    const { report, summary } = await runOneTrial({
      provider: 'openai',
      model: 'gpt-4.1-mini',
      allowPaid: true,
      env: { OPENAI_API_KEY: 'test-stub-key' },
      fetchImpl: () =>
        Promise.resolve(
          Response.json({
            usage: { prompt_tokens: 1000, completion_tokens: 100 },
            choices: [{ message: { role: 'assistant', content: 'No code.' } }],
          }),
        ),
    })

    expect(report.evidence).toBe('live')
    expect(report.trials.map(({ evidence }) => evidence)).toEqual(['live'])
    expect(report.mockSummary).toBeUndefined()
    expect(report.comparisonSummary).toMatchObject([
      {
        condition: 'docs-only',
        trialCount: 1,
        usage: { inputTokens: 1000, outputTokens: 100, totalTokens: 1100 },
      },
    ])
    expect(summary).toMatch(/^# .*\(LIVE\)$/mu)
    expect(summary).toContain('1100 tokens across 1 call(s)')
  })
})

describe('full offline eval run (docs-only vs docs+mcp with live ghostvue-mcp stdio)', () => {
  let runsDir: string | undefined
  let offlineRun: ReturnType<typeof runEval> | undefined

  /** Ten graded trials take minutes, so the read-only tests here share them. */
  function getOfflineRun() {
    offlineRun ??= (async () => {
      runsDir = await mkdtemp(join(tmpdir(), 'ghostvue-eval-runs-'))
      return runEval({
        repositoryRoot,
        provider: 'mock',
        mockProfile: 'comparison',
        outDir: runsDir,
        runId: 'test-run-001',
        skipBrowser: true,
        ensureMcpBuilt: true,
      })
    })()
    return offlineRun
  }

  afterAll(async () => {
    if (runsDir) await rm(runsDir, { recursive: true, force: true })
  })

  it(
    'passes ESLint, vue-tsc typecheck, and Vite build on all five reference SFCs',
    async () => {
      const { report, resultsPath } = await getOfflineRun()
      expect(await referenceProblems(report, dirname(resultsPath))).toEqual([])
    },
    TYPECHECKING_TEST_TIMEOUT_MS,
  )

  it(
    'does not accept a broken reference, another task or another SFC as proof',
    async () => {
      const { report, resultsPath } = await getOfflineRun()
      const runDir = dirname(resultsPath)
      const problemsWith = (
        change: (
          trial: EvalRunReport['trials'][number],
        ) => EvalRunReport['trials'][number],
      ) =>
        referenceProblems(
          {
            ...report,
            trials: report.trials.map((trial) =>
              trial.condition === 'docs+mcp' && trial.taskId === 'login-form'
                ? change(trial)
                : trial,
            ),
          },
          runDir,
        )

      expect(
        await problemsWith((trial) => ({
          ...trial,
          grading: {
            ...trial.grading,
            typecheck: {
              status: 'failed',
              errorCount: 1,
              diagnostics: ['TS2322: broken reference'],
            },
          },
        })),
      ).toEqual(['login-form typecheck: failed\nTS2322: broken reference'])
      expect(
        await problemsWith((trial) => ({
          ...trial,
          taskId: 'settings-dialog',
        })),
      ).toEqual([
        'login-form: expected 1 docs+mcp trial, got 0',
        'settings-dialog: expected 1 docs+mcp trial, got 2',
      ])
      expect(
        await problemsWith((trial) => ({ ...trial, taskPromptHash: 'other' })),
      ).toEqual(['login-form: graded another version of the task'])
      expect(
        await problemsWith((trial) => ({
          ...trial,
          generatedFilePath:
            'generated/docs+mcp/settings-dialog/TaskOutput.vue',
        })),
      ).toEqual(['login-form: graded a different SFC'])
    },
    TYPECHECKING_TEST_TIMEOUT_MS,
  )

  it(
    'runs both comparison conditions across all 5 tasks, records MCP stamp & separate dimensions, and writes per-run artifacts',
    async () => {
      const { report, resultsPath, summaryPath } = await getOfflineRun()

      expect(existsSync(resultsPath)).toBe(true)
      expect(existsSync(summaryPath)).toBe(true)
      expect(report.runId).toBe('test-run-001')
      expect(report.budget.budgetUsd).toBe(5)
      expect(report.budget.spentUsd).toBe(0)
      expect(report.environment.mcp?.assetBundleId).toMatch(/^sha256:/)
      expect(report.trials).toHaveLength(10)

      expect(report.evidence).toBe('offline-mock')
      expect(report.comparisonSummary).toEqual([])
      const docsOnlySummary = report.mockSummary?.find(
        (s) => s.condition === 'docs-only',
      )
      const docsMcpSummary = report.mockSummary?.find(
        (s) => s.condition === 'docs+mcp',
      )
      expect(docsMcpSummary?.typecheckPassed).toBe(5)
      expect(docsMcpSummary?.eslintPassed).toBe(5)
      expect(docsMcpSummary?.constraintsPassed).toBe(5)
      expect(docsMcpSummary?.buildPassed).toBe(5)

      // In comparison profile, docs-only uses GhostDataTable on paginated-table & unknown prop on validation-error-form.
      expect(docsOnlySummary?.constraintsPassed).toBeLessThan(5)
      expect(docsOnlySummary?.eslintPassed).toBeLessThan(5)

      // Verify docs+mcp trials actually invoked the live MCP stdio tools.
      const mcpTrial = report.trials.find(
        (t) =>
          t.condition === 'docs+mcp' && t.taskId === 'async-combobox-search',
      )
      expect(
        mcpTrial?.toolTrace.some((step) => step.tool === 'get_component'),
      ).toBe(true)
      expect(mcpTrial?.toolTrace.every((step) => step.ok)).toBe(true)

      const summaryMarkdown = await readFile(summaryPath, 'utf8')
      expect(summaryMarkdown).toContain('Harness check (separate dimensions)')
      expect(summaryMarkdown).toContain('unreviewed')
    },
    TYPECHECKING_TEST_TIMEOUT_MS,
  )
})
