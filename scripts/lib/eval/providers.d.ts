import type { BudgetLedger } from './budget.d.ts'
import type { EvalToolEnvironment } from './mcp-client.d.ts'
import type {
  EvalCondition,
  EvalProviderName,
  EvalRunSettings,
  EvalTaskDefinition,
  MockProfile,
  TokenUsage,
  ToolTraceEntry,
} from './types.d.ts'

export interface AgentTrialOutcome {
  readonly status: 'completed' | 'failed' | 'aborted-budget'
  readonly sfcSource: string | null
  readonly toolTrace: readonly ToolTraceEntry[]
  readonly usage: TokenUsage
  readonly error?: string
}

export function extractVueSfc(text: string): string | null

export function buildSystemPrompt(condition: EvalCondition): string

export function runAgentTrial(options: {
  provider: EvalProviderName
  model: string
  condition: EvalCondition
  task: EvalTaskDefinition
  settings: EvalRunSettings
  toolEnv: EvalToolEnvironment
  ledger: BudgetLedger
  worstCasePerCallUsd: number
  mockProfile?: MockProfile
  fetchImpl?: typeof fetch
  env?: NodeJS.ProcessEnv
  mockSolver?: (options: {
    condition: EvalCondition
    task: EvalTaskDefinition
    toolEnv: EvalToolEnvironment
  }) => Promise<{
    sfcSource: string
    inputTokens?: number
    outputTokens?: number
  }>
}): Promise<AgentTrialOutcome>

export function invokeRecordedTool(
  toolEnv: EvalToolEnvironment,
  step: number,
  name: string,
  args: Record<string, unknown>,
  trace: ToolTraceEntry[],
): Promise<string>

export interface LiveAgentSessionOptions {
  readonly provider: Exclude<EvalProviderName, 'mock'>
  readonly model: string
  readonly condition: EvalCondition
  readonly settings: EvalRunSettings
  readonly toolEnv: EvalToolEnvironment
  readonly ledger: BudgetLedger
  readonly worstCasePerCallUsd: number
  readonly fetchImpl: typeof fetch
  readonly env: NodeJS.ProcessEnv
  readonly trace: ToolTraceEntry[]
  readonly recordTurn: (usage: {
    inputTokens?: number
    outputTokens?: number
  }) => void
}

export interface LiveAgentSession {
  /** Sends one user message and resolves with the model's final text reply. */
  send(userText: string): Promise<string>
}

export function createLiveAgentSession(
  options: LiveAgentSessionOptions,
): LiveAgentSession
