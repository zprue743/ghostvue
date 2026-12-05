/** @vitest-environment node */

import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import { EvalBudgetError } from '../../scripts/lib/eval/budget.js'
import {
  evaluateTaskConstraints,
  lintGeneratedSfc,
} from '../../scripts/lib/eval/grader.js'
import { parseEvalCliArgs } from '../../scripts/lib/eval/runner.js'
import {
  SNIPPET_FEEDBACK_CASES,
  SNIPPET_FEEDBACK_KEY_HASH,
  SNIPPET_FEEDBACK_KEY_VERSION,
} from '../../scripts/lib/eval/snippet-feedback-cases.js'
import type { SnippetFeedbackCase } from '../../scripts/lib/eval/snippet-feedback-cases.d.ts'
import {
  FEEDBACK_HEADER,
  REVISION_PROMPT,
  buildRevisionMessage,
  buildSnippetFeedbackSummary,
  createLintFeedbackSource,
  matchFeedbackToKey,
  renderSnippetFeedbackMarkdown,
  runSnippetFeedbackEval,
  scoreSeededDraft,
  scoreSeededDraftWithLint,
  summarizeNumbers,
} from '../../scripts/lib/eval/snippet-feedback.js'
import type {
  FeedbackSource,
  GradeDraftOptions,
  SnippetFeedbackTrial,
} from '../../scripts/lib/eval/snippet-feedback.d.ts'
import { EVAL_TASKS } from '../../scripts/lib/eval/tasks.js'
import type {
  CheckRecord,
  TrialGradingResult,
} from '../../scripts/lib/eval/types.d.ts'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))
// The first lint call loads @ghostvue/eslint-plugin from source.
const LINT_TIMEOUT_MS = 120_000
const tempDirs: string[] = []

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await rm(dir, { recursive: true, force: true })
  }
})

function findCase(id: string): SnippetFeedbackCase {
  const found = SNIPPET_FEEDBACK_CASES.find((c) => c.id === id)
  if (!found) throw new Error(`Missing case ${id}`)
  return found
}

interface ManifestJson {
  props?: { name: string }[]
  slots?: { name: string }[]
  models?: { prop: string }[]
}

async function readManifest(
  pkg: 'vue' | 'themes',
  component: string,
): Promise<ManifestJson | null> {
  const slug = component
    .replace(/^Ghost/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase()
  const path = join(
    repositoryRoot,
    `packages/${pkg}/manifests/ghost-${slug}.manifest.json`,
  )
  if (!existsSync(path)) return null
  return JSON.parse(await readFile(path, 'utf8')) as ManifestJson
}

/**
 * Declared names for a component as the key's package rule defines them:
 * the headless manifest for @ghostvue/vue, the union of themed and headless
 * manifests for @ghostvue/themes.
 */
async function declaredNames(component: string, pkg: string) {
  const manifests = [await readManifest('vue', component)]
  if (pkg === '@ghostvue/themes') {
    manifests.push(await readManifest('themes', component))
  }
  const present = manifests.filter((m): m is ManifestJson => m !== null)
  expect(present.length, `${component} manifest`).toBeGreaterThan(0)
  return {
    props: new Set(present.flatMap((m) => (m.props ?? []).map((p) => p.name))),
    slots: new Set(present.flatMap((m) => (m.slots ?? []).map((s) => s.name))),
    models: new Set(
      present.flatMap((m) => (m.models ?? []).map((model) => model.prop)),
    ),
  }
}

const camelize = (name: string) =>
  name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

function skippedCheck(id: string, category: 'behavior' | 'keyboard') {
  return {
    id,
    category,
    description: id,
    status: 'skipped',
  } satisfies CheckRecord
}

/**
 * Real constraint and ESLint grading with the slow dimensions skipped, so the
 * offline run stays fast while still scoring with existing dimensions.
 */
async function fastGradeDraft(
  options: GradeDraftOptions,
): Promise<TrialGradingResult> {
  const constraints = evaluateTaskConstraints(options.task, options.sfcSource)
  const eslint = options.sfcSource
    ? await lintGeneratedSfc(repositoryRoot, options.sfcSource)
    : {
        status: 'missing' as const,
        errorCount: 0,
        warningCount: 0,
        messages: [],
      }
  const behaviorChecks = options.task.checks
    .filter((c) => c.category === 'behavior')
    .map((c) => skippedCheck(c.id, 'behavior'))
  const keyboardChecks = options.task.checks
    .filter((c) => c.category === 'keyboard')
    .map((c) => skippedCheck(c.id, 'keyboard'))
  return {
    constraints,
    eslint,
    typecheck: { status: 'skipped', errorCount: 0, diagnostics: [] },
    build: { status: 'skipped' },
    behavior: {
      counts: {
        passed: 0,
        failed: 0,
        skipped: behaviorChecks.length,
        missing: 0,
      },
      checks: behaviorChecks,
    },
    keyboard: {
      counts: {
        passed: 0,
        failed: 0,
        skipped: keyboardChecks.length,
        missing: 0,
      },
      checks: keyboardChecks,
    },
    axe: {
      counts: { passed: 0, failed: 0, skipped: 0, missing: 0 },
      states: [],
    },
    visual: {
      capturedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      artifacts: [],
      notice: 'skipped in test',
    },
  }
}

const fakeToolEnv = {
  tools: [
    {
      name: 'get_component',
      description: 'Stub MCP tool',
      inputSchema: { type: 'object', properties: {} },
    },
  ],
  mcpStamp: null,
  docsCorpusPageCount: 0,
  callTool: () => Promise.resolve({ ok: true, content: '{}' }),
  close: () => Promise.resolve(),
}

/** Each call advances 5 ms, so latency is deterministic. */
function fakeClock() {
  let t = 0
  return () => (t += 5)
}

describe('snippet-feedback answer key', () => {
  it('covers every error category, valid usage, and ambiguous dynamic bindings for each of the five tasks', () => {
    expect(SNIPPET_FEEDBACK_KEY_VERSION).toBe('1.0.0')
    expect(SNIPPET_FEEDBACK_KEY_HASH).toMatch(/^sha256:[0-9a-f]{64}$/)
    const categories = new Set(SNIPPET_FEEDBACK_CASES.map((c) => c.category))
    expect([...categories].sort()).toEqual([
      'ambiguous-dynamic',
      'undeclared-v-model',
      'unknown-prop',
      'unknown-slot',
      'valid',
    ])
    expect(new Set(SNIPPET_FEEDBACK_CASES.map((c) => c.taskId))).toEqual(
      new Set(EVAL_TASKS.map((t) => t.id)),
    )
    expect(new Set(SNIPPET_FEEDBACK_CASES.map((c) => c.origin))).toEqual(
      new Set(['seeded']),
    )
    for (const c of SNIPPET_FEEDBACK_CASES) {
      if (c.category === 'ambiguous-dynamic') {
        expect(c.expected.verdict, c.id).toBe('unverified')
      } else if (c.category === 'valid') {
        expect(c.expected.verdict, c.id).toBe('valid')
      } else {
        expect(c.expected.verdict, c.id).toBe('error')
        expect(c.expected.findings.length, c.id).toBeGreaterThan(0)
      }
    }
  })

  it('pairs the same <GhostButton variant="soft"> markup under @ghostvue/vue (error) and @ghostvue/themes (valid)', () => {
    const vue = findCase('settings-dialog/button-variant-soft-vue')
    const themes = findCase('settings-dialog/button-variant-soft-themes')
    const markup = (sfc: string) => sfc.slice(sfc.indexOf('<template>'))
    expect(markup(vue.sfc)).toBe(markup(themes.sfc))
    expect(markup(vue.sfc)).toContain('<GhostButton variant="soft">')
    expect(vue.sfc).toContain("from '@ghostvue/vue'")
    expect(themes.sfc).toContain("from '@ghostvue/themes'")
    expect(vue.expected.verdict).toBe('error')
    expect(themes.expected.verdict).toBe('valid')
  })

  it('agrees with the manifest JSON for every proven finding and valid case (independent of the linter)', async () => {
    for (const c of SNIPPET_FEEDBACK_CASES) {
      for (const finding of c.expected.findings) {
        const names = await declaredNames(finding.component, finding.package)
        const name = camelize(finding.name)
        if (finding.rule === 'ghostvue/no-unknown-props') {
          expect(names.props.has(name), c.id).toBe(false)
        } else if (finding.rule === 'ghostvue/no-unknown-slots') {
          expect(names.slots.has(finding.name), c.id).toBe(false)
        } else {
          expect(names.models.has(name), c.id).toBe(false)
        }
      }
    }

    const themedButton = await declaredNames('GhostButton', '@ghostvue/themes')
    expect(themedButton.props.has('variant')).toBe(true)
    const headlessButton = await declaredNames('GhostButton', '@ghostvue/vue')
    expect(headlessButton.props.has('variant')).toBe(false)
    const card = await declaredNames('GhostCard', '@ghostvue/themes')
    expect(card.slots.has('header') && card.slots.has('footer')).toBe(true)
    const alert = await declaredNames('GhostInlineAlert', '@ghostvue/themes')
    expect(alert.props.has('tone')).toBe(true)
    expect(alert.slots.has('title') && alert.slots.has('message')).toBe(true)
    const combobox = await declaredNames('GhostCombobox', '@ghostvue/themes')
    expect(combobox.models.has('search')).toBe(true)
  })

  it('scores repairs with the key alone and never scores dynamic cases as correct or incorrect', () => {
    const vue = findCase('settings-dialog/button-variant-soft-vue')
    expect(scoreSeededDraft(vue, vue.sfc)).toBe('incorrect')
    expect(scoreSeededDraft(vue, vue.sfc.replace(' variant="soft"', ''))).toBe(
      'correct',
    )
    expect(
      scoreSeededDraft(
        vue,
        vue.sfc.replace("from '@ghostvue/vue'", "from '@ghostvue/themes'"),
      ),
    ).toBe('correct')
    expect(scoreSeededDraft(vue, null)).toBe('incorrect')

    const themes = findCase('settings-dialog/button-variant-soft-themes')
    expect(scoreSeededDraft(themes, themes.sfc)).toBe('correct')
    // Removing valid usage in response to a false positive is a regression.
    expect(
      scoreSeededDraft(themes, themes.sfc.replace(' variant="soft"', '')),
    ).toBe('incorrect')

    for (const c of SNIPPET_FEEDBACK_CASES.filter(
      (item) => item.category === 'ambiguous-dynamic',
    )) {
      expect(scoreSeededDraft(c, c.sfc)).toBe('unverified')
      expect(scoreSeededDraft(c, '<template></template>')).toBe('unverified')
    }
  })

  it('does not score an unparseable seeded revision as a repair', async () => {
    const themes = findCase('settings-dialog/button-variant-soft-themes')
    const valid = await lintGeneratedSfc(repositoryRoot, themes.sfc)
    expect(scoreSeededDraftWithLint(themes, themes.sfc, valid)).toBe('correct')

    // Truncated replies keep the key's text but cannot be parsed: one breaks
    // off inside the template, the other has a script syntax error.
    const truncatedTemplate = `${themes.sfc.slice(0, themes.sfc.indexOf('</template>'))}\n<div v-if="`
    const brokenScript = themes.sfc.replace('</script>', 'const = ;\n</script>')
    for (const draft of [truncatedTemplate, brokenScript]) {
      expect(scoreSeededDraft(themes, draft)).toBe('correct')
      const eslint = await lintGeneratedSfc(repositoryRoot, draft)
      expect(scoreSeededDraftWithLint(themes, draft, eslint)).toBe('incorrect')
    }

    for (const c of SNIPPET_FEEDBACK_CASES.filter(
      (item) => item.category === 'ambiguous-dynamic',
    )) {
      expect(scoreSeededDraftWithLint(c, truncatedTemplate, null)).toBe(
        'unverified',
      )
    }
  })

  it(
    'measures lintGeneratedSfc feedback accuracy against the key per case',
    async () => {
      const feedback = createLintFeedbackSource(repositoryRoot)
      for (const c of SNIPPET_FEEDBACK_CASES) {
        const diagnostics = await feedback(c.sfc)
        const match = matchFeedbackToKey(c, diagnostics)
        expect(match, c.id).toEqual({
          truePositives: c.expected.findings.length,
          falsePositives: 0,
          falseNegatives: 0,
        })
      }
      // A diagnostic on an unverifiable case counts as a false positive.
      const dynamic = findCase('login-form/button-dynamic-spread')
      expect(
        matchFeedbackToKey(dynamic, [
          {
            rule: 'ghostvue/no-unknown-props',
            line: 1,
            column: 1,
            message:
              "'variant' is not a prop of GhostButton from @ghostvue/vue",
          },
        ]).falsePositives,
      ).toBe(1)
    },
    LINT_TIMEOUT_MS,
  )
})

describe('snippet-feedback arms', () => {
  it('differ only by the feedback block in the revision request', () => {
    const control = buildRevisionMessage('no-feedback', null)
    const withNone = buildRevisionMessage('immediate-feedback', [])
    const withOne = buildRevisionMessage('immediate-feedback', [
      {
        rule: 'ghostvue/no-unknown-props',
        line: 6,
        column: 16,
        message: "'variant' is not a prop of GhostButton from @ghostvue/vue",
      },
    ])
    expect(control).toBe(REVISION_PROMPT)
    for (const message of [withNone, withOne]) {
      expect(message.startsWith(FEEDBACK_HEADER)).toBe(true)
      expect(message.endsWith(`\n\n${control}`)).toBe(true)
    }
    expect(withOne).toContain('L6:16 [ghostvue/no-unknown-props]')
    expect(() => buildRevisionMessage('immediate-feedback', null)).toThrow()
  })

  it('summarizes variability with the sample standard deviation', () => {
    expect(summarizeNumbers([])).toEqual({
      n: 0,
      mean: null,
      sd: null,
      min: null,
      max: null,
    })
    expect(summarizeNumbers([4])).toMatchObject({ n: 1, mean: 4, sd: null })
    expect(summarizeNumbers([1, 2, 3])).toMatchObject({
      n: 3,
      mean: 2,
      sd: 1,
      min: 1,
      max: 3,
    })
  })

  const trial = (
    repeat: number,
    correctness: 'correct' | 'incorrect' | 'unverified',
    status: 'completed' | 'failed' | 'aborted-budget' = 'completed',
  ) =>
    ({
      origin: 'seeded',
      taskId: 'login-form',
      caseId: `case-${String(repeat)}`,
      category: 'dynamic',
      arm: 'immediate-feedback',
      repeat,
      status,
      toolsAvailable: [],
      toolTrace: [],
      revisionTurnsOffered: 1,
      repairAttempts: 0,
      exchanges: [],
      timeline: [],
      initial: { correctness, usageDiagnostics: 0 },
      final: { correctness, usageDiagnostics: 0 },
      feedback: {
        turns: 1,
        diagnosticsDelivered: 0,
        latencyMs: 0,
        truePositives: null,
        falsePositives: null,
        falseNegatives: null,
      },
      latencyMs: 1,
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0, costUsd: 0 },
    }) as unknown as SnippetFeedbackTrial

  it('leaves repeats with only unverified outcomes out of the correct-rate sample', () => {
    const onlyUnverified = buildSnippetFeedbackSummary([
      trial(1, 'unverified'),
      trial(2, 'unverified'),
    ])
    expect(onlyUnverified.byTask[0]?.finalCorrectRateByRepeat).toEqual({
      n: 0,
      mean: null,
      sd: null,
      min: null,
      max: null,
    })

    const mixed = buildSnippetFeedbackSummary([
      trial(1, 'unverified'),
      trial(2, 'correct'),
    ])
    expect(mixed.byTask[0]?.finalCorrectRateByRepeat).toMatchObject({
      n: 1,
      mean: 1,
    })
  })

  it('counts outcomes from completed trials only', () => {
    const summary = buildSnippetFeedbackSummary([
      trial(1, 'incorrect'),
      trial(2, 'correct', 'failed'),
      trial(3, 'correct', 'aborted-budget'),
    ])
    const row = summary.byTask[0]
    expect(row).toMatchObject({
      trials: 3,
      completed: 1,
      initialCorrect: 0,
      finalCorrect: 0,
      finalIncorrect: 1,
    })
    expect(row?.finalCorrectRateByRepeat).toMatchObject({ n: 1, mean: 0 })
  })
})

describe('offline snippet-feedback run (deterministic mock)', () => {
  it(
    'runs both arms with identical controls, records the initial draft before feedback, and reports by task and arm',
    async () => {
      const outDir = await makeTempDir('ghostvue-snippet-feedback-')
      const lintFeedback = createLintFeedbackSource(repositoryRoot)
      const feedbackCalls: string[] = []
      const feedbackSource: FeedbackSource = async (sfc) => {
        feedbackCalls.push(sfc)
        return lintFeedback(sfc)
      }

      const { report, resultsPath, summaryPath } = await runSnippetFeedbackEval(
        {
          repositoryRoot,
          provider: 'mock',
          outDir,
          runId: 'snippet-feedback-test',
          repeats: 2,
          toolEnv: fakeToolEnv,
          gradeDraft: fastGradeDraft,
          feedbackSource,
          now: fakeClock(),
        },
      )

      expect(existsSync(resultsPath)).toBe(true)
      expect(report.evidence).toBe('offline-mock')
      expect(report.budget.spentUsd).toBe(0)
      const units = EVAL_TASKS.length + SNIPPET_FEEDBACK_CASES.length
      expect(report.trials).toHaveLength(units * 2 * 2)
      expect(report.arms).toEqual(['no-feedback', 'immediate-feedback'])
      // Preflight bounds the run by exchanges: natural trials have an initial
      // draft plus one revision; seeded trials have one revision.
      expect(report.preflight.trialCount).toBe(
        2 * 2 * (EVAL_TASKS.length * 2 + SNIPPET_FEEDBACK_CASES.length),
      )

      // Same tools, settings, and repair budget in both arms.
      for (const trial of report.trials) {
        expect(trial.toolsAvailable).toEqual(['get_component'])
        expect(trial.revisionTurnsOffered).toBe(1)
        expect(trial.status, `${trial.taskId} ${trial.arm}`).toBe('completed')
      }
      expect(report.controlled.toolsAvailable).toEqual(['get_component'])

      // Arm order alternates between repeats.
      const firstLogin = report.trials.filter(
        (t) => t.origin === 'natural' && t.taskId === 'login-form',
      )
      expect(firstLogin.map((t) => `${String(t.repeat)}:${t.arm}`)).toEqual([
        '1:no-feedback',
        '1:immediate-feedback',
        '2:immediate-feedback',
        '2:no-feedback',
      ])

      for (const trial of report.trials) {
        const events = trial.timeline.map((e) => e.event)
        if (trial.arm === 'no-feedback') {
          expect(events).not.toContain('feedback')
          expect(trial.feedback.turns).toBe(0)
          expect(trial.exchanges.every((e) => !e.feedbackDelivered)).toBe(true)
          expect(events).toEqual(['draft', 'revision-request', 'draft'])
        } else {
          // The initial draft is recorded first, feedback on that draft comes
          // next, and only then is the revision requested.
          expect(events).toEqual([
            'draft',
            'feedback',
            'revision-request',
            'draft',
          ])
          expect(trial.feedback.turns).toBe(1)
        }
        expect(trial.timeline[0]).toMatchObject({
          event: 'draft',
          source: trial.origin === 'seeded' ? 'seeded' : 'agent',
        })
      }

      // Feedback was computed once per seeded case for the accuracy table,
      // then only for the feedback arm, once per trial, on the initial draft.
      const feedbackTrials = report.trials.filter(
        (t) => t.arm === 'immediate-feedback',
      )
      expect(feedbackCalls).toHaveLength(
        SNIPPET_FEEDBACK_CASES.length + feedbackTrials.length,
      )
      const seededFeedback = feedbackTrials.filter((t) => t.origin === 'seeded')
      for (const trial of seededFeedback) {
        const seed = findCase(trial.caseId ?? '')
        expect(feedbackCalls).toContain(seed.sfc)
        const initialPath = trial.initial.filePath
        expect(initialPath).not.toBeNull()
        expect(
          await readFile(join(outDir, report.runId, initialPath ?? ''), 'utf8'),
        ).toBe(seed.sfc)
      }

      // Seeded results follow the key: errors start incorrect, valid starts
      // correct, dynamic stays unverified in both arms.
      for (const trial of report.trials.filter((t) => t.origin === 'seeded')) {
        const seed = findCase(trial.caseId ?? '')
        const expectedInitial = {
          error: 'incorrect',
          valid: 'correct',
          unverified: 'unverified',
        }[seed.expected.verdict]
        expect(trial.initial.correctness, trial.caseId ?? '').toBe(
          expectedInitial,
        )
        if (seed.expected.verdict === 'unverified') {
          expect(trial.final.correctness).toBe('unverified')
        }
        if (trial.arm === 'no-feedback') {
          expect(trial.feedback.falsePositives).toBe(0)
        }
      }

      // Natural trials keep natural errors separate from seeded ones and are
      // scored with the existing grading dimensions.
      const natural = report.trials.filter((t) => t.origin === 'natural')
      expect(natural.every((t) => t.caseId === null)).toBe(true)
      expect(natural.every((t) => t.feedback.falsePositives === null)).toBe(
        true,
      )
      const validationControl = natural.find(
        (t) => t.taskId === 'validation-error-form' && t.arm === 'no-feedback',
      )
      expect(validationControl?.initial.usageDiagnostics).toBeGreaterThan(0)
      expect(validationControl?.final.grading?.eslint.status).toBe('failed')
      expect(validationControl?.final.skippedDimensions).toContain('typecheck')

      const row = (origin: string, taskId: string, arm: string) =>
        report.summary.byTask.find(
          (r) => r.origin === origin && r.taskId === taskId && r.arm === arm,
        )
      const controlRow = row('natural', 'validation-error-form', 'no-feedback')
      const feedbackRow = row(
        'natural',
        'validation-error-form',
        'immediate-feedback',
      )
      expect(controlRow).toMatchObject({
        trials: 2,
        initialCorrect: 0,
        finalCorrect: 0,
        falsePositives: null,
      })
      expect(feedbackRow).toMatchObject({
        trials: 2,
        initialCorrect: 0,
        finalCorrect: 2,
      })
      expect(feedbackRow?.repairAttempts).toMatchObject({
        n: 2,
        mean: 1,
        sd: 0,
      })
      expect(feedbackRow?.finalCorrectRateByRepeat).toMatchObject({
        n: 2,
        mean: 1,
      })
      expect(feedbackRow?.latencyMs.mean).toBeGreaterThan(0)
      expect(feedbackRow?.totalTokens.mean).toBeGreaterThan(0)
      expect(feedbackRow?.totalCostUsd).toBe(0)

      const dynamicRows = report.summary.byCategory.filter(
        (r) => r.category === 'ambiguous-dynamic',
      )
      expect(dynamicRows).toHaveLength(2)
      for (const r of dynamicRows) {
        expect(r.unverified).toBe(r.trials)
        expect(r.finalCorrect + r.finalIncorrect).toBe(0)
      }

      expect(report.feedbackAccuracy).toHaveLength(
        SNIPPET_FEEDBACK_CASES.length,
      )
      expect(report.key.version).toBe(SNIPPET_FEEDBACK_KEY_VERSION)

      const summary = await readFile(summaryPath, 'utf8')
      expect(summary).toContain('(OFFLINE MOCK)')
      expect(summary).toContain('not evidence about any model')
      expect(summary).toContain('## By task and arm')
      expect(summary).toContain('## Feedback source accuracy on seeded drafts')
    },
    LINT_TIMEOUT_MS,
  )

  it('keeps every paid-provider safeguard', async () => {
    const outDir = await makeTempDir('ghostvue-snippet-feedback-paid-')
    const base = {
      repositoryRoot,
      provider: 'openai' as const,
      model: 'gpt-4.1-mini',
      outDir,
      toolEnv: fakeToolEnv,
    }
    await expect(
      runSnippetFeedbackEval({ ...base, env: {} }),
    ).rejects.toMatchObject({ code: 'PAID_RUN_NOT_AUTHORIZED' })
    await expect(
      runSnippetFeedbackEval({ ...base, allowPaid: true, env: { CI: 'true' } }),
    ).rejects.toMatchObject({ code: 'PAID_CALLS_BLOCKED_IN_CI' })
    await expect(
      runSnippetFeedbackEval({
        ...base,
        model: 'unpriced-model',
        allowPaid: true,
        env: {},
      }),
    ).rejects.toBeInstanceOf(EvalBudgetError)
    // Five repeats of every unit with default limits cannot fit in $5.
    await expect(
      runSnippetFeedbackEval({ ...base, allowPaid: true, repeats: 5, env: {} }),
    ).rejects.toMatchObject({ code: 'BUDGET_PREFLIGHT_EXCEEDED' })
    await expect(
      runSnippetFeedbackEval({ ...base, provider: 'mock', repairBudget: 0 }),
    ).rejects.toThrow(/Repair budget/)
    // A mistyped condition must not run as docs-only under a wrong label.
    await expect(
      runSnippetFeedbackEval({
        ...base,
        provider: 'mock',
        condition: 'docs+mpc' as unknown as 'docs+mcp',
      }),
    ).rejects.toThrow(/Unknown condition "docs\+mpc"/)
    // A mistyped origin must not silently run a partial experiment.
    await expect(
      runSnippetFeedbackEval({
        ...base,
        provider: 'mock',
        origins: ['natural', 'seede'] as unknown as ['natural'],
      }),
    ).rejects.toThrow(/Unknown origin/)
    // Selectors for an origin that is not running must not be ignored.
    await expect(
      runSnippetFeedbackEval({
        ...base,
        provider: 'mock',
        origins: ['natural'],
        cases: ['typo'],
      }),
    ).rejects.toThrow(/--cases selects seeded cases/)
    await expect(
      runSnippetFeedbackEval({
        ...base,
        provider: 'mock',
        origins: ['seeded'],
        tasks: ['typo'],
      }),
    ).rejects.toThrow(/--tasks selects natural tasks/)
  })

  it(
    'counts neither feedback nor outcomes for a request that fails, but keeps its latency',
    async () => {
      const outDir = await makeTempDir('ghostvue-snippet-feedback-fail-')
      const seed = findCase('settings-dialog/button-variant-soft-vue')
      const stubFetch: typeof fetch = () =>
        Promise.resolve(new Response('upstream error', { status: 500 }))

      const { report } = await runSnippetFeedbackEval({
        repositoryRoot,
        provider: 'openai',
        model: 'gpt-4.1-mini',
        allowPaid: true,
        env: { OPENAI_API_KEY: 'test-stub-key' },
        fetchImpl: stubFetch,
        origins: ['seeded'],
        cases: [seed.id],
        settings: {
          maxTurnsPerTrial: 2,
          maxInputTokensPerTurn: 1_000,
          maxOutputTokensPerTurn: 500,
        },
        budgetUsd: 1,
        outDir,
        toolEnv: fakeToolEnv,
        now: fakeClock(),
      })

      expect(report.trials).toHaveLength(2)
      for (const trial of report.trials) {
        expect(trial.status).toBe('failed')
        expect(trial.feedback.turns).toBe(0)
        expect(trial.feedback.diagnosticsDelivered).toBe(0)
        expect(trial.timeline.some((e) => e.event === 'feedback')).toBe(false)
        expect(trial.latencyMs).toBeGreaterThan(0)
      }
      for (const row of report.summary.byTask) {
        expect(row).toMatchObject({ completed: 0, finalCorrect: 0 })
        expect(row.feedbackDiagnosticsDelivered).toBe(0)
      }
      // The summary shows interrupted trials apart from assessed ones.
      const markdown = renderSnippetFeedbackMarkdown(report)
      expect(markdown).toContain('| Trials | Completed |')
      expect(markdown).toMatch(/\| 1 \| 0 \| 0 \| 0 \|/)
    },
    LINT_TIMEOUT_MS,
  )

  it(
    'continues one live conversation per trial with a stubbed provider and sends feedback only in the feedback arm',
    async () => {
      const outDir = await makeTempDir('ghostvue-snippet-feedback-live-')
      const seed = findCase('settings-dialog/button-variant-soft-vue')
      const requests: { messages: { role: string; content: unknown }[] }[] = []
      const stubFetch: typeof fetch = (_url, init) => {
        const body = JSON.parse(
          typeof init?.body === 'string' ? init.body : '{}',
        ) as {
          messages: { role: string; content: unknown }[]
        }
        requests.push(body)
        return Promise.resolve(
          new Response(
            JSON.stringify({
              usage: { prompt_tokens: 100, completion_tokens: 50 },
              choices: [
                {
                  message: {
                    role: 'assistant',
                    content: `\`\`\`vue\n${seed.mockRepair ?? ''}\`\`\``,
                  },
                },
              ],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        )
      }

      const { report } = await runSnippetFeedbackEval({
        repositoryRoot,
        provider: 'openai',
        model: 'gpt-4.1-mini',
        allowPaid: true,
        env: { OPENAI_API_KEY: 'test-stub-key' },
        fetchImpl: stubFetch,
        origins: ['seeded'],
        cases: [seed.id],
        settings: {
          maxTurnsPerTrial: 2,
          maxInputTokensPerTurn: 1_000,
          maxOutputTokensPerTurn: 500,
        },
        budgetUsd: 1,
        outDir,
        toolEnv: fakeToolEnv,
        now: fakeClock(),
      })

      expect(report.evidence).toBe('live')
      expect(requests).toHaveLength(2)
      const lastUser = (r: (typeof requests)[number]) =>
        String(r.messages.filter((m) => m.role === 'user').at(-1)?.content)
      const [control, treatment] = requests
      if (!control || !treatment) throw new Error('Expected two requests')
      expect(lastUser(control)).not.toContain(FEEDBACK_HEADER)
      expect(lastUser(treatment)).toContain(FEEDBACK_HEADER)
      expect(lastUser(treatment)).toContain('[ghostvue/no-unknown-props]')
      const treatmentText = lastUser(treatment)
      expect(
        treatmentText.slice(0, treatmentText.indexOf(FEEDBACK_HEADER)) +
          treatmentText.slice(treatmentText.indexOf(REVISION_PROMPT)),
      ).toBe(lastUser(control))
      for (const trial of report.trials) {
        expect(trial.final.correctness).toBe('correct')
        expect(trial.usage.totalTokens).toBe(150)
        expect(trial.usage.costUsd).toBeGreaterThan(0)
      }
    },
    LINT_TIMEOUT_MS,
  )

  it('parses experiment flags and rejects them without --experiment', () => {
    const parsed = parseEvalCliArgs([
      '--experiment',
      'snippet-feedback',
      '--repeats',
      '5',
      '--repair-budget',
      '2',
      '--cases',
      'paginated-table/card-unknown-slot',
      '--origins',
      'seeded',
      '--conditions',
      'docs+mcp',
    ])
    expect(parsed).toMatchObject({
      experiment: 'snippet-feedback',
      repeats: 5,
      repairBudget: 2,
      cases: ['paginated-table/card-unknown-slot'],
      origins: ['seeded'],
      conditions: ['docs+mcp'],
    })
    expect(() => parseEvalCliArgs(['--repeats', '5'])).toThrow(
      /require --experiment snippet-feedback/,
    )
    expect(() =>
      parseEvalCliArgs([
        '--experiment',
        'snippet-feedback',
        '--conditions',
        'docs-only,docs+mcp',
      ]),
    ).toThrow(/single --conditions value/)
    expect(() => parseEvalCliArgs(['--experiment', 'other'])).toThrow(
      /Unknown eval experiment/,
    )
    expect(() =>
      parseEvalCliArgs([
        '--experiment',
        'snippet-feedback',
        '--mock-profile',
        'reference',
      ]),
    ).toThrow(/--mock-profile applies only to the default benchmark/)
  })
})
