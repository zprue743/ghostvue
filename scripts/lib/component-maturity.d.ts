import type { ManifestEntry } from './accessibility-verification.js'
import type { ManifestFamily } from './component-manifests.js'

/** A part or themed wrapper that stays behind its root on purpose. */
export interface MaturityException {
  package: string
  component: string
  /** The status it keeps. */
  status: string
  /** Why it differs, and what would close the difference. */
  reason: string
}

export const MATURITY_EXCEPTIONS_FILE: string
export function validateFamilyMaturity(
  entries: readonly ManifestEntry[],
  families: ReadonlyMap<string, ManifestFamily>,
  exceptions: { exceptions: readonly MaturityException[] },
): string[]
export function validatePageMaturity(
  markdown: string,
  options: {
    file: string
    statusOf: (name: string, packageName: string) => string | undefined
    /** The root a usage guide documents. */
    root?: string
  },
): string[]
export function validateRepositoryMaturity(
  repositoryRoot: string,
  entries: readonly ManifestEntry[],
): Promise<string[]>
