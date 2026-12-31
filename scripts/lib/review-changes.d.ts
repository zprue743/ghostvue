import type {
  ManifestEntry,
  VerificationStatus,
} from './accessibility-verification.js'

export const REVIEW_CHANGES_VERSION: 1

export interface ComparedReview {
  category: 'manual' | 'assistiveTechnology'
  /** "Keyboard", or the screen reader, browser and platform. */
  pairing: string
  /** Result of the whole category in the manifest. */
  status: VerificationStatus
  /** Tested version or commit. */
  revision: string
  date: string
  reviewer: string
  /** Changed files behind the component; `null` when it cannot be compared. */
  files: string[] | null
}

export interface ReviewedComponent {
  component: string
  state: 'changed' | 'unchanged' | 'unknown' | 'not-reviewed'
  /** The latest review of each pairing. */
  reviews: ComparedReview[]
}

export interface ReviewChangesReport {
  version: typeof REVIEW_CHANGES_VERSION
  components: ReviewedComponent[]
  /** Changed styles and tokens that every themed component uses. */
  themeWide: { revision: string; files: string[] | null }[]
}

/** The manifest fields that say which files a component has. */
export interface FamilyMember {
  name: string
  relations?: { family: string; root: string }
}

export interface ReviewChangesInput {
  manifests: readonly ManifestEntry[]
  /** Files behind a root component, given its manifests and its parts'. */
  filesOf: (
    component: string,
    family: readonly FamilyMember[],
  ) => ReadonlySet<string>
  /** Changed files, or `null` when the revision is not known. */
  changedSince: (revision: string) => readonly string[] | null
}

export function buildReviewChangesReport(
  input: ReviewChangesInput,
): ReviewChangesReport
export function createChangeReader(
  repositoryRoot: string,
): (revision: string) => string[] | null
export function createComponentFileReader(
  repositoryRoot: string,
): Promise<ReviewChangesInput['filesOf']>
export function readReviewChanges(
  repositoryRoot: string,
): Promise<ReviewChangesReport>
export function formatReviewChangesReport(report: ReviewChangesReport): string
