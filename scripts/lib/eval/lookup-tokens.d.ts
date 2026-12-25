import type { EvalToolEnvironment, McpResponseFrame } from './mcp-client.d.ts'

export interface LookupTask {
  readonly exampleId: string
  readonly name: string
  /** Package whose contract is read. Defaults to `@ghostvue/themes`. */
  readonly package?: string
}

export interface EncodingCounts {
  readonly o200k_base: number
  readonly cl100k_base: number
}

export interface ChannelCounts {
  /** The JSON-RPC response frame as the server wrote it. */
  readonly wire: EncodingCounts
  /** What the eval harness gives the model. */
  readonly visible: EncodingCounts
}

export interface LookupCounts {
  /** Name search, full contract, and one example by id. */
  readonly oneExample: ChannelCounts
  /** The same search and contract with every example for the component. */
  readonly allExamples: ChannelCounts
}

export interface LookupTokenMeasurement {
  readonly ghostvueVersion: string
  readonly toolSchemas: ChannelCounts
  readonly lookups: Readonly<Record<string, LookupCounts>>
  /** Examples-only comparison over every id, in visible o200k_base tokens. */
  readonly catalog: {
    readonly examples: number
    /** Ids where a list without source plus one example is the smaller read. */
    readonly listThenOneIsSmaller: number
    readonly medianReductionPercent: number
  }
}

/** The committed `lookup-token-baseline.json`. */
export interface LookupTokenBaseline extends LookupTokenMeasurement {
  readonly tokenizer: { readonly package: string; readonly version: string }
  /** Growth over the recorded counts that the check still accepts. */
  readonly growthLimitPercent: number
}

/** Connects to a server and reports every response frame it writes. */
export type ConnectLookupServer = (
  onResponse: (frame: McpResponseFrame) => void,
) => Promise<EvalToolEnvironment>

export const LOOKUP_TASKS: readonly LookupTask[]

export function measureLookupTokens(
  connect: ConnectLookupServer,
): Promise<LookupTokenMeasurement>
