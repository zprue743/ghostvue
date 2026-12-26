import { describe, expect, it } from 'vitest'

import {
  applyReview,
  type HunkDecision,
} from '../../examples/diff/review-actions.vue'
import { computeLineDiff } from '../../packages/core/src/diff'
import { findDiffHunks } from '../../packages/vue/src/diff-hunks'

/*
 * diff/review-actions: the text a review gives, from the function the example
 * exports for copying (docs/components/diff-spec.md, "Rows below a line").
 */

/** Decisions for every hunk, accepting the ones at the given positions. */
function decide(
  before: string,
  after: string,
  accept: 'all' | readonly number[],
): HunkDecision[] {
  return [...findDiffHunks(computeLineDiff(before, after).lines).values()].map(
    (hunk) => ({
      hunk,
      accepted: accept === 'all' || accept.includes(hunk.index),
    }),
  )
}

const review = (
  before: string,
  after: string,
  accept: 'all' | readonly number[],
  newEndings = false,
) => applyReview(before, after, decide(before, after, accept), newEndings)

describe('applyReview', () => {
  const before = 'one\nkeep\ntwo\nkeep\nthree\n'
  const after = 'ONE\nkeep\nTWO\nTWO\nkeep\n'

  it('accepts all, none or one of three hunks', () => {
    expect(review(before, after, 'all')).toBe(after)
    expect(review(before, after, [])).toBe(before)
    expect(review(before, after, [0])).toBe('ONE\nkeep\ntwo\nkeep\nthree\n')
    expect(review(before, after, [1])).toBe(
      'one\nkeep\nTWO\nTWO\nkeep\nthree\n',
    )
    expect(review(before, after, [2])).toBe('one\nkeep\ntwo\nkeep\n')
  })

  it('takes decisions in any order', () => {
    expect(
      applyReview(before, after, decide(before, after, 'all').reverse()),
    ).toBe(after)
  })

  it('keeps or replaces the line endings of a file without hunks', () => {
    expect(review('a\r\nb\r\n', 'a\nb\n', 'all')).toBe('a\r\nb\r\n')
    expect(review('a\r\nb\r\n', 'a\nb\n', 'all', true)).toBe('a\nb\n')
    expect(review('', '', 'all')).toBe('')
  })

  it('takes the line endings of accepted lines from the new text', () => {
    const windows = 'a\r\nb\r\nc\r\n'
    const mixed = 'a\nB\nc\r\n'
    expect(review(windows, mixed, 'all')).toBe('a\r\nB\nc\r\n')
    expect(review(windows, mixed, 'all', true)).toBe(mixed)
    expect(review(windows, mixed, [], true)).toBe('a\nb\r\nc\r\n')
  })

  it('never joins two lines when one had no line ending', () => {
    expect(review('a', 'a\nb', 'all')).toBe('a\nb')
    expect(review('a\nb', 'x\na', [0])).toBe('x\na\nb')
    expect(review('a\r\nb', 'a\r\nb\r\nc', 'all')).toBe('a\r\nb\r\nc')
    // The removed last line had none, and the line before it keeps its own.
    expect(review('a\nb', 'a\n', 'all')).toBe('a\n')
  })

  it('gives back one of the two texts for random files', () => {
    let state = 5
    const next = (max: number) => {
      state = (state * 1103515245 + 12345) % 2147483648
      return Math.floor((state / 2147483648) * max)
    }
    const file = () => {
      const lines = Array.from(
        { length: next(9) },
        () => `l${String(next(4))}${next(2) ? '\r\n' : '\n'}`,
      ).join('')
      return next(2) ? lines.replace(/[\r\n]+$/, '') : lines
    }
    for (let round = 0; round < 500; round += 1) {
      const [old, changed] = [file(), file()]
      expect(review(old, changed, [])).toBe(old)
      expect(review(old, changed, 'all', true)).toBe(changed)
      const kept = (text: string) => text.split(/\r\n|\n/)
      expect(
        kept(review(old, changed, 'all')).filter((line) => line !== ''),
      ).toEqual(kept(changed).filter((line) => line !== ''))
    }
  })
})
