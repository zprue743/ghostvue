/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  computeLineDiff,
  computeLineDiffWithin,
  toLineDiffRows,
  type GhostLineDiff,
} from './line-diff.js'

/** `-a +b =c` notation, which reads like a patch. */
function patch(diff: GhostLineDiff): string[] {
  const signs = { added: '+', removed: '-', unchanged: '=' }
  return diff.lines.map((line) => `${signs[line.change]}${line.text}`)
}

function linesOf(text: string): string[] {
  const parts = text.split(/\r\n|\n|\r/)
  if (parts.at(-1) === '') parts.pop()
  return parts
}

/** Checks that a result describes exactly the two texts it came from. */
function expectConsistent(before: string, after: string, diff: GhostLineDiff) {
  const old = diff.lines.filter((line) => line.change !== 'added')
  const next = diff.lines.filter((line) => line.change !== 'removed')
  expect(old.map((line) => line.text)).toEqual(linesOf(before))
  expect(next.map((line) => line.text)).toEqual(linesOf(after))
  expect(old.map((line) => line.beforeLine)).toEqual(old.map((_, i) => i + 1))
  expect(next.map((line) => line.afterLine)).toEqual(next.map((_, i) => i + 1))
  const count = (change: string) =>
    diff.lines.filter((line) => line.change === change).length
  expect(diff.added).toBe(count('added'))
  expect(diff.removed).toBe(count('removed'))
}

/** Seeded generator, so a failure repeats. */
function seeded(seed: number): (max: number) => number {
  let state = seed
  return (max) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * max)
  }
}

function randomText(next: (max: number) => number, size: number, kinds = 4) {
  return Array.from({ length: next(size + 1) }, () => `l${String(next(kinds))}`)
    .map((line) => `${line}\n`)
    .join('')
}

/** Smallest number of changes, by the textbook longest common subsequence. */
function smallestChangeCount(a: string[], b: string[]): number {
  const table = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  )
  const at = (i: number, j: number) => table[i]?.[j] ?? 0
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const row = table[i]
      if (!row) continue
      row[j] =
        a[i - 1] === b[j - 1]
          ? at(i - 1, j - 1) + 1
          : Math.max(at(i - 1, j), at(i, j - 1))
    }
  }
  return a.length + b.length - 2 * at(a.length, b.length)
}

describe('computeLineDiff', () => {
  it.each([
    ['', '', []],
    ['', 'a\nb\n', ['+a', '+b']],
    ['a\nb\n', '', ['-a', '-b']],
    ['a\nb', 'a\nb', ['=a', '=b']],
    ['', '\n', ['+']],
    ['a\n\n', 'a\n', ['=a', '-']],
    ['a\nb\nc\n', 'a\nx\nc\n', ['=a', '-b', '+x', '=c']],
  ])('compares %j with %j', (before, after, expected) => {
    expect(patch(computeLineDiff(before, after))).toEqual(expected)
  })

  it('puts the removed lines of a change before its added lines', () => {
    const diff = computeLineDiff('a\n1\n2\n3\nz\n', 'a\n4\n5\n6\nz\n')
    expect(patch(diff)).toEqual([
      '=a',
      '-1',
      '-2',
      '-3',
      '+4',
      '+5',
      '+6',
      '=z',
    ])
  })

  it('numbers lines from both texts', () => {
    expect(computeLineDiff('a\nb\n', 'x\na\nb\n').lines).toMatchObject([
      { change: 'added', text: 'x', beforeLine: null, afterLine: 1 },
      { change: 'unchanged', text: 'a', beforeLine: 1, afterLine: 2 },
      { change: 'unchanged', text: 'b', beforeLine: 2, afterLine: 3 },
    ])
  })

  it('pairs removed and added lines by position within one change', () => {
    const { lines } = computeLineDiff('a\n1\n2\nz\n', 'a\n3\n4\n5\nz\n6\n')
    expect(lines.map((line) => [line.text, line.counterpart])).toEqual([
      ['a', null],
      ['1', '3'],
      ['2', '4'],
      ['3', '1'],
      ['4', '2'],
      ['5', null],
      ['z', null],
      ['6', null],
    ])
    // A blank line is a partner too.
    expect(computeLineDiff('\n', 'x\n').lines).toMatchObject([
      { counterpart: 'x' },
      { counterpart: '' },
    ])
  })

  it('ends a line at a lone carriage return, as an HTML parser does', () => {
    expect(patch(computeLineDiff('a\rb', 'a\rc'))).toEqual(['=a', '-b', '+c'])
  })

  it.each([
    ['a CRLF conversion', 'a\r\nb\r\n', 'a\nb\n', 2],
    ['an added final line break', 'a\nb', 'a\nb\n', 1],
    ['a removed final line break', 'a\nb\n', 'a\nb', 1],
    ['the first of two equal lines', 'x\r\nx\n', 'x\n', 1],
    ['identical texts', 'a\r\nb', 'a\r\nb', 0],
  ])('counts line ending changes for %s', (_name, before, after, count) => {
    expect(computeLineDiff(before, after).lineEndingChanges).toBe(count)
  })

  it('finds the smallest result for random texts', () => {
    const next = seeded(7)
    for (let round = 0; round < 300; round += 1) {
      const before = randomText(next, 12)
      const after = randomText(next, 12)
      const diff = computeLineDiff(before, after)
      expectConsistent(before, after, diff)
      expect(diff.added + diff.removed).toBe(
        smallestChangeCount(linesOf(before), linesOf(after)),
      )
    }
  })

  it.each([1, 2, 3, 7])(
    'stays consistent when a search stops after %i changes',
    (limit) => {
      const next = seeded(limit)
      for (let round = 0; round < 200; round += 1) {
        const before = randomText(next, 30)
        const after = randomText(next, 30)
        expectConsistent(
          before,
          after,
          computeLineDiffWithin(before, after, limit),
        )
      }
    },
  )

  it('compares two long texts with nothing in common', () => {
    const text = (name: string) =>
      Array.from({ length: 10_000 }, (_, i) => `${name}${String(i)}\n`).join('')
    const diff = computeLineDiff(text('a'), text('b'))
    expect([diff.removed, diff.added]).toEqual([10_000, 10_000])
  })
})

describe('toLineDiffRows', () => {
  const before = Array.from({ length: 9 }, (_, i) => `${String(i + 1)}\n`)
  const after = before.map((text) => (text === '5\n' ? 'five\n' : text))
  const { lines } = computeLineDiff(before.join(''), after.join(''))
  const rows = (context: number) =>
    toLineDiffRows(lines, context).map((row) =>
      row.kind === 'gap' ? `~${String(row.count)}` : row.line.text,
    )

  it('keeps context around a change and counts what it skips', () => {
    expect(rows(0)).toEqual(['~4', '5', 'five', '~4'])
    expect(rows(1)).toEqual(['~3', '4', '5', 'five', '6', '~3'])
    expect(rows(3)).toEqual([
      '~1',
      '2',
      '3',
      '4',
      '5',
      'five',
      '6',
      '7',
      '8',
      '~1',
    ])
    expect(rows(Infinity)).toHaveLength(10)
  })

  it('gives every row its own key', () => {
    const keys = toLineDiffRows(lines, 1).map((row) => row.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('skips everything when nothing changed', () => {
    const same = computeLineDiff('a\nb\n', 'a\nb\n').lines
    expect(toLineDiffRows(same, 3)).toMatchObject([{ kind: 'gap', count: 2 }])
  })
})
