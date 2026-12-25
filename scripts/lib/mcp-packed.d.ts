export const MCP_INSTALL_SIZE_BUDGET_BYTES: number
export const MCP_TOOL_NAMES: readonly string[]

export function publishedContentProblems(entries: readonly string[]): string[]

export function apparentSize(
  directory: string,
  options?: { exclude?: readonly string[] },
): Promise<number>

export function formatMiB(bytes: number): string

export interface InstallSizeMeasurement {
  totalBytes: number
  assetBytes: number
  budgetBytes?: number
}

export function evaluateInstallSize(measurement: InstallSizeMeasurement): {
  gatedBytes: number
  budgetBytes: number
  withinBudget: boolean
}

export function renderInstallSizeReport(
  measurement: InstallSizeMeasurement & { packageCount: number },
): string

/** One successful tool call the stdio smoke test made. */
export interface McpCallResult {
  name: string
  args: Record<string, unknown>
  structuredContent: Record<string, unknown>
}

/** How to start a stdio server. */
export interface McpLaunch {
  command: string
  args?: readonly string[]
  cwd: string
  env?: NodeJS.ProcessEnv
  /** Longest wait for one answer. Default 30 seconds. */
  timeoutMs?: number
}

/** An initialized connection to a stdio server. */
export interface McpSession {
  /** Resolves to the JSON-RPC `result`; a JSON-RPC error rejects. */
  request(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<Record<string, unknown>>
  close(): Promise<void>
}

export function openMcpSession(options: McpLaunch): Promise<McpSession>

export function runMcpStdioSmoke(
  options: McpLaunch & {
    assetBundleId: string
    /** When set, every tool's `ghostvue.manifestSchemaId` stamp must equal it. */
    manifestSchemaId?: string
  },
): Promise<{ tools: string[]; calls: string[]; results: McpCallResult[] }>

export function runMcpCommandSmoke(options: {
  command: string
  args?: readonly string[]
  cwd: string
  env?: NodeJS.ProcessEnv
  results: readonly McpCallResult[]
  timeoutMs?: number
}): Promise<string[]>
