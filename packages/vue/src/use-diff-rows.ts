import { computeLineDiff, toLineDiffRows } from '@ghostvue/core/diff'
import { computed, toRaw, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import { readDiffHunks } from './diff-hunks'
import { isValidStart, moveDiffLines, startOffset } from './diff-starts'
import type { GhostDiffInputProps, GhostDiffProps } from './ghost-diff'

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
  // Apart from `input`, so a new start does not compare the texts again.
  starts: () => Required<Pick<GhostDiffProps, 'beforeStart' | 'afterStart'>>,
) {
  // Computeds of their own, so changing contextLines or a start does not
  // compare the texts again.
  const read = computed(() => {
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
  const contextRows = computed(() => {
    const context = contextLines()
    const shown = input().hunks
      ? read.value.rows
      : toLineDiffRows(
          read.value.lines,
          // Without a valid number, the default of 3 there.
          isValidContext(context) ? context : undefined,
        )
    // A marker on its own is no table: nothing changed, and no line is shown.
    return shown.some(({ kind }) => kind === 'line') ? shown : []
  })
  const moved = computed(() => {
    const { beforeStart, afterStart } = starts()
    const before = startOffset(beforeStart)
    const after = startOffset(afterStart)
    // Hunks have their own starts.
    return !input().hunks && (before || after)
      ? moveDiffLines(read.value, before, after)
      : undefined
  })
  const diff = computed(() => moved.value?.diff ?? read.value)
  const rows = computed(() =>
    moved.value ? contextRows.value.map(moved.value.move) : contextRows.value,
  )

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
    for (const name of ['beforeStart', 'afterStart'] as const) {
      watch(
        () => starts()[name],
        (value) => {
          if (!isValidStart(value)) {
            logGhostCode('GHOST137', { name, value: String(value) })
          }
        },
        { immediate: true },
      )
    }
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
