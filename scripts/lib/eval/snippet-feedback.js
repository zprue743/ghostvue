/**
 * Snippet-feedback experiment (`pnpm eval --experiment snippet-feedback`).
 *
 * Measures whether immediate GhostVue usage feedback on a draft helps an agent
 * produce correct code. Two arms run under one comparison condition (default
 * `docs+mcp`) with the same tools, model settings, prompts, fixtures, package
 * versions, and repair budget:
 *
 * - `no-feedback`: after each draft the agent is asked to review and return
 *   its final component.
 * - `immediate-feedback`: the same request, preceded by the result of a
 *   static check of that draft for unknown props, unknown slots, and
 *   undeclared `v-model` (by default `lintGeneratedSfc()`).
 *
 * The revision request text is identical in both arms; the feedback block is
 * the only difference. The initial draft is recorded before any feedback is
 * computed, and both arms get exactly `repairBudget` revision turns.
 *
 * This module is test-only tooling. It adds no MCP tool and no dependency;
 * feedback is delivered as harness text, not through the MCP server.
 */
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'

import { parse as parseSfc } from 'vue/compiler-sfc'

import {
  BudgetLedger,
  DEFAULT_MAX_BUDGET_USD,
  DEFAULT_RUN_SETTINGS,
  EvalBudgetError,
  evaluateBudgetPreflight,
} from './budget.js'
import { gradeTrialOutput, lintGeneratedSfc } from './grader.js'
import {
  createDocsOnlyToolEnvironment,
  createMcpToolEnvironment,
} from './mcp-client.js'
import {
  buildSystemPrompt,
  createLiveAgentSession,
  extractVueSfc,
} from './providers.js'
import {
  getMockDocsOnlyBaselineSfc,
  getReferenceSolutionSfc,
} from './reference-solutions.js'
import { collectEnvironmentMetadata } from './runner.js'
import {
  SNIPPET_FEEDBACK_KEY_HASH,
  SNIPPET_FEEDBACK_KEY_REVIEW,
  SNIPPET_FEEDBACK_KEY_VERSION,
  resolveSnippetFeedbackCases,
} from './snippet-feedback-cases.js'
import { EVAL_TASK_SET_VERSION, resolveEvalTasks } from './tasks.js'

export const SNIPPET_FEEDBACK_SCHEMA_VERSION = '1.0.0'

/** @type {readonly import('./snippet-feedback.d.ts').SnippetFeedbackArm[]} */
export const SNIPPET_FEEDBACK_ARMS = Object.freeze([
  'no-feedback',
  'immediate-feedback',
])

export const DEFAULT_REPAIR_BUDGET = 1
export const MAX_REPAIR_BUDGET = 3
export const MAX_REPEATS = 10

/** The rules whose findings form the immediate feedback. */
export const FEEDBACK_RULES = Object.freeze([
  'ghostvue/no-unknown-props',
  'ghostvue/no-unknown-slots',
  'ghostvue/no-undeclared-v-model',
])

/** Shared by both arms. Changing it changes `revisionPromptHash`. */
export const REVISION_PROMPT =
  'Review your latest component against the task and the GhostVue API. If anything needs to change, return the complete revised component in a single ```vue code block. Otherwise return the same component unchanged in a single ```vue code block.'

export const FEEDBACK_HEADER =
  'Immediate GhostVue usage check of your latest draft (static manifest check for unknown props, unknown slots, and undeclared v-model; not a type or accessibility check):'

const MOCK_NOTICE =
  'Offline mock results. They exercise the harness and are not evidence about any model. Only a live run can show whether immediate feedback helps.'
const LIVE_NOTICE =
  'Live provider results. Read them with the trial counts, variability, and limitations below.'

/**
 * @param {string} text
 * @returns {string}
 */
function sha256(text) {
  return `sha256:${createHash('sha256').update(text).digest('hex')}`
}

/**
 * Parses `lintGeneratedSfc()` messages (`L<line>:<col> [<rule>] <text>`) and
 * keeps only the feedback rules. Parser errors and other rules are excluded so
 * the feedback stays limited to what the experiment is testing.
 *
 * @param {readonly string[]} messages
 * @returns {import('./snippet-feedback.d.ts').FeedbackDiagnostic[]}
 */
export function parseFeedbackDiagnostics(messages) {
  /** @type {import('./snippet-feedback.d.ts').FeedbackDiagnostic[]} */
  const diagnostics = []
  for (const text of messages) {
    const match = /^L(\d+):(\d+) \[([^\]]+)\] ([\s\S]*)$/.exec(text)
    if (!match) continue
    const rule = match[3] ?? ''
    if (!FEEDBACK_RULES.includes(rule)) continue
    diagnostics.push({
      rule,
      line: Number(match[1]),
      column: Number(match[2]),
      message: match[4] ?? '',
    })
  }
  return diagnostics
}

/**
 * Default feedback source: the `@ghostvue/eslint-plugin` recommended rules via
 * `lintGeneratedSfc()`.
 *
 * @param {string} repositoryRoot
 * @returns {import('./snippet-feedback.d.ts').FeedbackSource}
 */
export function createLintFeedbackSource(repositoryRoot) {
  return async (sfcSource) => {
    const result = await lintGeneratedSfc(repositoryRoot, sfcSource)
    return parseFeedbackDiagnostics(result.messages)
  }
}

/**
 * @param {readonly import('./snippet-feedback.d.ts').FeedbackDiagnostic[]} diagnostics
 * @returns {string}
 */
export function buildFeedbackMessage(diagnostics) {
  if (diagnostics.length === 0) {
    return `${FEEDBACK_HEADER}\nNo proven problems found in what was checked.`
  }
  return [
    FEEDBACK_HEADER,
    ...diagnostics.map(
      (d) =>
        `- L${String(d.line)}:${String(d.column)} [${d.rule}] ${d.message}`,
    ),
  ].join('\n')
}

/**
 * Builds the revision request. The `no-feedback` text is a suffix of the
 * `immediate-feedback` text, so the arms differ only by the feedback block.
 *
 * @param {import('./snippet-feedback.d.ts').SnippetFeedbackArm} arm
 * @param {readonly import('./snippet-feedback.d.ts').FeedbackDiagnostic[] | null} diagnostics
 * @returns {string}
 */
export function buildRevisionMessage(arm, diagnostics) {
  if (arm === 'immediate-feedback') {
    if (!diagnostics) {
      throw new Error('The immediate-feedback arm requires diagnostics.')
    }
    return `${buildFeedbackMessage(diagnostics)}\n\n${REVISION_PROMPT}`
  }
  return REVISION_PROMPT
}

/**
 * First message of a seeded trial: the harness-supplied draft, framed as the
 * agent's own latest draft for the task it was drawn from.
 *
 * @param {import('./snippet-feedback-cases.d.ts').SnippetFeedbackCase} seededCase
 * @param {import('./types.d.ts').EvalTaskDefinition} task
 * @returns {string}
 */
export function buildSeededPreamble(seededCase, task) {
  return `You are working on the "${task.title}" task with GhostVue. Treat the component below as your latest draft.\n\n\`\`\`vue\n${seededCase.sfc.trimEnd()}\n\`\`\``
}

/**
 * Compares feedback on a seeded draft with the answer key. A diagnostic is a
 * true positive when its rule matches an expected finding and its message
 * names the same component, package, and prop, slot, or model. Any diagnostic
 * on an unverifiable case is a false positive: the key says nothing there can
 * be proven statically.
 *
 * @param {import('./snippet-feedback-cases.d.ts').SnippetFeedbackCase} seededCase
 * @param {readonly import('./snippet-feedback.d.ts').FeedbackDiagnostic[]} diagnostics
 * @returns {import('./snippet-feedback.d.ts').FeedbackMatch}
 */
export function matchFeedbackToKey(seededCase, diagnostics) {
  const expected = [...seededCase.expected.findings]
  const matched = new Set()
  let truePositives = 0
  let falsePositives = 0
  for (const diagnostic of diagnostics) {
    const index = expected.findIndex(
      (finding, i) =>
        !matched.has(i) &&
        finding.rule === diagnostic.rule &&
        diagnostic.message.includes(`'${finding.name}'`) &&
        diagnostic.message.includes(
          `${finding.component} from ${finding.package}`,
        ),
    )
    if (index === -1) {
      falsePositives += 1
    } else {
      matched.add(index)
      truePositives += 1
    }
  }
  return {
    truePositives,
    falsePositives,
    falseNegatives: expected.length - matched.size,
  }
}

/**
 * Scores a seeded draft with the independent key only. The feedback source is
 * deliberately not consulted, so its mistakes cannot change the score.
 *
 * @param {import('./snippet-feedback-cases.d.ts').SnippetFeedbackCase} seededCase
 * @param {string | null} sfcSource
 * @returns {import('./snippet-feedback.d.ts').Correctness}
 */
export function scoreSeededDraft(seededCase, sfcSource) {
  const { expected } = seededCase
  if (expected.verdict === 'unverified') return 'unverified'
  if (!sfcSource) return 'incorrect'
  const keeps = expected.repair.mustKeep.every((text) =>
    sfcSource.includes(text),
  )
  if (!keeps) return 'incorrect'
  if (expected.verdict === 'valid') return 'correct'
  const fixed = expected.repair.acceptedFixes.some(
    (fix) =>
      fix.absent.every((text) => !sfcSource.includes(text)) &&
      fix.present.every((text) => sfcSource.includes(text)),
  )
  return fixed ? 'correct' : 'incorrect'
}

/**
 * Scores a seeded draft like `scoreSeededDraft`, but first rejects a draft that
 * does not parse. A broken draft can still contain the key's text conditions
 * (for example a truncated reply), so it must not count as a repair. Vue's SFC
 * parser catches template and block errors; ESLint's `[fatal]` message (a
 * message without a rule) catches script syntax errors the SFC parser skips.
 *
 * @param {import('./snippet-feedback-cases.d.ts').SnippetFeedbackCase} seededCase
 * @param {string | null} sfcSource
 * @param {import('./types.d.ts').TrialGradingResult['eslint'] | null} eslint
 * @returns {import('./snippet-feedback.d.ts').Correctness}
 */
export function scoreSeededDraftWithLint(seededCase, sfcSource, eslint) {
  const unparseable =
    sfcSource !== null &&
    (parseSfc(sfcSource).errors.length > 0 ||
      (eslint !== null && eslint.messages.some((m) => m.includes('[fatal]'))))
  return scoreSeededDraft(seededCase, unparseable ? null : sfcSource)
}

/**
 * A natural draft is correct when no existing grading dimension failed or is
 * missing. Skipped dimensions are listed so a "correct" result graded without
 * the browser or typecheck is never mistaken for a fully graded one.
 *
 * @param {import('./types.d.ts').TrialGradingResult} grading
 * @returns {{ correctness: import('./snippet-feedback.d.ts').Correctness, skippedDimensions: string[] }}
 */
export function scoreNaturalGrading(grading) {
  /** @type {string[]} */
  const skippedDimensions = []
  let failed = false
  for (const name of /** @type {const} */ ([
    'constraints',
    'eslint',
    'typecheck',
    'build',
  ])) {
    const status = grading[name].status
    if (status === 'failed' || status === 'missing') failed = true
    if (status === 'skipped') skippedDimensions.push(name)
  }
  for (const name of /** @type {const} */ (['behavior', 'keyboard', 'axe'])) {
    const counts = grading[name].counts
    if (counts.failed > 0 || counts.missing > 0) failed = true
    if (counts.skipped > 0) skippedDimensions.push(name)
  }
  return { correctness: failed ? 'incorrect' : 'correct', skippedDimensions }
}

/**
 * @param {readonly number[]} values
 * @returns {import('./snippet-feedback.d.ts').NumberSummary}
 */
export function summarizeNumbers(values) {
  const n = values.length
  if (n === 0) return { n: 0, mean: null, sd: null, min: null, max: null }
  const mean = values.reduce((s, v) => s + v, 0) / n
  // Sample standard deviation; undefined for a single value.
  const sd =
    n > 1
      ? Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1))
      : null
  const round = (/** @type {number} */ v) => Number(v.toFixed(6))
  return {
    n,
    mean: round(mean),
    sd: sd === null ? null : round(sd),
    min: round(Math.min(...values)),
    max: round(Math.max(...values)),
  }
}

/**
 * Deterministic offline agent. Its initial natural drafts reuse the
 * `comparison` docs-only fixtures (some contain authoring errors); on a
 * revision turn it repairs a draft only when the message carries at least one
 * feedback diagnostic, otherwise it returns the draft unchanged. It never
 * reads the answer key. Its behavior is scripted, so its results say nothing
 * about real models.
 *
 * @returns {import('./snippet-feedback.d.ts').SnippetMockAgent}
 */
export function createDefaultSnippetMockAgent() {
  return async (context) => {
    const fence = (/** @type {string} */ sfc) =>
      `\`\`\`vue\n${sfc.trimEnd()}\n\`\`\``
    /** @type {string} */
    let sfc
    if (context.origin === 'natural' && context.exchange === 0) {
      sfc = getMockDocsOnlyBaselineSfc(context.task.id, 'comparison')
    } else {
      const hasDiagnostics =
        context.message.includes(FEEDBACK_HEADER) &&
        /\n- L\d+:\d+ \[ghostvue\//.test(context.message)
      if (hasDiagnostics) {
        sfc =
          context.origin === 'natural'
            ? getReferenceSolutionSfc(context.task.id)
            : (context.seededCase?.mockRepair ?? context.latestDraft ?? '')
      } else {
        sfc = context.latestDraft ?? ''
      }
    }
    const text = fence(sfc)
    return {
      text,
      inputTokens: Math.ceil(context.message.length / 4),
      outputTokens: Math.ceil(text.length / 4),
    }
  }
}

/**
 * @param {import('./snippet-feedback.d.ts').SnippetFeedbackTrial[]} trials
 * @param {(trial: import('./snippet-feedback.d.ts').SnippetFeedbackTrial) => string} keyOf
 * @param {(trial: import('./snippet-feedback.d.ts').SnippetFeedbackTrial) => Record<string, string>} labelsOf
 * @returns {import('./snippet-feedback.d.ts').SnippetFeedbackSummaryRow[]}
 */
function groupSummary(trials, keyOf, labelsOf) {
  /** @type {Map<string, import('./snippet-feedback.d.ts').SnippetFeedbackTrial[]>} */
  const groups = new Map()
  for (const trial of trials) {
    const key = keyOf(trial)
    const list = groups.get(key) ?? []
    list.push(trial)
    groups.set(key, list)
  }
  return [...groups.values()].map((group) => {
    const first =
      /** @type {import('./snippet-feedback.d.ts').SnippetFeedbackTrial} */ (
        group[0]
      )
    // Outcomes come from completed trials only. A failed or budget-aborted
    // trial keeps its last draft, which would otherwise read as a final
    // outcome; those trials still count toward status, spend and latency.
    const outcomes = group.filter((t) => t.status === 'completed')
    const count = (
      /** @type {'initial' | 'final'} */ stage,
      /** @type {import('./snippet-feedback.d.ts').Correctness} */ value,
    ) => outcomes.filter((t) => t[stage].correctness === value).length
    const repeats = [...new Set(group.map((t) => t.repeat))].sort(
      (a, b) => a - b,
    )
    // A repeat with only unverified trials has no denominator, so it is left
    // out of the rate sample rather than counted as a measured 0%.
    const finalCorrectRateByRepeat = repeats.flatMap((repeat) => {
      const inRepeat = outcomes.filter(
        (t) => t.repeat === repeat && t.final.correctness !== 'unverified',
      )
      return inRepeat.length === 0
        ? []
        : [
            inRepeat.filter((t) => t.final.correctness === 'correct').length /
              inRepeat.length,
          ]
    })
    const assessed = group.filter((t) => t.feedback.falsePositives !== null)
    return {
      ...labelsOf(first),
      origin: first.origin,
      arm: first.arm,
      trials: group.length,
      completed: group.filter((t) => t.status === 'completed').length,
      initialCorrect: count('initial', 'correct'),
      initialIncorrect: count('initial', 'incorrect'),
      finalCorrect: count('final', 'correct'),
      finalIncorrect: count('final', 'incorrect'),
      unverified: count('final', 'unverified'),
      finalCorrectRateByRepeat: summarizeNumbers(finalCorrectRateByRepeat),
      repairAttempts: summarizeNumbers(group.map((t) => t.repairAttempts)),
      feedbackDiagnosticsDelivered: group.reduce(
        (s, t) => s + t.feedback.diagnosticsDelivered,
        0,
      ),
      falsePositives:
        assessed.length === 0
          ? null
          : assessed.reduce((s, t) => s + (t.feedback.falsePositives ?? 0), 0),
      naturalErrorsInInitialDraft: group.reduce(
        (s, t) => s + t.initial.usageDiagnostics,
        0,
      ),
      latencyMs: summarizeNumbers(group.map((t) => t.latencyMs)),
      totalTokens: summarizeNumbers(group.map((t) => t.usage.totalTokens)),
      costUsd: summarizeNumbers(group.map((t) => t.usage.costUsd)),
      totalCostUsd: Number(
        group.reduce((s, t) => s + t.usage.costUsd, 0).toFixed(8),
      ),
    }
  })
}

/**
 * @param {readonly import('./snippet-feedback.d.ts').SnippetFeedbackTrial[]} trials
 * @returns {import('./snippet-feedback.d.ts').SnippetFeedbackReport['summary']}
 */
export function buildSnippetFeedbackSummary(trials) {
  const list = [...trials]
  return {
    byTask: groupSummary(
      list,
      (t) => `${t.origin}|${t.taskId}|${t.arm}`,
      (t) => ({ taskId: t.taskId }),
    ),
    byCategory: groupSummary(
      list.filter((t) => t.origin === 'seeded'),
      (t) => `${t.category ?? ''}|${t.arm}`,
      (t) => ({ category: t.category ?? '' }),
    ),
  }
}

/**
 * @param {import('./snippet-feedback.d.ts').NumberSummary} s
 * @param {number} [digits]
 * @returns {string}
 */
function formatStat(s, digits = 2) {
  if (s.mean === null) return 'n/a'
  const sd = s.sd === null ? 'n/a' : s.sd.toFixed(digits)
  return `${s.mean.toFixed(digits)} ± ${sd}`
}

/**
 * @param {import('./snippet-feedback.d.ts').SnippetFeedbackReport} report
 * @returns {string}
 */
export function renderSnippetFeedbackMarkdown(report) {
  const evidenceLabel =
    report.evidence === 'offline-mock' ? 'OFFLINE MOCK' : 'LIVE'
  const lines = [
    `# Snippet-feedback experiment: \`${report.runId}\` (${evidenceLabel})`,
    '',
    `> **${evidenceLabel}:** ${report.evidenceNotice}`,
    '',
    `- **Provider / model:** \`${report.provider}\` / \`${report.model}\``,
    `- **Condition (same for both arms):** \`${report.condition}\``,
    `- **Arms:** ${report.arms.map((a) => `\`${a}\``).join(' vs ')}`,
    `- **Repeats per unit:** ${String(report.repeats)}; **repair budget:** ${String(report.repairBudget)} revision turn(s) per trial in both arms`,
    `- **Answer key:** v${report.key.version} (\`${report.key.hash}\`)`,
    `- **Feedback source:** \`${report.feedbackSource}\``,
    `- **Spend:** $${report.budget.spentUsd.toFixed(6)} of $${report.budget.budgetUsd.toFixed(2)} (${String(report.budget.totalTokens)} tokens, ${String(report.budget.calls)} call(s))`,
    `- **Git revision:** \`${report.environment.gitSha}\`${report.environment.gitDirty ? ' (dirty)' : ''}`,
    '',
    'Values shown as `mean ± sd` use the sample standard deviation across trials (or across repeats for the correct rate); `n/a` means fewer than two values.',
    '',
    '## By task and arm',
    '',
    '| Origin | Task | Arm | Trials | Completed | Initial correct | Final correct | Unverified | Final correct rate by repeat | Repair attempts | Feedback diagnostics | False positives (first feedback turn) | Initial usage errors | Latency ms | Tokens | Cost USD |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: | ---: | ---: | --- | --- | ---: |',
  ]
  for (const row of report.summary.byTask) {
    lines.push(
      `| ${row.origin} | \`${row.taskId ?? ''}\` | \`${row.arm}\` | ${String(row.trials)} | ${String(row.completed)} | ${String(row.initialCorrect)} | ${String(row.finalCorrect)} | ${String(row.unverified)} | ${formatStat(row.finalCorrectRateByRepeat)} | ${formatStat(row.repairAttempts)} | ${String(row.feedbackDiagnosticsDelivered)} | ${row.falsePositives === null ? 'not assessed' : String(row.falsePositives)} | ${String(row.naturalErrorsInInitialDraft)} | ${formatStat(row.latencyMs, 0)} | ${formatStat(row.totalTokens, 0)} | $${row.totalCostUsd.toFixed(6)} |`,
    )
  }
  lines.push(
    '',
    '## Seeded cases by category and arm',
    '',
    '| Category | Arm | Trials | Completed | Initial correct | Final correct | Unverified | Repair attempts | False positives (first feedback turn) |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |',
  )
  for (const row of report.summary.byCategory) {
    lines.push(
      `| \`${row.category ?? ''}\` | \`${row.arm}\` | ${String(row.trials)} | ${String(row.completed)} | ${String(row.initialCorrect)} | ${String(row.finalCorrect)} | ${String(row.unverified)} | ${formatStat(row.repairAttempts)} | ${row.falsePositives === null ? 'not assessed' : String(row.falsePositives)} |`,
    )
  }
  lines.push(
    '',
    '## Feedback source accuracy on seeded drafts',
    '',
    'Measured once per case against the answer key, independently of either arm. It separates the accuracy of the check from the benefit of receiving it.',
    '',
    '| Case | Category | Expected | Diagnostics | True positives | False positives | False negatives |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: |',
  )
  for (const row of report.feedbackAccuracy) {
    lines.push(
      `| \`${row.caseId}\` | \`${row.category}\` | ${row.expectedVerdict} | ${String(row.diagnostics)} | ${String(row.truePositives)} | ${String(row.falsePositives)} | ${String(row.falseNegatives)} |`,
    )
  }
  lines.push(
    '',
    '## Notes',
    '',
    '- Seeded trials start from a harness-supplied draft and are scored with the independent answer key. Natural trials start from the agent’s own draft for one of the five authoring tasks and are scored with the existing grading dimensions; their false positives are not assessed because no key covers them.',
    '- Unverified cases (dynamic bindings) are never counted as correct or incorrect.',
    '- A natural draft counted as correct may still have skipped dimensions (see `skippedDimensions` in `results.json`).',
    '',
  )
  return lines.join('\n')
}

/**
 * @param {readonly import('./types.d.ts').EvalTaskDefinition[]} tasks
 * @param {string} taskId
 * @returns {import('./types.d.ts').EvalTaskDefinition}
 */
function findTask(tasks, taskId) {
  const task = tasks.find((t) => t.id === taskId)
  if (!task) throw new Error(`Unknown eval task "${taskId}".`)
  return task
}

/**
 * Runs the snippet-feedback experiment and writes `results.json` and
 * `summary.md` under `<outDir>/<runId>/`.
 *
 * @param {import('./snippet-feedback.d.ts').RunSnippetFeedbackOptions} [options]
 * @returns {Promise<import('./snippet-feedback.d.ts').RunSnippetFeedbackResult>}
 */
export async function runSnippetFeedbackEval(options = {}) {
  const repositoryRoot = resolve(
    options.repositoryRoot ??
      fileURLToPath(new URL('../../..', import.meta.url)),
  )
  const provider = options.provider ?? 'mock'
  const model =
    options.model ?? (provider === 'mock' ? 'mock-deterministic-v1' : '')
  if (!model) {
    throw new Error(
      `--model is required when using provider "${provider}" (fail-closed).`,
    )
  }
  const condition = options.condition ?? 'docs+mcp'
  // Fail closed on an unknown condition: tool selection below treats anything
  // other than docs+mcp as docs-only, so a typo would run the wrong
  // configuration under a mislabeled report.
  if (condition !== 'docs-only' && condition !== 'docs+mcp') {
    throw new Error(
      `Unknown condition "${String(condition)}" for the snippet-feedback experiment; use docs-only or docs+mcp.`,
    )
  }
  const repairBudget = options.repairBudget ?? DEFAULT_REPAIR_BUDGET
  if (
    !Number.isInteger(repairBudget) ||
    repairBudget < 1 ||
    repairBudget > MAX_REPAIR_BUDGET
  ) {
    throw new Error(
      `Repair budget must be an integer from 1 to ${String(MAX_REPAIR_BUDGET)}; received ${String(repairBudget)}.`,
    )
  }
  const repeats = options.repeats ?? 1
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > MAX_REPEATS) {
    throw new Error(
      `Repeats must be an integer from 1 to ${String(MAX_REPEATS)}; received ${String(repeats)}.`,
    )
  }
  const origins = options.origins ?? ['natural', 'seeded']
  // Fail closed on a mistyped origin instead of silently running a partial set.
  const unknownOrigins = origins.filter(
    (origin) => origin !== 'natural' && origin !== 'seeded',
  )
  if (origins.length === 0 || unknownOrigins.length > 0) {
    throw new Error(
      `Unknown origin(s) ${JSON.stringify(unknownOrigins)} for the snippet-feedback experiment; use natural, seeded, or both.`,
    )
  }
  // A selector for an origin that is not running would be silently ignored,
  // so a run could cover a different unit set than requested.
  if (options.cases && !origins.includes('seeded')) {
    throw new Error('--cases selects seeded cases; add seeded to --origins.')
  }
  if (options.tasks && !origins.includes('natural')) {
    throw new Error('--tasks selects natural tasks; add natural to --origins.')
  }
  const allTasks = resolveEvalTasks(undefined)
  const tasks = origins.includes('natural')
    ? resolveEvalTasks(options.tasks)
    : []
  const cases = origins.includes('seeded')
    ? resolveSnippetFeedbackCases(options.cases)
    : []
  const arms = SNIPPET_FEEDBACK_ARMS

  /** @type {import('./types.d.ts').EvalRunSettings} */
  const settings = { ...DEFAULT_RUN_SETTINGS, ...options.settings }

  // Every exchange (one user message) may use up to maxTurnsPerTrial model
  // calls, so the preflight bounds the run by exchanges rather than trials.
  const exchangeCount =
    arms.length *
    repeats *
    (tasks.length * (1 + repairBudget) + cases.length * repairBudget)
  if (exchangeCount === 0) {
    throw new Error('Select at least one task or seeded case.')
  }
  const preflight = evaluateBudgetPreflight({
    budgetUsd: options.budgetUsd ?? DEFAULT_MAX_BUDGET_USD,
    provider,
    model,
    trialCount: exchangeCount,
    settings,
    allowPaid: options.allowPaid === true,
    ...(options.customPricing ? { customPricing: options.customPricing } : {}),
    ...(options.env ? { env: options.env } : {}),
  })
  const ledger = new BudgetLedger({
    budgetUsd: preflight.budgetUsd,
    provider,
    pricing: preflight.pricing,
  })

  const now = options.now ?? (() => performance.now())
  const feedbackSource =
    options.feedbackSource ?? createLintFeedbackSource(repositoryRoot)
  const lintDraft =
    options.lintDraft ??
    ((/** @type {string} */ sfc) => lintGeneratedSfc(repositoryRoot, sfc))
  const mockAgent = options.mockAgent ?? createDefaultSnippetMockAgent()

  const timestamp = new Date().toISOString()
  const runId =
    options.runId ??
    `${timestamp.replace(/[:.]/g, '-')}-snippet-feedback-${provider}-${model.replace(/[^a-zA-Z0-9._-]+/g, '_')}`
  const runDir = join(
    resolve(repositoryRoot, options.outDir ?? 'reports/eval'),
    runId,
  )
  await mkdir(runDir, { recursive: true })

  const gradeDraft =
    options.gradeDraft ??
    ((/** @type {import('./snippet-feedback.d.ts').GradeDraftOptions} */ g) =>
      gradeTrialOutput({
        repositoryRoot,
        task: g.task,
        sfcSource: g.sfcSource,
        artifactDir: join(runDir, g.artifactRelativeBase),
        artifactRelativeBase: g.artifactRelativeBase,
        skipTypecheck: options.skipTypecheck === true,
        skipBrowser: options.skipBrowser === true,
        ...(options.browser ? { browser: options.browser } : {}),
      }))

  /** @type {import('./mcp-client.d.ts').EvalToolEnvironment | undefined} */
  let ownedToolEnv
  const toolEnv =
    options.toolEnv ??
    (ownedToolEnv =
      condition === 'docs+mcp'
        ? await createMcpToolEnvironment({
            repositoryRoot,
            ensureBuilt: options.ensureMcpBuilt ?? true,
          })
        : await createDocsOnlyToolEnvironment(repositoryRoot))

  try {
    const environment = await collectEnvironmentMetadata(
      repositoryRoot,
      toolEnv.mcpStamp,
      toolEnv.docsCorpusPageCount,
    )
    const toolsAvailable = toolEnv.tools.map((t) => t.name)

    /** @type {import('./snippet-feedback.d.ts').FeedbackAccuracyRow[]} */
    const feedbackAccuracy = []
    for (const seededCase of cases) {
      const diagnostics = await feedbackSource(seededCase.sfc)
      feedbackAccuracy.push({
        caseId: seededCase.id,
        category: seededCase.category,
        expectedVerdict: seededCase.expected.verdict,
        diagnostics: diagnostics.length,
        ...matchFeedbackToKey(seededCase, diagnostics),
      })
    }

    /** @type {import('./snippet-feedback.d.ts').SnippetFeedbackUnit[]} */
    const units = [
      ...tasks.map((task) => ({
        origin: /** @type {const} */ ('natural'),
        task,
      })),
      ...cases.map((seededCase) => ({
        origin: /** @type {const} */ ('seeded'),
        task: findTask(allTasks, seededCase.taskId),
        seededCase,
      })),
    ]

    /** @type {import('./snippet-feedback.d.ts').SnippetFeedbackTrial[]} */
    const trials = []
    for (let repeat = 1; repeat <= repeats; repeat++) {
      for (const unit of units) {
        // Alternate which arm runs first on each repeat so drift over a live
        // session (rate limits, provider load) does not favor one arm.
        const order = repeat % 2 === 1 ? arms : [...arms].reverse()
        for (const arm of order) {
          trials.push(
            await runSnippetTrial({
              unit,
              arm,
              repeat,
              repairBudget,
              provider,
              model,
              condition,
              settings,
              toolEnv,
              toolsAvailable,
              ledger,
              worstCasePerCallUsd: preflight.worstCasePerCallUsd,
              feedbackSource,
              lintDraft,
              gradeDraft,
              mockAgent,
              now,
              runDir,
              fetchImpl: options.fetchImpl ?? fetch,
              env: options.env ?? process.env,
            }),
          )
        }
      }
    }

    /** @type {import('./snippet-feedback.d.ts').SnippetFeedbackReport} */
    const report = {
      schemaVersion: SNIPPET_FEEDBACK_SCHEMA_VERSION,
      experiment: 'snippet-feedback',
      evidence: provider === 'mock' ? 'offline-mock' : 'live',
      evidenceNotice: provider === 'mock' ? MOCK_NOTICE : LIVE_NOTICE,
      runId,
      timestamp,
      provider,
      model,
      condition,
      arms,
      repeats,
      repairBudget,
      settings,
      controlled: {
        toolsAvailable,
        systemPromptHash: sha256(buildSystemPrompt(condition)),
        revisionPromptHash: sha256(REVISION_PROMPT),
        taskSetVersion: EVAL_TASK_SET_VERSION,
        packageVersions: environment.packageVersions,
      },
      feedbackSource: options.feedbackSource ? 'custom' : 'lintGeneratedSfc',
      key: {
        version: SNIPPET_FEEDBACK_KEY_VERSION,
        hash: SNIPPET_FEEDBACK_KEY_HASH,
        review: SNIPPET_FEEDBACK_KEY_REVIEW,
      },
      tasks: tasks.map((t) => ({
        id: t.id,
        version: t.version,
        promptHash: t.promptHash,
      })),
      cases: cases.map((c) => ({
        id: c.id,
        taskId: c.taskId,
        category: c.category,
        expectedVerdict: c.expected.verdict,
      })),
      preflight,
      budget: ledger.snapshot(),
      environment,
      feedbackAccuracy,
      trials,
      summary: buildSnippetFeedbackSummary(trials),
    }

    const resultsPath = join(runDir, 'results.json')
    const summaryPath = join(runDir, 'summary.md')
    await writeFile(resultsPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')
    await writeFile(summaryPath, renderSnippetFeedbackMarkdown(report), 'utf8')
    return { report, runDir, resultsPath, summaryPath }
  } finally {
    if (ownedToolEnv) await ownedToolEnv.close()
  }
}

/**
 * Runs one trial: an initial draft (agent-written for natural units,
 * harness-supplied for seeded units), then exactly `repairBudget` revision
 * turns. In the feedback arm each revision request carries the check result
 * for the draft produced immediately before it.
 *
 * @param {import('./snippet-feedback.d.ts').SnippetTrialContext} ctx
 * @returns {Promise<import('./snippet-feedback.d.ts').SnippetFeedbackTrial>}
 */
async function runSnippetTrial(ctx) {
  const { unit, arm, repeat, repairBudget, provider, ledger, now } = ctx
  const { task } = unit
  const seededCase = unit.origin === 'seeded' ? unit.seededCase : undefined
  const unitId = seededCase ? seededCase.id : task.id

  /** @type {import('./types.d.ts').ToolTraceEntry[]} */
  const toolTrace = []
  let inputTokens = 0
  let outputTokens = 0
  let costUsd = 0
  /** @param {{ inputTokens?: number, outputTokens?: number }} turn */
  const recordTurn = (turn) => {
    const recorded = ledger.recordTurnUsage(turn)
    inputTokens += recorded.inputTokens
    outputTokens += recorded.outputTokens
    costUsd = Number((costUsd + recorded.costUsd).toFixed(8))
  }

  /** @type {import('./snippet-feedback.d.ts').SnippetTimelineEvent[]} */
  const timeline = []
  /** @type {import('./snippet-feedback.d.ts').SnippetExchange[]} */
  const exchanges = []
  let latencyMs = 0
  let feedbackLatencyMs = 0
  let diagnosticsDelivered = 0
  let feedbackTurns = 0
  /** @type {import('./snippet-feedback.d.ts').FeedbackMatch | null} */
  let seedFeedbackMatch = null
  let repairAttempts = 0
  /** @type {string | null} */
  let initialDraft = seededCase ? seededCase.sfc : null
  /** @type {string | null} */
  let latestDraft = initialDraft
  /** @type {'completed' | 'failed' | 'aborted-budget'} */
  let status = 'completed'
  /** @type {string | undefined} */
  let error

  /** @type {((text: string) => Promise<string>) | undefined} */
  let liveSend
  /** @param {string} message @param {number} exchange */
  const send = async (message, exchange) => {
    if (provider === 'mock') {
      ledger.assertCanExecuteCall(ctx.worstCasePerCallUsd)
      const reply = await ctx.mockAgent({
        origin: unit.origin,
        arm,
        task,
        ...(seededCase ? { seededCase } : {}),
        exchange,
        message,
        latestDraft,
        toolEnv: ctx.toolEnv,
      })
      recordTurn({
        inputTokens: reply.inputTokens ?? 0,
        outputTokens: reply.outputTokens ?? 0,
      })
      return reply.text
    }
    if (!liveSend) {
      const session = createLiveAgentSession({
        provider,
        model: ctx.model,
        condition: ctx.condition,
        settings: ctx.settings,
        toolEnv: ctx.toolEnv,
        ledger,
        worstCasePerCallUsd: ctx.worstCasePerCallUsd,
        fetchImpl: ctx.fetchImpl,
        env: ctx.env,
        trace: toolTrace,
        recordTurn,
      })
      liveSend = (text) => session.send(text)
    }
    return liveSend(message)
  }

  // Times one model request. Elapsed time is added in `finally`, so a request
  // that waits and then throws still counts toward the trial's latency.
  const timedSend = async (
    /** @type {string} */ message,
    /** @type {number} */ index,
  ) => {
    const started = now()
    /** @type {number | null} */
    let elapsed = null
    try {
      const text = await send(message, index)
      elapsed = now() - started
      return { text, elapsed }
    } finally {
      latencyMs += elapsed ?? now() - started
    }
  }

  try {
    let exchange = 0
    if (unit.origin === 'natural') {
      const { text, elapsed } = await timedSend(task.prompt, exchange)
      initialDraft = extractVueSfc(text)
      latestDraft = initialDraft
      exchanges.push({
        index: exchange,
        kind: 'initial',
        messageHash: sha256(task.prompt),
        feedbackDelivered: false,
        feedbackDiagnostics: 0,
        latencyMs: elapsed,
        draftChanged: initialDraft !== null,
      })
      timeline.push({ event: 'draft', exchange, source: 'agent' })
      exchange += 1
      if (!initialDraft) {
        throw new Error(
          'Model response did not contain a valid Vue SFC (<script> and <template>).',
        )
      }
    } else {
      timeline.push({ event: 'draft', exchange: 0, source: 'seeded' })
    }

    for (let attempt = 1; attempt <= repairBudget; attempt++) {
      const draftBefore = /** @type {string} */ (latestDraft)
      /** @type {import('./snippet-feedback.d.ts').FeedbackDiagnostic[] | null} */
      let diagnostics = null
      if (arm === 'immediate-feedback') {
        const fbStarted = now()
        diagnostics = [...(await ctx.feedbackSource(draftBefore))]
        feedbackLatencyMs += now() - fbStarted
      }
      const revision = buildRevisionMessage(arm, diagnostics)
      const message =
        seededCase && attempt === 1
          ? `${buildSeededPreamble(seededCase, task)}\n\n${revision}`
          : revision
      const requestAt = timeline.length
      timeline.push({ event: 'revision-request', exchange })
      const { text, elapsed } = await timedSend(message, exchange)
      // Feedback counts as delivered only once the model has answered the
      // request that carried it; a send that throws first (missing key,
      // budget abort, HTTP error) leaves these counters untouched.
      if (diagnostics !== null) {
        feedbackTurns += 1
        diagnosticsDelivered += diagnostics.length
        if (seededCase && attempt === 1) {
          seedFeedbackMatch = matchFeedbackToKey(seededCase, diagnostics)
        }
        timeline.splice(requestAt, 0, {
          event: 'feedback',
          exchange,
          diagnostics: diagnostics.length,
        })
      }
      // A reply without a component keeps the previous draft, so a formatting
      // slip is scored as "no repair" rather than as a missing component.
      const next = extractVueSfc(text) ?? draftBefore
      const changed = next !== draftBefore
      if (changed) repairAttempts += 1
      latestDraft = next
      exchanges.push({
        index: exchange,
        kind: 'revision',
        messageHash: sha256(message),
        feedbackDelivered: diagnostics !== null,
        feedbackDiagnostics: diagnostics?.length ?? 0,
        latencyMs: elapsed,
        draftChanged: changed,
      })
      timeline.push({ event: 'draft', exchange, source: 'agent' })
      exchange += 1
    }
  } catch (caught) {
    if (caught instanceof EvalBudgetError) {
      status = 'aborted-budget'
      error = `${caught.code}: ${caught.message}`
    } else {
      status = 'failed'
      error = caught instanceof Error ? caught.message : String(caught)
    }
  }

  const genBase = `generated/${unit.origin}/${arm}/${unitId}/r${String(repeat)}`
  const writeDraft = async (
    /** @type {string} */ stage,
    /** @type {string | null} */ sfc,
  ) => {
    if (!sfc) return null
    const dir = join(ctx.runDir, genBase)
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, `${stage}.vue`), sfc, 'utf8')
    return `${genBase}/${stage}.vue`
  }

  const finalDraft = latestDraft
  /** @type {(stage: 'initial' | 'final', sfc: string | null) => Promise<import('./snippet-feedback.d.ts').SnippetDraftResult>} */
  const scoreDraft = async (stage, sfc) => {
    const filePath = await writeDraft(stage, sfc)
    if (seededCase) {
      const eslint = sfc ? await ctx.lintDraft(sfc) : null
      return {
        filePath,
        correctness: scoreSeededDraftWithLint(seededCase, sfc, eslint),
        usageDiagnostics: 0,
        eslint,
        grading: null,
        skippedDimensions: [],
      }
    }
    const grading = await ctx.gradeDraft({
      task,
      sfcSource: sfc,
      stage,
      artifactRelativeBase: `artifacts/natural/${arm}/${unitId}/r${String(repeat)}/${stage}`,
    })
    const scored = scoreNaturalGrading(grading)
    return {
      filePath,
      correctness: scored.correctness,
      // Usage errors the agent made on its own, measured by the existing
      // ESLint dimension in both arms (never shown to the no-feedback arm).
      usageDiagnostics: parseFeedbackDiagnostics(grading.eslint.messages)
        .length,
      eslint: grading.eslint,
      grading,
      skippedDimensions: scored.skippedDimensions,
    }
  }

  const initial = await scoreDraft('initial', initialDraft)
  const final = await scoreDraft('final', finalDraft)

  return {
    origin: unit.origin,
    taskId: task.id,
    caseId: seededCase?.id ?? null,
    category: seededCase?.category ?? null,
    arm,
    repeat,
    status,
    ...(error ? { error } : {}),
    toolsAvailable: ctx.toolsAvailable,
    toolTrace,
    revisionTurnsOffered: repairBudget,
    repairAttempts,
    exchanges,
    timeline,
    initial,
    final,
    feedback: {
      turns: feedbackTurns,
      diagnosticsDelivered,
      latencyMs: feedbackLatencyMs,
      // Seeded no-feedback trials receive no diagnostics, so they deliver no
      // false positives. Natural trials have no key, so they stay null. The
      // key covers only the seeded draft, so these counts describe the first
      // feedback turn; later turns are counted in `diagnosticsDelivered` only,
      // because a diagnostic on a revised draft may be a new, real error.
      truePositives:
        seedFeedbackMatch?.truePositives ?? (seededCase ? 0 : null),
      falsePositives:
        seedFeedbackMatch?.falsePositives ?? (seededCase ? 0 : null),
      falseNegatives: seedFeedbackMatch?.falseNegatives ?? null,
    },
    latencyMs,
    usage: {
      inputTokens,
      outputTokens,
      totalTokens: inputTokens + outputTokens,
      costUsd,
    },
  }
}
