export const DEFAULT_TEST_MS: number

export interface ListedTest {
  project: string
  file: string
}

export interface ReportTest extends ListedTest {
  durationMs: number
  status: string | undefined
}

export interface ShardUnit {
  key: string
  project: string
  file: string
  tests: number
  estimatedMs: number
}

export interface Shard {
  units: ShardUnit[]
  estimatedMs: number
  tests: number
}

export function unitKey(project: string, file: string): string

export function collectReportTests(report: unknown): ReportTest[]

export function buildTimingTable(...reports: unknown[]): Record<string, number>

export function buildUnits(
  tests: ListedTest[],
  timings: Record<string, number>,
): ShardUnit[]

export function planShards(units: ShardUnit[], total: number): Shard[]

export const DRIFT_LIMITS: { unmatchedShare: number; spread: number }

export interface TimingDrift {
  shards: { plannedMs: number; measuredMs: number }[]
  units: number
  unmatched: { key: string; measuredMs: number }[]
  unmatchedShare: number
  stale: string[]
  spread: number
  drifted: boolean
}

export function measureTimingDrift(
  report: unknown,
  timings: Record<string, number>,
  options: { total: number; projects: readonly string[] },
): TimingDrift

export function parseShardArg(value: string): {
  current: number
  total: number
}

export function formatTestList(shard: Shard): string

export function isDocsScopedSpec(file: string, source: string): boolean
