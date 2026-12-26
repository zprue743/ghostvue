/*
 * Types of the named exports in review-actions.vue's plain
 * `<script lang="ts">` block, for TypeScript programs that do not compile SFCs
 * (the root project that type-aware lint uses for tests). vue-tsc resolves the
 * SFC itself and never reads this file. Keep it in step with the SFC.
 */
import type { GhostDiffHunk } from '@ghostvue/themes'

export interface HunkDecision {
  hunk: GhostDiffHunk
  accepted: boolean
}

export declare function applyReview(
  before: string,
  after: string,
  decisions: readonly HunkDecision[],
  useNewLineEndings?: boolean,
): string
