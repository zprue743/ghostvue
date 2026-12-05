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

export interface GuardedPathsEvaluation {
  status: 'pass' | 'fail'
  guarded: GuardedPathsEntry[]
}

export const MAINTAINER_APPROVAL_LABEL: 'guarded-change-approved'
export const SECOND_REVIEW_LABEL: 'second-review-approved'
export const GUARD_TIERS: readonly GuardTier[]

export function matchGuardTier(
  filePath: string,
  tiers?: readonly GuardTier[],
): GuardTier | null

export function evaluateGuardedPaths(params: {
  files: readonly (string | { path: string })[]
  labels: readonly string[]
  tiers?: readonly GuardTier[]
}): GuardedPathsEvaluation

export function formatGuardedPathsReport(result: GuardedPathsEvaluation): string
