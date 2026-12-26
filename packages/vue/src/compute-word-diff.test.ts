import { describe, expect, it } from 'vitest'

import { computeWordDiff, WORD_DIFF_MAX_LENGTH } from './compute-word-diff'

/** Marked parts in brackets, for the old and the new line. */
function marked(before: string, after: string): [string, string] {
  const show = (change: 'removed' | 'added', text: string, other: string) =>
    computeWordDiff({
      change,
      text,
      beforeLine: change === 'removed' ? 1 : null,
      afterLine: change === 'added' ? 1 : null,
      counterpart: other,
    })
      .map((part) => (part.changed ? `[${part.text}]` : part.text))
      .join('')
  return [show('removed', before, after), show('added', after, before)]
}

/** Seeded generator, so a failure repeats. */
function seeded(seed: number): (max: number) => number {
  let state = seed
  return (max) => {
    state = (state * 1103515245 + 12345) % 2147483648
    return Math.floor((state / 2147483648) * max)
  }
}

const FAMILY = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'
const WAVE_DARK = '\u{1F44B}\u{1F3FF}'
const WAVE_LIGHT = '\u{1F44B}\u{1F3FB}'
const FLAG_US = '\u{1F1FA}\u{1F1F8}'
const FLAG_UY = '\u{1F1FA}\u{1F1FE}'

describe('computeWordDiff', () => {
  it.each([
    [
      'a word',
      'Your order ships today.',
      'Your order arrives today.',
      'Your order [ships] today.',
      'Your order [arrives] today.',
    ],
    [
      'a partly different word as a whole',
      'const total = 1',
      'const totals = 1',
      'const [total] = 1',
      'const [totals] = 1',
    ],
    [
      'an inserted word with its space',
      'return id',
      'return await id',
      'return id',
      'return [await ]id',
    ],
    [
      'punctuation one character at a time',
      'call(a, b);',
      'call(a, b)',
      'call(a, b)[;]',
      'call(a, b)',
    ],
    [
      'the case',
      'Get the Name',
      'get the Name',
      '[Get] the Name',
      '[get] the Name',
    ],
    ['indentation', '  end', '    end', '[  ]end', '[    ]end'],
    ['only white space', ' ', '  ', '[ ]', '[  ]'],
    [
      'an underscore as part of a word',
      'the old_id field',
      'the new_id field',
      'the [old_id] field',
      'the [new_id] field',
    ],
  ])('marks %s', (_name, before, after, old, next) => {
    expect(marked(before, after)).toEqual([old, next])
  })

  // Written as code points: \u6771\u4EAC is "Tokyo", \u5927\u962A "Osaka".
  it('compares Chinese characters, hiragana and katakana one by one', () => {
    expect(
      marked(
        '\u6771\u4EAC\u3078\u884C\u304F',
        '\u6771\u4EAC\u306B\u884C\u304F',
      ),
    ).toEqual([
      '\u6771\u4EAC[\u3078]\u884C\u304F',
      '\u6771\u4EAC[\u306B]\u884C\u304F',
    ])
    expect(marked('\u30AB\u30E1\u30E9', '\u30AB\u30E1\u30EA')).toEqual([
      '\u30AB\u30E1[\u30E9]',
      '\u30AB\u30E1[\u30EA]',
    ])
  })

  it.each([
    ['a combining accent', 'cafe\u0301 is open', 'cafe is open', 'cafe\u0301'],
    ['a joined emoji', `hello ${FAMILY}`, 'hello \u{1F468}', FAMILY],
    ['a skin tone', `hello ${WAVE_DARK}`, `hello ${WAVE_LIGHT}`, WAVE_DARK],
    ['a flag', `from ${FLAG_US}`, `from ${FLAG_UY}`, FLAG_US],
    ['a keycap', 'press #\uFE0F\u20E3', 'press #', '#\uFE0F\u20E3'],
    [
      'a sign with an emoji variant',
      'love \u2764\uFE0F',
      'love \u2764',
      '\u2764\uFE0F',
    ],
    [
      'a combining mark on a kana',
      'abc \u304B\u3099',
      'abc \u304B',
      '\u304B\u3099',
    ],
  ])('keeps %s in one piece', (_name, before, after, whole) => {
    expect(marked(before, after)[0]).toContain(`[${whole}]`)
  })

  it('marks nothing without a partner', () => {
    const line = {
      change: 'added',
      text: 'new line',
      beforeLine: null,
      afterLine: 1,
      counterpart: null,
    } as const
    expect(computeWordDiff(line)).toEqual([
      { text: 'new line', changed: false },
    ])
    expect(computeWordDiff({ ...line, change: 'unchanged' })).toEqual([
      { text: 'new line', changed: false },
    ])
  })

  it('marks nothing when less than a third of the longer line is unchanged', () => {
    // Three of nine visible characters stay, then three of ten.
    expect(marked('aaa bbbbbb', 'aaa cccccc')).toEqual([
      'aaa [bbbbbb]',
      'aaa [cccccc]',
    ])
    expect(marked('aaa bbbbbb', 'aaa ccccccc')).toEqual([
      'aaa bbbbbb',
      'aaa ccccccc',
    ])
    expect(marked('', 'text')).toEqual(['', 'text'])
  })

  it('compares lines of up to 5,000 characters', () => {
    const line = (length: number, end: string) =>
      `${'ab '.repeat(length).slice(0, length - 1)}${end}`
    expect(WORD_DIFF_MAX_LENGTH).toBe(5000)
    expect(marked(line(5000, '!'), line(5000, '?'))[0]).toContain('[!]')
    expect(marked(line(5001, '!'), line(5000, '?'))[0]).not.toContain('[')
    expect(marked(line(5000, '!'), line(5001, '?'))[0]).not.toContain('[')
    // As much work as a line can be: every character is a word of its own.
    const [old, next] = ['.'.repeat(5000), ','.repeat(5000)]
    expect(marked(old, next)).toEqual([old, next])
  })

  it('gives back the text and marks the same words from both sides', () => {
    const next = seeded(11)
    const pieces = [
      'the',
      'the',
      'a',
      'a',
      ' ',
      ' ',
      '  ',
      '\t',
      '.',
      ',',
      '(',
      ')',
      '_',
      '7',
      'e\u0301',
      '\u00FC',
      '\u6771',
      '\u4EAC',
      '\u3042',
      FAMILY,
      WAVE_DARK,
      FLAG_US,
      FLAG_UY,
      '\u200D',
      '\uFE0F',
      '\uD83D',
      '\u{1F1FA}',
    ]
    const randomLine = () =>
      Array.from({ length: next(14) }, () => pieces[next(pieces.length)]).join(
        '',
      )
    // Two or three edits, so many pairs keep enough text to be marked.
    const changedLine = (line: string) => {
      const words = line.match(/[a-z]+|[^a-z]/gu) ?? []
      for (let edits = 2 + next(2); edits > 0; edits -= 1) {
        const piece = pieces[next(pieces.length)] ?? ''
        words.splice(next(words.length + 1), next(2), piece)
      }
      return words.join('')
    }
    let withMarks = 0
    for (let round = 0; round < 2000; round += 1) {
      const before = randomLine()
      const after = changedLine(before)
      const old = computeWordDiff({
        change: 'removed',
        text: before,
        beforeLine: 1,
        afterLine: null,
        counterpart: after,
      })
      const added = computeWordDiff({
        change: 'added',
        text: after,
        beforeLine: null,
        afterLine: 1,
        counterpart: before,
      })
      expect(old.map((part) => part.text).join('')).toBe(before)
      expect(added.map((part) => part.text).join('')).toBe(after)
      const kept = (parts: typeof old) =>
        parts
          .filter((part) => !part.changed)
          .map((part) => part.text)
          .join('')
      const hasMarks = [...old, ...added].some((part) => part.changed)
      if (!hasMarks) continue
      withMarks += 1
      expect(kept(old)).toBe(kept(added))
      // Neighbors differ, so a changed run is one mark.
      for (const parts of [old, added]) {
        parts.forEach((part, index) => {
          expect(part.text).not.toBe('')
          expect(part.changed).not.toBe(parts[index - 1]?.changed)
        })
      }
    }
    expect(withMarks).toBeGreaterThan(500)
  })
})
