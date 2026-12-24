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

export function runMcpStdioSmoke(options: {
  command: string
  args?: readonly string[]
  cwd: string
  env?: NodeJS.ProcessEnv
  assetBundleId: string
  /** When set, every tool's `ghostvue.manifestSchemaId` stamp must equal it. */
  manifestSchemaId?: string
  timeoutMs?: number
}): Promise<{ tools: string[]; calls: string[]; results: McpCallResult[] }>

export function runMcpCommandSmoke(options: {
  command: string
  args?: readonly string[]
  cwd: string
  env?: NodeJS.ProcessEnv
  results: readonly McpCallResult[]
  timeoutMs?: number
}): Promise<string[]>
