#!/usr/bin/env node
/**
 * Manual agent eval harness (`pnpm eval`) for GhostVue (GHO-23 / issue #306).
 *
 * Compares `docs-only` against `docs+mcp` across five fixed GhostVue UI tasks,
 * enforces a fail-closed total run budget ($5 default across both conditions
 * and selected tasks), and stores per-run results under `reports/eval/<run-id>/`.
 */
import { relative } from 'node:path'

import { EvalBudgetError } from './lib/eval/budget.js'
import { parseEvalCliArgs, runEval } from './lib/eval/runner.js'
import { runSnippetFeedbackEval } from './lib/eval/snippet-feedback.js'

function printHelp() {
  console.log(`Usage: pnpm eval [options]

Options:
  --provider <mock|anthropic|openai|gemini>  Provider (default: mock)
  --model <id>                               Model identifier (required for paid providers)
  --budget <usd>                             Total run budget in USD across all conditions/tasks (default: 5)
  --allow-paid                               Explicitly authorize live paid API calls (blocked in CI)
  --tasks <id1,id2,...>                      Comma-separated subset of the 5 tasks
  --conditions <docs-only,docs+mcp>          Comparison conditions (default: docs-only,docs+mcp)
  --mock-profile <comparison|reference>      Benchmark only: offline mock behavior (default: comparison)
  --max-turns <n>                            Max turns per trial (default: 6)
  --max-input-tokens <n>                     Max input tokens bound per turn (default: 24000)
  --max-output-tokens <n>                    Max output tokens bound per turn (default: 4096)
  --temperature <n>                          Sampling temperature (default: 0)
  --out-dir <dir>                            Output directory (default: reports/eval)
  --run-id <id>                              Custom run folder id
  --skip-browser                             Skip Playwright behavior/keyboard/axe/visual checks
  --skip-typecheck                           Skip vue-tsc typecheck
  --experiment snippet-feedback              Compare no-feedback vs immediate-feedback arms instead
  --repeats <n>                              Experiment only: repeats per task/case and arm (default: 1)
  --repair-budget <n>                        Experiment only: revision turns per trial in both arms (default: 1)
  --cases <id1,id2,...>                      Experiment only: subset of seeded cases
  --origins <natural,seeded>                 Experiment only: natural task drafts, seeded cases, or both
  --help                                     Show this help
`)
}

try {
  const options = parseEvalCliArgs(process.argv.slice(2))
  if (options.help) {
    printHelp()
    process.exit(0)
  }

  if (options.experiment === 'snippet-feedback') {
    const condition = options.conditions?.[0]
    const result = await runSnippetFeedbackEval({
      ...(options.provider ? { provider: options.provider } : {}),
      ...(options.model ? { model: options.model } : {}),
      ...(options.budgetUsd === undefined
        ? {}
        : { budgetUsd: options.budgetUsd }),
      allowPaid: options.allowPaid === true,
      ...(condition ? { condition } : {}),
      ...(options.tasks ? { tasks: options.tasks } : {}),
      ...(options.cases ? { cases: options.cases } : {}),
      ...(options.origins ? { origins: options.origins } : {}),
      ...(options.repeats === undefined ? {} : { repeats: options.repeats }),
      ...(options.repairBudget === undefined
        ? {}
        : { repairBudget: options.repairBudget }),
      ...(options.settings ? { settings: options.settings } : {}),
      ...(options.outDir ? { outDir: options.outDir } : {}),
      ...(options.runId ? { runId: options.runId } : {}),
      skipTypecheck: options.skipTypecheck === true,
      skipBrowser: options.skipBrowser === true,
    })
    console.log(
      `Snippet-feedback run ${result.report.runId} completed (${result.report.evidence}).`,
    )
    console.log(result.report.evidenceNotice)
    console.log(`Results: ${relative(process.cwd(), result.resultsPath)}`)
    console.log(`Summary: ${relative(process.cwd(), result.summaryPath)}`)
    process.exit(0)
  }

  const { report, runDir, resultsPath, summaryPath } = await runEval(options)
  console.log(`Eval run ${report.runId} completed (${report.evidence}).`)
  console.log(report.evidenceNotice)
  console.log(`Results: ${relative(process.cwd(), resultsPath)}`)
  console.log(`Summary: ${relative(process.cwd(), summaryPath)}`)
  console.log(`Artifacts dir: ${relative(process.cwd(), runDir)}`)
  const formatGrading = (row) =>
    `typecheck=${row.typecheckPassed}/${row.trialCount} eslint=${row.eslintPassed}/${row.trialCount} behavior=${row.behaviorCounts.passed}/${row.behaviorCounts.passed + row.behaviorCounts.failed + row.behaviorCounts.skipped + row.behaviorCounts.missing} keyboard=${row.keyboardCounts.passed}/${row.keyboardCounts.passed + row.keyboardCounts.failed + row.keyboardCounts.skipped + row.keyboardCounts.missing} axe-states=${row.axeCounts.passed}/${row.axeCounts.passed + row.axeCounts.failed + row.axeCounts.skipped + row.axeCounts.missing} visual-captured=${row.visualCaptured}`
  for (const row of report.mockSummary ?? []) {
    console.log(`  [offline-mock ${row.condition}] ${formatGrading(row)}`)
  }
  for (const row of report.comparisonSummary) {
    console.log(
      `  [${row.condition}] ${formatGrading(row)} spend=$${row.usage.costUsd.toFixed(6)}`,
    )
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(error instanceof EvalBudgetError ? 2 : 1)
}
