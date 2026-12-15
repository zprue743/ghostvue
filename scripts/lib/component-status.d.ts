import type { ManifestEntry } from './accessibility-verification.js'

export type ComponentStatus = 'experimental' | 'beta' | 'stable' | 'deprecated'

export const COMPONENT_STATUSES: readonly ComponentStatus[]

/** Policy requirement a status gap fails, named after the evidence it needs. */
export type StatusRequirement =
  | 'spec'
  | 'usagePage'
  | 'examples'
  | 'descriptions'
  | 'automatedKeyboard'
  | 'manual'
  | 'assistiveTechnology'

export interface StatusGap {
  requirement: StatusRequirement
  /**
   * Lowest status the gap blocks. Verification-contract errors block `beta`
   * even in the `manual` and `assistiveTechnology` categories, because
   * `pnpm manifests` rejects them at any status.
   */
  level: 'beta' | 'stable'
  message: string
}

export function placeholderMembers(manifest: Record<string, unknown>): string[]
export function declaredKeys(manifest: Record<string, unknown>): string[]
export function statusGaps(
  manifest: Record<string, unknown>,
  status: unknown,
  options: { docExists: (path: string) => boolean },
): StatusGap[]
export function usagePageForSpec(specPath: string): string
export function validateStatusContract(
  manifest: Record<string, unknown>,
  options: { file: string; docExists: (path: string) => boolean },
): string[]
export function validateRepositoryStatus(
  repositoryRoot: string,
  entries: readonly ManifestEntry[],
): string[]
