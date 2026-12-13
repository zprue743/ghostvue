import type { EvalTaskDefinition } from './types.d.ts'

export type SnippetFeedbackCategory =
  | 'unknown-prop'
  | 'unknown-slot'
  | 'undeclared-v-model'
  | 'valid'
  | 'ambiguous-dynamic'

export type SnippetFeedbackRule =
  | 'ghostvue/no-unknown-props'
  | 'ghostvue/no-unknown-slots'
  | 'ghostvue/no-undeclared-v-model'

export interface SnippetFeedbackExpectedFinding {
  readonly rule: SnippetFeedbackRule
  readonly component: string
  readonly package: '@ghostvue/vue' | '@ghostvue/themes'
  /** Prop, slot, or model name as written in the snippet. */
  readonly name: string
}

/**
 * A final draft repairs the case when it satisfies at least one accepted fix
 * (every `absent` substring missing, every `present` substring found) and
 * still contains every `mustKeep` substring. Valid cases have no accepted
 * fixes; they only need to keep their `mustKeep` text.
 */
export interface SnippetFeedbackRepairKey {
  readonly acceptedFixes: readonly {
    readonly absent: readonly string[]
    readonly present: readonly string[]
  }[]
  readonly mustKeep: readonly string[]
}

export type SnippetFeedbackExpected =
  | {
      readonly verdict: 'error'
      readonly findings: readonly SnippetFeedbackExpectedFinding[]
      readonly repair: SnippetFeedbackRepairKey
    }
  | {
      readonly verdict: 'valid'
      readonly findings: readonly []
      readonly repair: SnippetFeedbackRepairKey
    }
  | {
      readonly verdict: 'unverified'
      readonly unverifiedReason:
        'spread-binding' | 'dynamic-argument' | 'dynamic-component'
      readonly findings: readonly []
    }

export interface SnippetFeedbackCase {
  readonly id: string
  readonly taskId: EvalTaskDefinition['id']
  readonly origin: 'seeded'
  readonly category: SnippetFeedbackCategory
  readonly description: string
  /** Manifests the expected result was derived from. */
  readonly basis: readonly string[]
  readonly sfc: string
  readonly expected: SnippetFeedbackExpected
  /**
   * A correct repair used only by the offline mock agent. It is never part of
   * the answer key and never shown to a live model.
   */
  readonly mockRepair?: string
}

export interface SnippetFeedbackReview {
  readonly method: string
  readonly reviewedAgainst: string
}

export const SNIPPET_FEEDBACK_KEY_VERSION: string
export const SNIPPET_FEEDBACK_KEY_HASH: string
export const SNIPPET_FEEDBACK_KEY_REVIEW: SnippetFeedbackReview
export const SNIPPET_FEEDBACK_CASES: readonly SnippetFeedbackCase[]

export function resolveSnippetFeedbackCases(
  ids: readonly string[] | undefined,
): readonly SnippetFeedbackCase[]
