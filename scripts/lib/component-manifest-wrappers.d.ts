import type { ManifestEntry } from './component-manifest-relations.js'

export interface WrapperSource {
  name: string
  file: string
  source: string
}

export function readWrapperPropDefaults(
  source: string,
): Map<string, string | number | boolean | null | undefined>

export function validateWrapperProps(
  entries: readonly ManifestEntry[],
  wrappers: readonly WrapperSource[],
): string[]

export function readThemedWrappers(
  repositoryRoot: string,
): Promise<WrapperSource[]>
