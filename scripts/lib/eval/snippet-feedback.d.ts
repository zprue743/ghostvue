import type { Browser } from '@playwright/test'

import type { BudgetLedger } from './budget.d.ts'
import type { EvalToolEnvironment } from './mcp-client.d.ts'
import type {
  SnippetFeedbackCase,
  SnippetFeedbackCategory,
  SnippetFeedbackReview,
} from './snippet-feedback-cases.d.ts'
import type {
  BudgetLedgerSnapshot,
  BudgetPreflightResult,
  EvalCondition,
  EvalEnvironmentMetadata,
  EvalProviderName,
  EvalRunSettings,
  EvalTaskDefinition,
  ModelPricing,
  TokenUsage,
  ToolTraceEntry,
  TrialGradingResult,
} from './types.d.ts'

export type SnippetFeedbackArm = 'no-feedback' | 'immediate-feedback'
export type SnippetFeedbackOrigin = 'natural' | 'seeded'
export type Correctness = 'correct' | 'incorrect' | 'unverified'

export interface FeedbackDiagnostic {
  readonly rule: string
  readonly line: number
  readonly column: number
  readonly message: string
}

export type FeedbackSource = (
  sfcSource: string,
) => Promise<readonly FeedbackDiagnostic[]>

export interface FeedbackMatch {
  readonly truePositives: number
  readonly falsePositives: number
  readonly falseNegatives: number
}

export interface NumberSummary {
  readonly n: number
  readonly mean: number | null
  /** Sample standard deviation; null for fewer than two values. */
  readonly sd: number | null
  readonly min: number | null
  readonly max: number | null
}

export interface SnippetMockAgentContext {
  readonly origin: SnippetFeedbackOrigin
  readonly arm: SnippetFeedbackArm
  readonly task: EvalTaskDefinition
  readonly seededCase?: SnippetFeedbackCase
  /** 0 is the natural initial draft; revision turns follow. */
  readonly exchange: number
  readonly message: string
  readonly latestDraft: string | null
  readonly toolEnv: EvalToolEnvironment
}

export type SnippetMockAgent = (context: SnippetMockAgentContext) => Promise<{
  readonly text: string
  readonly inputTokens?: number
  readonly outputTokens?: number
}>

export interface GradeDraftOptions {
  readonly task: EvalTaskDefinition
  readonly sfcSource: string | null
  readonly stage: 'initial' | 'final'
  readonly artifactRelativeBase: string
}

export type SnippetFeedbackUnit =
  | { readonly origin: 'natural'; readonly task: EvalTaskDefinition }
  | {
      readonly origin: 'seeded'
      readonly task: EvalTaskDefinition
      readonly seededCase: SnippetFeedbackCase
    }

export interface SnippetTrialContext {
  readonly unit: SnippetFeedbackUnit
  readonly arm: SnippetFeedbackArm
  readonly repeat: number
  readonly repairBudget: number
  readonly provider: EvalProviderName
  readonly model: string
  readonly condition: EvalCondition
  readonly settings: EvalRunSettings
  readonly toolEnv: EvalToolEnvironment
  readonly toolsAvailable: readonly string[]
  readonly ledger: BudgetLedger
  readonly worstCasePerCallUsd: number
  readonly feedbackSource: FeedbackSource
  readonly lintDraft: (
    sfcSource: string,
  ) => Promise<TrialGradingResult['eslint']>
  readonly gradeDraft: (
    options: GradeDraftOptions,
  ) => Promise<TrialGradingResult>
  readonly mockAgent: SnippetMockAgent
  readonly now: () => number
  readonly runDir: string
  readonly fetchImpl: typeof fetch
  readonly env: NodeJS.ProcessEnv
}

export type SnippetTimelineEvent =
  | {
      readonly event: 'draft'
      readonly exchange: number
      readonly source: 'agent' | 'seeded'
    }
  | {
      readonly event: 'feedback'
      readonly exchange: number
      readonly diagnostics: number
    }
  | { readonly event: 'revision-request'; readonly exchange: number }

export interface SnippetExchange {
  readonly index: number
  readonly kind: 'initial' | 'revision'
  readonly messageHash: string
  readonly feedbackDelivered: boolean
  readonly feedbackDiagnostics: number
  readonly latencyMs: number
  readonly draftChanged: boolean
}

export interface SnippetDraftResult {
  readonly filePath: string | null
  readonly correctness: Correctness
  /** Feedback-rule diagnostics in a natural draft (0 for seeded drafts). */
  readonly usageDiagnostics: number
  readonly eslint: TrialGradingResult['eslint'] | null
  readonly grading: TrialGradingResult | null
  readonly skippedDimensions: readonly string[]
}

export interface SnippetFeedbackTrial {
  readonly origin: SnippetFeedbackOrigin
  readonly taskId: EvalTaskDefinition['id']
  readonly caseId: string | null
  readonly category: SnippetFeedbackCategory | null
  readonly arm: SnippetFeedbackArm
  readonly repeat: number
  readonly status: 'completed' | 'failed' | 'aborted-budget'
  readonly error?: string
  readonly toolsAvailable: readonly string[]
  readonly toolTrace: readonly ToolTraceEntry[]
  readonly revisionTurnsOffered: number
  /** Revision turns whose reply changed the draft. */
  readonly repairAttempts: number
  readonly exchanges: readonly SnippetExchange[]
  readonly timeline: readonly SnippetTimelineEvent[]
  readonly initial: SnippetDraftResult
  readonly final: SnippetDraftResult
  readonly feedback: {
    readonly turns: number
    readonly diagnosticsDelivered: number
    readonly latencyMs: number
    /**
     * Key comparison for the first feedback turn only (the seeded draft the
     * key covers). Later turns count toward `diagnosticsDelivered` only.
     */
    readonly truePositives: number | null
    readonly falsePositives: number | null
    readonly falseNegatives: number | null
  }
  /** Model time only; feedback time is in `feedback.latencyMs`. */
  readonly latencyMs: number
  readonly usage: TokenUsage
}

export interface SnippetFeedbackSummaryRow {
  readonly taskId?: string
  readonly category?: string
  readonly origin: SnippetFeedbackOrigin
  readonly arm: SnippetFeedbackArm
  readonly trials: number
  readonly completed: number
  readonly initialCorrect: number
  readonly initialIncorrect: number
  readonly finalCorrect: number
  readonly finalIncorrect: number
  readonly unverified: number
  readonly finalCorrectRateByRepeat: NumberSummary
  readonly repairAttempts: NumberSummary
  readonly feedbackDiagnosticsDelivered: number
  /** False positives on the first feedback turn of seeded trials. */
  readonly falsePositives: number | null
  readonly naturalErrorsInInitialDraft: number
  readonly latencyMs: NumberSummary
  readonly totalTokens: NumberSummary
  readonly costUsd: NumberSummary
  readonly totalCostUsd: number
}

export interface FeedbackAccuracyRow extends FeedbackMatch {
  readonly caseId: string
  readonly category: SnippetFeedbackCategory
  readonly expectedVerdict: 'error' | 'valid' | 'unverified'
  readonly diagnostics: number
}

export interface SnippetFeedbackReport {
  readonly schemaVersion: string
  readonly experiment: 'snippet-feedback'
  readonly evidence: 'offline-mock' | 'live'
  readonly evidenceNotice: string
  readonly runId: string
  readonly timestamp: string
  readonly provider: EvalProviderName
  readonly model: string
  readonly condition: EvalCondition
  readonly arms: readonly SnippetFeedbackArm[]
  readonly repeats: number
  readonly repairBudget: number
  readonly settings: EvalRunSettings
  readonly controlled: {
    readonly toolsAvailable: readonly string[]
    readonly systemPromptHash: string
    readonly revisionPromptHash: string
    readonly taskSetVersion: string
    readonly packageVersions: Readonly<Record<string, string>>
  }
  readonly feedbackSource: 'lintGeneratedSfc' | 'custom'
  readonly key: {
    readonly version: string
    readonly hash: string
    readonly review: SnippetFeedbackReview
  }
  readonly tasks: readonly {
    readonly id: EvalTaskDefinition['id']
    readonly version: string
    readonly promptHash: string
  }[]
  readonly cases: readonly {
    readonly id: string
    readonly taskId: EvalTaskDefinition['id']
    readonly category: SnippetFeedbackCategory
    readonly expectedVerdict: 'error' | 'valid' | 'unverified'
  }[]
  readonly preflight: BudgetPreflightResult
  readonly budget: BudgetLedgerSnapshot
  readonly environment: EvalEnvironmentMetadata
  readonly feedbackAccuracy: readonly FeedbackAccuracyRow[]
  readonly trials: readonly SnippetFeedbackTrial[]
  readonly summary: {
    readonly byTask: readonly SnippetFeedbackSummaryRow[]
    readonly byCategory: readonly SnippetFeedbackSummaryRow[]
  }
}

export interface RunSnippetFeedbackOptions {
  readonly repositoryRoot?: string
  readonly provider?: EvalProviderName
  readonly model?: string
  readonly budgetUsd?: number
  readonly allowPaid?: boolean
  readonly customPricing?: ModelPricing
  /** One condition shared by both arms (default `docs+mcp`). */
  readonly condition?: EvalCondition
  readonly tasks?: readonly string[]
  readonly cases?: readonly string[]
  readonly origins?: readonly SnippetFeedbackOrigin[]
  readonly repeats?: number
  readonly repairBudget?: number
  readonly settings?: Partial<EvalRunSettings>
  readonly outDir?: string
  readonly runId?: string
  readonly skipTypecheck?: boolean
  readonly skipBrowser?: boolean
  readonly ensureMcpBuilt?: boolean
  readonly browser?: Browser
  readonly env?: NodeJS.ProcessEnv
  readonly fetchImpl?: typeof fetch
  /** Test seams: scripted feedback, grading, tools, agent, and clock. */
  readonly feedbackSource?: FeedbackSource
  readonly lintDraft?: (
    sfcSource: string,
  ) => Promise<TrialGradingResult['eslint']>
  readonly gradeDraft?: (
    options: GradeDraftOptions,
  ) => Promise<TrialGradingResult>
  readonly toolEnv?: EvalToolEnvironment
  readonly mockAgent?: SnippetMockAgent
  readonly now?: () => number
}

export interface RunSnippetFeedbackResult {
  readonly report: SnippetFeedbackReport
  readonly runDir: string
  readonly resultsPath: string
  readonly summaryPath: string
}

export const SNIPPET_FEEDBACK_SCHEMA_VERSION: string
export const SNIPPET_FEEDBACK_ARMS: readonly SnippetFeedbackArm[]
export const DEFAULT_REPAIR_BUDGET: number
export const MAX_REPAIR_BUDGET: number
export const MAX_REPEATS: number
export const FEEDBACK_RULES: readonly string[]
export const REVISION_PROMPT: string
export const FEEDBACK_HEADER: string

export function parseFeedbackDiagnostics(
  messages: readonly string[],
): FeedbackDiagnostic[]
export function createLintFeedbackSource(repositoryRoot: string): FeedbackSource
export function buildFeedbackMessage(
  diagnostics: readonly FeedbackDiagnostic[],
): string
export function buildRevisionMessage(
  arm: SnippetFeedbackArm,
  diagnostics: readonly FeedbackDiagnostic[] | null,
): string
export function buildSeededPreamble(
  seededCase: SnippetFeedbackCase,
  task: EvalTaskDefinition,
): string
export function matchFeedbackToKey(
  seededCase: SnippetFeedbackCase,
  diagnostics: readonly FeedbackDiagnostic[],
): FeedbackMatch
export function scoreSeededDraft(
  seededCase: SnippetFeedbackCase,
  sfcSource: string | null,
): Correctness
export function scoreSeededDraftWithLint(
  seededCase: SnippetFeedbackCase,
  sfcSource: string | null,
  eslint: TrialGradingResult['eslint'] | null,
): Correctness
export function scoreNaturalGrading(grading: TrialGradingResult): {
  correctness: Correctness
  skippedDimensions: string[]
}
export function summarizeNumbers(values: readonly number[]): NumberSummary
export function createDefaultSnippetMockAgent(): SnippetMockAgent
export function buildSnippetFeedbackSummary(
  trials: readonly SnippetFeedbackTrial[],
): SnippetFeedbackReport['summary']
export function renderSnippetFeedbackMarkdown(
  report: SnippetFeedbackReport,
): string
export function runSnippetFeedbackEval(
  options?: RunSnippetFeedbackOptions,
): Promise<RunSnippetFeedbackResult>
