import type { ManifestEntry } from './component-manifest-relations.js'

export function validateRepositoryContracts(
  repositoryRoot: string,
  entries: readonly ManifestEntry[],
): Promise<string[]>
