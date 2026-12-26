import type { Readable, Writable } from 'node:stream'

import type { McpStampMetadata } from './types.d.ts'

export interface DocsCorpusPage {
  readonly title: string
  readonly link: string
  readonly section: string
  readonly description?: string
  readonly body: string
}

export interface EvalToolDefinition {
  readonly name: string
  readonly description: string
  readonly inputSchema: Record<string, unknown>
}

export interface EvalToolEnvironment {
  readonly tools: readonly EvalToolDefinition[]
  readonly mcpStamp: McpStampMetadata | null
  readonly docsCorpusPageCount: number
  callTool(
    name: string,
    args: Record<string, unknown>,
  ): Promise<{ ok: boolean; content: string; error?: string }>
  close(): Promise<void>
}

/** One JSON-RPC response exactly as the server serialized it. */
export interface McpResponseFrame {
  readonly method: string
  readonly frame: string
}

export function loadDocsCorpus(
  repositoryRoot: string,
): Promise<readonly DocsCorpusPage[]>

export function createDocsOnlyToolEnvironment(options: {
  repositoryRoot: string
  ensureBuilt?: boolean
}): Promise<EvalToolEnvironment>

export function createMcpToolEnvironment(options: {
  repositoryRoot: string
  ensureBuilt?: boolean
  timeoutMs?: number
  onResponse?: (frame: McpResponseFrame) => void
}): Promise<EvalToolEnvironment>

export function connectMcpToolEnvironment(options: {
  input: Readable
  output: Writable
  onResponse?: (frame: McpResponseFrame) => void
}): Promise<EvalToolEnvironment>
