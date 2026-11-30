import type { ManifestEntry } from './accessibility-verification.js'

export function validateManifestDescriptions(
  manifest: unknown,
  options: { file: string },
): string[]
export function validateRepositoryDescriptions(
  entries: readonly ManifestEntry[],
): string[]
