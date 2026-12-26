/** One line of a line diff. */
export interface GhostDiffLine {
  /** Whether the line was added, removed, or is the same in both texts. */
  change: 'added' | 'removed' | 'unchanged'
  /** The line's text, without its line ending. */
  text: string
  /** 1-based line number in `before`; `null` for an added line. */
  beforeLine: number | null
  /** 1-based line number in `after`; `null` for a removed line. */
  afterLine: number | null
  /**
   * Text of the line this one is compared with: in one run of changed lines,
   * the first removed line goes with the first added one, and so on. `null` for
   * an unchanged line and for a line without a partner.
   */
  counterpart: string | null
}

/** Result of {@link computeLineDiff}. */
export interface GhostLineDiff {
  /** Every line of both texts; removed lines come first within a change. */
  lines: readonly GhostDiffLine[]
  /** Number of added lines. */
  added: number
  /** Number of removed lines. */
  removed: number
  /** Unchanged lines whose line ending differs between the two texts. */
  lineEndingChanges: number
}

/** A run of skipped unchanged lines, or one line to show. */
export type GhostLineDiffRow =
  | { kind: 'line'; key: string; line: GhostDiffLine }
  | { kind: 'gap'; key: string; count: number }

/**
 * Added plus removed lines one search may use before it settles for its best
 * partial match. Bounds each search to about LIMIT² / 2 steps and as many
 * stored positions, so two unrelated files cost time in proportion to their
 * length instead of its square (docs/components/diff-spec.md, "Performance").
 */
const SEARCH_LIMIT = 1000

/** Below every valid position, also after the `+ 1` of a removal step. */
const UNREACHABLE = -2

interface SplitText {
  texts: string[]
  endings: string[]
}

/*
 * A line ending closes a line, so `'a\n'` is one line and `''` is none. A lone
 * `\r` ends a line too: HTML parsers turn it into `\n`, so keeping it inside a
 * line would make server markup differ from the client's text.
 */
function splitLines(text: string): SplitText {
  const texts: string[] = []
  const endings: string[] = []
  const lineBreak = /\r\n|\n|\r/g
  let start = 0
  for (const match of text.matchAll(lineBreak)) {
    texts.push(text.slice(start, match.index))
    endings.push(match[0])
    start = match.index + match[0].length
  }
  if (start < text.length) {
    texts.push(text.slice(start))
    endings.push('')
  }
  return { texts, endings }
}

/** Replaces each distinct line by a number, so comparing lines is cheap. */
function internLines(
  texts: readonly string[],
  ids: Map<string, number>,
): Int32Array {
  return Int32Array.from(texts, (text) => {
    const known = ids.get(text)
    if (known !== undefined) return known
    ids.set(text, ids.size)
    return ids.size - 1
  })
}

/*
 * Myers' greedy edit-distance search ("An O(ND) Difference Algorithm", 1986)
 * over a[aStart, aEnd) and b[bStart, bEnd), marking changed lines.
 *
 * `reached[d][i]` is the furthest position in `a` reachable with d changes on
 * diagonal k = 2i - d (k = position in `a` minus position in `b`). Diagonals
 * change parity with every d, so d + 1 entries describe a whole step, and the
 * neighbors k - 1 and k + 1 of the step before are entries i - 1 and i.
 *
 * A search that reaches the limit commits the path to its furthest position
 * and starts again from there. Each search advances by at least one line, so
 * the loop ends, and every line is still marked consistently: only the
 * guarantee of a smallest result is lost.
 */
function markChanges(
  a: Int32Array,
  b: Int32Array,
  bounds: { aStart: number; aEnd: number; bStart: number; bEnd: number },
  removed: Uint8Array,
  added: Uint8Array,
  limit: number,
): void {
  const { aEnd, bEnd } = bounds
  let { aStart, bStart } = bounds

  while (aStart < aEnd && bStart < bEnd) {
    const aSize = aEnd - aStart
    const bSize = bEnd - bStart
    const reached: Int32Array[] = []
    let endIndex = -1
    let step = 0

    for (; ; step += 1) {
      const current = new Int32Array(step + 1).fill(UNREACHABLE)
      const previous = reached[step - 1]
      for (let index = 0; index <= step; index += 1) {
        const diagonal = 2 * index - step
        let x = previous
          ? Math.max(
              afterRemoval(previous, index, aSize),
              afterAddition(previous, index, diagonal, bSize),
            )
          : 0
        if (x < 0) continue
        while (
          x < aSize &&
          x - diagonal < bSize &&
          a[aStart + x] === b[bStart + x - diagonal]
        ) {
          x += 1
        }
        current[index] = x
        if (x === aSize && x - diagonal === bSize) endIndex = index
      }
      reached.push(current)
      if (endIndex >= 0) break
      if (step === limit) {
        endIndex = furthestIndex(current, step)
        break
      }
    }

    const endX = reached[step]?.[endIndex] ?? 0
    const endY = endX - (2 * endIndex - step)

    // Walk the path back to the start, marking the one change of each step.
    for (let index = endIndex; step > 0; step -= 1) {
      const previous = reached[step - 1]
      if (!previous) break
      const diagonal = 2 * index - step
      const viaRemoval = afterRemoval(previous, index, aSize)
      const viaAddition = afterAddition(previous, index, diagonal, bSize)
      if (viaRemoval > viaAddition) {
        removed[aStart + viaRemoval - 1] = 1
        index -= 1
      } else {
        added[bStart + viaAddition - diagonal - 1] = 1
      }
    }

    aStart += endX
    bStart += endY
  }

  removed.fill(1, aStart, aEnd)
  added.fill(1, bStart, bEnd)
}

/** Position in `a` after removing one more line, or below 0 when impossible. */
function afterRemoval(previous: Int32Array, index: number, aSize: number) {
  const x = (previous[index - 1] ?? UNREACHABLE) + 1
  return x <= aSize ? x : UNREACHABLE
}

/** Position in `a` after adding one more line, or below 0 when impossible. */
function afterAddition(
  previous: Int32Array,
  index: number,
  diagonal: number,
  bSize: number,
) {
  const x = previous[index] ?? UNREACHABLE
  return x - diagonal <= bSize ? x : UNREACHABLE
}

/** Entry whose path covers the most lines of both texts together. */
function furthestIndex(current: Int32Array, step: number): number {
  let best = 0
  let bestCovered = -1
  current.forEach((x, index) => {
    const covered = x < 0 ? -1 : 2 * x - (2 * index - step)
    if (covered > bestCovered) {
      best = index
      bestCovered = covered
    }
  })
  return best
}

/**
 * Line diff of two texts. The unchanged and removed lines are the lines of
 * `before` in order, and the unchanged and added lines those of `after`.
 */
export function computeLineDiff(before: string, after: string): GhostLineDiff {
  return computeLineDiffWithin(before, after, SEARCH_LIMIT)
}

/** {@link computeLineDiff} with its own search limit, for tests. */
export function computeLineDiffWithin(
  before: string,
  after: string,
  limit: number,
): GhostLineDiff {
  const old = splitLines(before)
  const next = splitLines(after)
  const ids = new Map<string, number>()
  const a = internLines(old.texts, ids)
  const b = internLines(next.texts, ids)

  // Most edits touch a small part of a file, so set equal ends aside first.
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start += 1
  }
  let aEnd = a.length
  let bEnd = b.length
  while (aEnd > start && bEnd > start && a[aEnd - 1] === b[bEnd - 1]) {
    aEnd -= 1
    bEnd -= 1
  }

  const removed = new Uint8Array(a.length)
  const added = new Uint8Array(b.length)
  markChanges(
    a,
    b,
    { aStart: start, aEnd, bStart: start, bEnd },
    removed,
    added,
    limit,
  )

  const result = { added: 0, removed: 0, lineEndingChanges: 0 }
  const lines: GhostDiffLine[] = []
  let x = 0
  let y = 0
  while (x < a.length || y < b.length) {
    const beforeStart = x
    const afterStart = y
    while (removed[x]) x += 1
    while (added[y]) y += 1
    const oldTexts = old.texts.slice(beforeStart, x)
    const nextTexts = next.texts.slice(afterStart, y)
    oldTexts.forEach((text, index) => {
      lines.push({
        change: 'removed',
        text,
        beforeLine: beforeStart + index + 1,
        afterLine: null,
        counterpart: nextTexts[index] ?? null,
      })
    })
    nextTexts.forEach((text, index) => {
      lines.push({
        change: 'added',
        text,
        beforeLine: null,
        afterLine: afterStart + index + 1,
        counterpart: oldTexts[index] ?? null,
      })
    })
    result.removed += oldTexts.length
    result.added += nextTexts.length
    if (oldTexts.length + nextTexts.length > 0) continue

    lines.push({
      change: 'unchanged',
      text: old.texts[x] ?? '',
      beforeLine: x + 1,
      afterLine: y + 1,
      counterpart: null,
    })
    if (old.endings[x] !== next.endings[y]) result.lineEndingChanges += 1
    x += 1
    y += 1
  }
  return { lines, ...result }
}

/**
 * Rows to show: every changed line, the unchanged lines within `context` lines
 * of one, and one gap for each remaining run of unchanged lines. `Infinity`
 * keeps every line.
 */
export function toLineDiffRows(
  lines: readonly GhostDiffLine[],
  context = 3,
): GhostLineDiffRow[] {
  const shown = new Uint8Array(lines.length)
  let sinceChange = Infinity
  lines.forEach((line, index) => {
    sinceChange = line.change === 'unchanged' ? sinceChange + 1 : 0
    if (sinceChange <= context) shown[index] = 1
  })
  let untilChange = Infinity
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    untilChange = lines[index]?.change === 'unchanged' ? untilChange + 1 : 0
    if (untilChange <= context) shown[index] = 1
  }

  const rows: GhostLineDiffRow[] = []
  lines.forEach((line, index) => {
    const lineKey = `${String(line.beforeLine ?? '')}:${String(line.afterLine ?? '')}`
    if (shown[index]) {
      rows.push({ kind: 'line', key: lineKey, line })
      return
    }
    const last = rows.at(-1)
    if (last?.kind === 'gap') last.count += 1
    else rows.push({ kind: 'gap', key: `gap:${lineKey}`, count: 1 })
  })
  return rows
}
