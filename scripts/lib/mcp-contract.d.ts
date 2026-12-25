import { type McpHandshake, type McpSession } from './mcp-packed.js'

/** A `tools/call` result, as far as the contract checks read it. */
export interface McpToolResult {
  content: { type: string; text?: string | undefined }[]
  structuredContent?: Record<string, unknown> | undefined
  isError?: boolean | undefined
}

export type CallMcpTool = (
  name: string,
  args: Record<string, unknown>,
) => Promise<McpToolResult>

/** `packages/mcp/test/contract/response-limits.json`. */
export interface McpResponseLimits {
  /** How often the limit the whole result may be, text block included. */
  wholeResultFactor: number
  /** Bytes of the serialized structured result, per kind of answer. */
  responses: Record<string, number>
}

/** What to measure that no tool call lists. */
export interface ResponseLimitSources {
  /** The `tools/list` entries. */
  tools: readonly { name: string }[]
  /** Link of every bundled docs page. */
  docsLinks: readonly string[]
}

export interface ResponseLimitReport {
  problems: string[]
  /** Largest answer per limit, without source a client asked for. */
  measured: Record<string, { largest: number; count: number; request: string }>
}

export interface ContractMatrixOptions {
  /** Frozen `1.0.0` output schemas by tool name. */
  outputSchemas: Record<string, unknown>
  /** Tools whose default answer is compact. */
  tools: readonly string[]
}

export interface ContractMatrixReport {
  problems: string[]
  passed: string[]
}

/** Tools that answer compactly by default and take `detail`. */
export const COMPACT_TOOLS: readonly string[]

export function jsonBytes(value: unknown): number

export function checkResponseLimits(
  call: CallMcpTool,
  limits: McpResponseLimits,
  sources: ResponseLimitSources,
): Promise<ResponseLimitReport>

export function checkContractMatrix(
  call: CallMcpTool,
  options: ContractMatrixOptions,
): Promise<ContractMatrixReport>

/** Opens a new session to the server under test. */
export type OpenMcpSession = (handshake: McpHandshake) => Promise<McpSession>

export function checkOlderHosts(
  open: OpenMcpSession,
): Promise<ContractMatrixReport>
