import type {
  ManifestEntry,
  VerificationStatus,
} from './accessibility-verification.js'
import type { StatusGap, StatusRequirement } from './component-status.js'

export const READINESS_REPORT_VERSION: 1
export const READINESS_REQUIREMENTS: readonly {
  requirement: StatusRequirement
  level: 'beta' | 'stable'
}[]

export interface SpecFrontmatterEntry {
  path: string
  frontmatter: Record<string, unknown>
}

export interface ComponentReadiness {
  component: string
  package: string | null
  /** `null` when no manifest describes the root component. */
  manifest: string | null
  /** Declared manifest `status`. */
  status: string | null
  /** Highest status `pnpm manifests` would accept on today's evidence. */
  allowedStatus: 'experimental' | 'beta' | 'stable' | null
  spec: { path: string; status: string | null }
  usagePage: { path: string; exists: boolean }
  examples: number | null
  placeholderDescriptions: string[] | null
  keyboard: { declared: string[] } | null
  verification: {
    automatedKeyboard: VerificationStatus
    manual: VerificationStatus
    assistiveTechnology: VerificationStatus
  } | null
  requirements: Record<StatusRequirement, boolean> | null
  gaps: StatusGap[]
}

export interface ReadinessReport {
  version: 1
  components: ComponentReadiness[]
  unclaimedManifests: string[]
  totals: {
    components: number
    withManifest: number
    approvedSpec: number
    allowsBeta: number
    allowsStable: number
    requirementsMet: Record<StatusRequirement, number>
  }
}

export function loadSpecFrontmatter(
  repositoryRoot: string,
): Promise<SpecFrontmatterEntry[]>
export function buildReadinessReport(input: {
  specs: readonly SpecFrontmatterEntry[]
  manifests: readonly ManifestEntry[]
  docExists: (path: string) => boolean
}): ReadinessReport
export function readComponentReadiness(
  repositoryRoot: string,
): Promise<ReadinessReport>
export function formatReadinessReport(report: ReadinessReport): string
