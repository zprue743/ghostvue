/** @vitest-environment node */

import { computeLineDiff, toLineDiffRows } from '@ghostvue/core/diff'
import { describe, expect, it } from 'vitest'

import { readDiffHunks } from './diff-hunks'
import type { GhostDiffSourceHunk, GhostDiffSourceLine } from './ghost-diff'

/** Seeded generator, so a failure repeats. */
function seeded(seed: number): (max: number) => number {
  let state = seed
  return (max) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * max)
  }
}

/** Up to 15 lines out of four, so many of them repeat. */
function randomLines(next: (max: number) => number): string[] {
  return Array.from({ length: next(16) }, () => 'abcd'.charAt(next(4)))
}

/**
 * The shown rows of a comparison, cut where lines are skipped and, when `split`
 * says so, between two shown lines. A side without lines gets a start that no
 * diff could have, because it must not be read.
 */
function cut(
  before: string,
  after: string,
  context: number,
  split: () => boolean = () => false,
): GhostDiffSourceHunk[] {
  const hunks: { lines: GhostDiffSourceLine[]; starts: (number | null)[] }[] =
    []
  let open = false
  for (const row of toLineDiffRows(
    computeLineDiff(before, after).lines,
    context,
  )) {
    if (row.kind === 'gap') {
      open = false
      continue
    }
    if (!open || split()) hunks.push({ lines: [], starts: [null, null] })
    open = true
    const { change, text, beforeLine, afterLine } = row.line
    const hunk = hunks.at(-1)
    hunk?.lines.push({ change, text })
    if (hunk) {
      hunk.starts = [hunk.starts[0] ?? beforeLine, hunk.starts[1] ?? afterLine]
    }
  }
  return hunks.map(({ lines, starts }) => ({
    beforeStart: starts[0] ?? -7,
    afterStart: starts[1] ?? -7,
    lines,
  }))
}

/** `-` removes, `+` adds and a space keeps the line, as in a patch. */
function hunk(
  beforeStart: number,
  afterStart: number,
  ...lines: string[]
): GhostDiffSourceHunk {
  const changes = { '-': 'removed', '+': 'added', ' ': 'unchanged' } as const
  return {
    beforeStart,
    afterStart,
    lines: lines.map((line) => ({
      change: changes[line.charAt(0) as keyof typeof changes],
      text: line.slice(1),
    })),
  }
}

/** Rows as `old|new|sign and text`, or the number of skipped lines. */
function read(source: readonly GhostDiffSourceHunk[], count?: number) {
  const signs = { removed: '-', added: '+', unchanged: ' ' }
  return readDiffHunks(source, count).rows.map((row) =>
    row.kind === 'gap'
      ? row.count
      : [
          row.line.beforeLine ?? '',
          row.line.afterLine ?? '',
          signs[row.line.change] + row.line.text,
        ].join('|'),
  )
}

/** A comparison as the component reads it: one hunk with every line. */
const whole = (lines: readonly GhostDiffSourceLine[]) =>
  readDiffHunks([{ beforeStart: 1, afterStart: 1, lines }])

describe('readDiffHunks', () => {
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
    const { lines, hunks } = whole(computeLineDiff(before, after).lines)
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
      const { hunks } = whole(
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

  it('gives the rows, counts and changes that the two texts give', () => {
    const next = seeded(7)
    for (let round = 0; round < 1500; round += 1) {
      const before = randomLines(next).join('\n')
      const after = randomLines(next)
      const diff = computeLineDiff(before, after.join('\n'))
      const context = round % 4
      const source = cut(before, after.join('\n'), context, () => !next(4))
      const result = readDiffHunks(source, after.length)

      expect(result.rows).toEqual(toLineDiffRows(diff.lines, context))
      const texts = whole(diff.lines)
      expect(texts.lines).toEqual(diff.lines)
      expect([...result.hunks]).toEqual([...texts.hunks])
      expect([result.added, result.removed]).toEqual([diff.added, diff.removed])
      expect(result.invalidHunk).toBeUndefined()
      // Each change belongs to a line that is shown, not to a copy of one.
      const shown = new Set(
        result.rows.map((row) => row.kind === 'line' && row.line),
      )
      for (const line of result.hunks.keys()) expect(shown).toContain(line)
    }
  })

  // Hunk headers as Git 2 printed them; each case names the command.
  it.each([
    [
      'insertions without context (-U0)',
      [hunk(0, 1, '+X'), hunk(3, 5, '+Y')],
      7,
      ['|1|+X', 3, '|5|+Y', 2],
      [
        [1, 0, 1, 1],
        [4, 0, 5, 1],
      ],
    ],
    [
      'insertions with context (-U1)',
      [hunk(1, 1, '+X', ' a'), hunk(3, 4, ' c', '+Y', ' d')],
      7,
      ['|1|+X', '1|2| a', 1, '3|4| c', '|5|+Y', '4|6| d', 1],
      [
        [1, 0, 1, 1],
        [4, 0, 5, 1],
      ],
    ],
    [
      'a new file',
      [hunk(0, 1, '+a', '+b')],
      2,
      ['|1|+a', '|2|+b'],
      [[1, 0, 1, 2]],
    ],
    [
      'a deleted file',
      [hunk(1, 0, '-a', '-b')],
      0,
      ['1||-a', '2||-b'],
      [[1, 2, 1, 0]],
    ],
    [
      'a deletion and a replacement without context (-U0)',
      [hunk(2, 1, '-b'), hunk(5, 4, '-e', '+E')],
      5,
      [1, '2||-b', 2, '5||-e', '|4|+E', 1],
      [
        [2, 1, 2, 0],
        [5, 1, 4, 1],
      ],
    ],
  ])(
    'reads the numbers Git writes for %s',
    (_name, source, count, rows, changes) => {
      expect(read(source, count)).toEqual(rows)
      expect(
        [...readDiffHunks(source, count).hunks.values()].map((change) => [
          change.beforeStart,
          change.beforeCount,
          change.afterStart,
          change.afterCount,
        ]),
      ).toEqual(changes)
    },
  )

  it('has no marker after the last hunk without a line count', () => {
    const source = [hunk(3, 3, '-c', '+C')]
    expect(read(source)).toEqual([2, '3||-c', '|3|+C'])
    expect(read(source, 3)).toEqual([2, '3||-c', '|3|+C'])
    expect(read(source, 4)).toEqual([2, '3||-c', '|3|+C', 1])
    // A count below the given lines cannot be right.
    expect(read(source, 1)).toEqual([2, '3||-c', '|3|+C'])
  })

  it.each([
    [
      'hunks out of order',
      [hunk(10, 10, '-j'), hunk(4, 4, '-d'), hunk(20, 18, '-t')],
      [9, '10||-j', '4||-d', 9, '20||-t'],
      1,
    ],
    [
      'overlapping hunks',
      [hunk(1, 1, ' a', '-b', ' c'), hunk(3, 2, ' c', '-d')],
      ['1|1| a', '2||-b', '3|2| c', '3|2| c', '4||-d'],
      1,
    ],
    [
      'a start of 0 on a side with lines',
      [hunk(0, 1, '-a', '+b')],
      ['1||-a', '|1|+b'],
      0,
    ],
    [
      'starts below 0',
      [hunk(2, 2, ' b', '-c'), hunk(-4, -4, '-d', '+D')],
      [1, '2|2| b', '3||-c', '1||-d', '|1|+D'],
      1,
    ],
    [
      'a start that is not a number',
      [hunk(Number.NaN, 5, '-a', '+b')],
      ['1||-a', '|5|+b'],
      0,
    ],
    [
      'different numbers of skipped lines',
      [hunk(1, 1, '-a'), hunk(5, 6, '-e', '+E')],
      ['1||-a', '5||-e', '|6|+E'],
      1,
    ],
  ])(
    'shows the lines of %s and reports the first bad hunk',
    (_name, source, rows, bad) => {
      const result = readDiffHunks(source)
      expect(read(source)).toEqual(rows)
      expect(result.invalidHunk).toBe(bad)
      // Vue needs distinct keys, also when line numbers repeat.
      const keys = result.rows.map((row) => row.key)
      expect(new Set(keys).size).toBe(keys.length)
    },
  )

  it('keeps changes apart when the lines between them are unknown', () => {
    const { hunks, rows } = readDiffHunks([
      hunk(1, 1, '-a'),
      hunk(5, 6, '+E'),
      hunk(3, 3, '-x'),
    ])
    expect([...hunks.values()].map(({ index }) => index)).toEqual([0, 1, 2])
    for (const row of rows) {
      expect(row.kind === 'gap' || row.line.counterpart).toBe(
        row.kind === 'gap' ? true : null,
      )
    }
  })

  it('numbers a change in a hunk that goes back by its own lines', () => {
    const { hunks } = readDiffHunks([
      hunk(10, 10, '-j'),
      hunk(4, 4, '-d', '+D'),
    ])
    expect([...hunks.values()].at(-1)).toEqual({
      index: 1,
      beforeStart: 4,
      beforeCount: 1,
      afterStart: 4,
      afterCount: 1,
    })
  })

  it('leaves out a hunk without lines, and shows nothing for no hunks', () => {
    expect(read([hunk(9, 2), hunk(2, 2, '-b')])).toEqual([1, '2||-b'])
    expect(readDiffHunks([])).toMatchObject({
      rows: [],
      added: 0,
      removed: 0,
    })
  })

  it('does not change what the app passed', () => {
    const line = Object.freeze({ change: 'added', text: 'a' } as const)
    const source = Object.freeze([
      Object.freeze({
        beforeStart: 0,
        afterStart: 1,
        lines: Object.freeze([line]),
      }),
    ])
    const [row] = readDiffHunks(source).rows
    expect(row).toMatchObject({ line: { text: 'a', afterLine: 1 } })
  })
})
