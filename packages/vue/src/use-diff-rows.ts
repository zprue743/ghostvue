import { computeLineDiff, toLineDiffRows } from '@ghostvue/core/diff'
import { computed, toRaw, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import { readDiffHunks } from './diff-hunks'
import type { GhostDiffInputProps } from './ghost-diff'

/** A whole number of 0 or more, or `Infinity`, which has no remainder. */
function isValidContext(value: number): boolean {
  return value >= 0 && !(value % 1)
}

/** What a diff component shows, from its two texts or its `hunks`. */
export function useDiffRows(
  input: () => Pick<
    GhostDiffInputProps,
    'before' | 'after' | 'hunks' | 'afterLineCount'
  >,
  contextLines: () => number,
) {
  // Two computeds, so changing contextLines does not compare the texts again.
  const diff = computed(() => {
    const { before = '', after = '', hunks, afterLineCount } = input()
    // Raw, so a deeply reactive array is not tracked line by line. The contract
    // asks for a new array to change it.
    if (hunks) return readDiffHunks(toRaw(hunks), afterLineCount)
    const { lines, lineEndingChanges } = computeLineDiff(before, after)
    return readDiffHunks(
      [{ beforeStart: 1, afterStart: 1, lines }],
      undefined,
      lineEndingChanges,
    )
  })
  const rows = computed(() => {
    const context = contextLines()
    const shown = input().hunks
      ? diff.value.rows
      : toLineDiffRows(
          diff.value.lines,
          // Without a valid number, the default of 3 there.
          isValidContext(context) ? context : undefined,
        )
    // A marker on its own is no table: nothing changed, and no line is shown.
    return shown.some(({ kind }) => kind === 'line') ? shown : []
  })

  if (process.env.NODE_ENV !== 'production') {
    watch(
      contextLines,
      (value) => {
        if (!isValidContext(value)) {
          logGhostCode('GHOST136', { value: String(value) })
        }
      },
      { immediate: true },
    )
    // The props are optional at runtime because either input will do, so Vue
    // itself does not report a missing one.
    watch(
      () => {
        const { before, after, hunks } = input()
        const texts = [before, after].filter(
          (text) => text !== undefined,
        ).length
        if (hunks) return texts > 0 ? 'GHOST267' : undefined
        return texts < 2 ? 'GHOST269' : undefined
      },
      (code) => {
        if (code) logGhostCode(code)
      },
      { immediate: true },
    )
    watch(
      diff,
      ({ invalidHunk }) => {
        if (invalidHunk !== undefined) {
          logGhostCode('GHOST268', { index: String(invalidHunk) })
        }
      },
      { immediate: true },
    )
  }

  return { diff, rows }
}
