export type GuardTierId = 'maintainer' | 'second-review'

export interface GuardTier {
  id: GuardTierId
  labels: readonly string[]
  description: string
  patterns: readonly RegExp[]
}

export interface GuardedPathsEntry {
  tier: GuardTierId
  labels: readonly string[]
  description: string
  paths: string[]
  approved: boolean
}

export interface OutdatedWorkflowChange {
  baseRef: string
  /** Null when the count was not supplied, which also fails the check. */
  commitsBehind: number | null
  paths: string[]
}

export interface GuardedPathsEvaluation {
  status: 'pass' | 'fail'
  guarded: GuardedPathsEntry[]
  outdated: OutdatedWorkflowChange | null
}

export const MAINTAINER_APPROVAL_LABEL: 'guarded-change-approved'
export const SECOND_REVIEW_LABEL: 'second-review-approved'
export const GUARD_TIERS: readonly GuardTier[]
export const UP_TO_DATE_PATTERN: RegExp

export function matchGuardTier(
  filePath: string,
  tiers?: readonly GuardTier[],
): GuardTier | null

export function collectGuardedImports(params: {
  scriptPaths: readonly string[]
  readFile: (path: string) => string | null
  tiers?: readonly GuardTier[]
}): Set<string>

export function pathsRequiringUpToDateBase(
  files: readonly (string | { path: string })[],
): string[]

export function fetchCommitsBehindBase(params: {
  repository: string
  baseRef: string
  headSha: string
  token: string
  apiUrl?: string
  fetchImpl?: typeof fetch
}): Promise<number>

export function evaluateGuardedPaths(params: {
  files: readonly (string | { path: string })[]
  labels: readonly string[]
  tiers?: readonly GuardTier[]
  guardedImports?: ReadonlySet<string>
  commitsBehindBase?: number
  baseRef?: string
}): GuardedPathsEvaluation

export function formatGuardedPathsReport(result: GuardedPathsEvaluation): string
