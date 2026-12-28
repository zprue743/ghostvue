import type { GhostLineDiffRow } from '@ghostvue/core/diff'
import type { CSSProperties } from 'vue'

import type { GhostDiffHunk, GhostDiffLine } from './ghost-diff'

export type DiffSide = 'before' | 'after'

export const DIFF_SIDES = ['before', 'after'] as const

type LineRow = Extract<GhostLineDiffRow, { kind: 'line' }>

/** One row with two sides: a marker, or a line on at least one of them. */
export type DiffSidesRow =
  | Extract<GhostLineDiffRow, { kind: 'gap' }>
  | {
      kind: 'lines'
      key: string
      before: GhostDiffLine | undefined
      after: GhostDiffLine | undefined
      /** The run of changed lines that ends with this row. */
      hunk?: GhostDiffHunk | undefined
    }

/**
 * Puts the rows of one column beside each other. In a run of changed lines, the
 * first removed line is beside the first added one, and so on, as in
 * `counterpart`. An unchanged line is on both sides.
 */
export function toDiffSides(
  rows: readonly GhostLineDiffRow[],
  hunks: ReadonlyMap<GhostDiffLine, GhostDiffHunk>,
): DiffSidesRow[] {
  const result: DiffSidesRow[] = []
  let removed: LineRow[] = []
  let added: LineRow[] = []
  for (const row of rows) {
    if (row.kind === 'gap') {
      result.push(row)
      continue
    }
    const { key, line } = row
    if (line.change === 'unchanged') {
      result.push({ kind: 'lines', key, before: line, after: line })
      continue
    }
    ;(line.change === 'removed' ? removed : added).push(row)
    // Its last line ends a run. Two runs can meet without a line between them.
    const hunk = hunks.get(line)
    if (!hunk) continue
    const count = Math.max(removed.length, added.length)
    for (let index = 0; index < count; index += 1) {
      const pair = [removed[index], added[index]] as const
      result.push({
        kind: 'lines',
        key: pair.map((side) => side?.key).join('/'),
        before: pair[0]?.line,
        after: pair[1]?.line,
        hunk: index === count - 1 ? hunk : undefined,
      })
    }
    removed = []
    added = []
  }
  return result
}

/** Private: whether the text of a side can be selected, set on the table. */
export const selectVariable = (side: DiffSide) =>
  `--_ghost-diff-select-${side}` as const

/** Lets the table choose the side that a selection takes. */
export function sideSelection(side: DiffSide): CSSProperties {
  // Typed as the keyword it stands for: the types have no variables.
  const value = `var(${selectVariable(side)})` as 'text'
  return { '-webkit-user-select': value, userSelect: value }
}
