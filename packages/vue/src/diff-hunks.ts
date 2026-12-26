import type { GhostDiffHunk, GhostDiffLine } from './ghost-diff'

/** Runs of changed lines in a line diff, by the last line of each. */
export function findDiffHunks(
  lines: readonly GhostDiffLine[],
): ReadonlyMap<GhostDiffLine, GhostDiffHunk> {
  const hunks = new Map<GhostDiffLine, GhostDiffHunk>()
  let hunk = emptyHunk(0, 1, 1)
  lines.forEach((line, position) => {
    if (line.change === 'unchanged') {
      hunk = emptyHunk(
        hunks.size,
        (line.beforeLine ?? 0) + 1,
        (line.afterLine ?? 0) + 1,
      )
      return
    }
    if (line.change === 'removed') hunk.beforeCount += 1
    else hunk.afterCount += 1
    const next = lines[position + 1]
    if (!next || next.change === 'unchanged') hunks.set(line, hunk)
  })
  return hunks
}

function emptyHunk(
  index: number,
  beforeStart: number,
  afterStart: number,
): GhostDiffHunk {
  return { index, beforeStart, beforeCount: 0, afterStart, afterCount: 0 }
}
