import type { ManifestEntry } from './accessibility-verification.js'

export function validateManifestDescriptions(
  manifest: unknown,
  options: { file: string },
): string[]
export function validateRepositoryDescriptions(
  entries: readonly ManifestEntry[],
): string[]
export const SUMMARY_MAX_WORDS: number
export const SUMMARY_SCHEMA_VERSION: string
export function validateManifestSummary(
  manifest: unknown,
  options: { file: string },
): string[]
export function validateRepositorySummaries(
  entries: readonly ManifestEntry[],
): string[]
