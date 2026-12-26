/** @vitest-environment node */

import { computeLineDiff } from '@ghostvue/core/diff'
import { describe, expect, it } from 'vitest'

import { findDiffHunks } from './diff-hunks'

/** Seeded generator, so a failure repeats. */
function seeded(seed: number): (max: number) => number {
  let state = seed
  return (max) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * max)
  }
}

/** Up to 11 lines out of four, so many of them repeat. */
function randomLines(next: (max: number) => number): string[] {
  return Array.from({ length: next(12) }, () => 'abcd'.charAt(next(4)))
}

describe('findDiffHunks', () => {
  it.each([
    ['an insertion at the start', 'a\nb\n', 'x\na\nb\n', [[1, 0, 1, 1]]],
    ['an insertion in the middle', 'a\nb\n', 'a\nx\ny\nb\n', [[2, 0, 2, 2]]],
    ['an insertion at the end', 'a\nb\n', 'a\nb\nx\n', [[3, 0, 3, 1]]],
    ['a deletion at the start', 'x\na\nb\n', 'a\nb\n', [[1, 1, 1, 0]]],
    ['a deletion in the middle', 'a\nx\ny\nb\n', 'a\nb\n', [[2, 2, 2, 0]]],
    ['a deletion at the end', 'a\nb\nx\n', 'a\nb\n', [[3, 1, 3, 0]]],
    [
      'three replacements',
      'a\nk\nb\nk\nc\n',
      'x\nk\ny\nz\nk\nw\n',
      [
        [1, 1, 1, 1],
        [3, 1, 3, 2],
        [5, 1, 6, 1],
      ],
    ],
    ['only line endings', 'a\r\n', 'a\n', []],
  ])('describes the hunk of %s', (_name, before, after, expected) => {
    const { lines } = computeLineDiff(before, after)
    const hunks = findDiffHunks(lines)
    expect(
      [...hunks.values()].map((hunk) => [
        hunk.beforeStart,
        hunk.beforeCount,
        hunk.afterStart,
        hunk.afterCount,
      ]),
    ).toEqual(expected)
    expect([...hunks.values()].map((hunk) => hunk.index)).toEqual(
      expected.map((_, index) => index),
    )
    // Each one belongs to the last line of its run.
    for (const line of hunks.keys()) {
      expect(line.change).not.toBe('unchanged')
      const next = lines[lines.indexOf(line) + 1]
      expect(next?.change ?? 'unchanged').toBe('unchanged')
    }
  })

  it('has hunks that turn one random text into the other', () => {
    const next = seeded(23)
    for (let round = 0; round < 300; round += 1) {
      const before = randomLines(next)
      const after = randomLines(next)
      const hunks = findDiffHunks(
        computeLineDiff(before.join('\n'), after.join('\n')).lines,
      )
      const result = [...before]
      for (const hunk of [...hunks.values()].reverse()) {
        result.splice(
          hunk.beforeStart - 1,
          hunk.beforeCount,
          ...after.slice(
            hunk.afterStart - 1,
            hunk.afterStart - 1 + hunk.afterCount,
          ),
        )
      }
      expect(result).toEqual(after)
    }
  })
})
