import type { GhostLineDiffRow } from '@ghostvue/core/diff'

import type { readDiffHunks } from './diff-hunks'
import type { GhostDiffHunk, GhostDiffLine } from './ghost-diff'

/** A whole number of 1 or more. */
export const isValidStart = (start: number) =>
  Number.isInteger(start) && start >= 1

/** How far a start moves the numbers. A wrong one counts as 1. */
export const startOffset = (start: number) =>
  isValidStart(start) ? start - 1 : 0

/**
 * A read diff with the line numbers of the files that two excerpts are from
 * (docs/components/diff-spec.md, "Line numbers of an excerpt"). It copies the
 * lines, so a new start does not compare the texts again. Rows keep the keys
 * they were made with: what an app puts below a line stays mounted.
 */
export function moveDiffLines(
  diff: ReturnType<typeof readDiffHunks>,
  before: number,
  after: number,
) {
  const moved = new Map<GhostDiffLine, GhostDiffLine>()
  const hunks = new Map<GhostDiffLine, GhostDiffHunk>()
  const lines = diff.lines.map((line) => {
    const { beforeLine, afterLine } = line
    const copy: GhostDiffLine = {
      ...line,
      beforeLine: beforeLine === null ? null : beforeLine + before,
      afterLine: afterLine === null ? null : afterLine + after,
    }
    moved.set(line, copy)
    const hunk = diff.hunks.get(line)
    if (hunk) {
      hunks.set(copy, {
        ...hunk,
        beforeStart: hunk.beforeStart + before,
        afterStart: hunk.afterStart + after,
      })
    }
    return copy
  })
  return {
    diff: { ...diff, lines, hunks },
    move: (row: GhostLineDiffRow): GhostLineDiffRow =>
      row.kind === 'gap'
        ? row
        : { ...row, line: moved.get(row.line) ?? row.line },
  }
}
