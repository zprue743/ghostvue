/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { resolvePinEdit, toPinValue, type PinInputRule } from './pin-input-edit'

const numeric: PinInputRule = { length: 6, characters: 'numeric' }

/** Applies an insertion as a browser does, then as the component does. */
function insert(
  value: string,
  [start, end]: [number, number],
  text: string,
  type = 'insertText',
  rule = numeric,
) {
  const raw = value.slice(0, start) + text + value.slice(end)
  return resolvePinEdit(
    { value, start, end, type },
    raw,
    start + text.length,
    rule,
  )
}

describe('toPinValue', () => {
  it.each([
    ['123-456', '123456'],
    ['123 456', '123456'],
    ['G-123456', '123456'],
    ['12345678', '123456'],
    ['\uFF11\uFF12\uFF13', '123'],
    ['\u0661\u0662', ''],
  ])('reads %j as %j', (text, expected) => {
    expect(toPinValue(text, numeric)).toBe(expected)
  })

  it('keeps letters and their case when they are allowed', () => {
    const rule: PinInputRule = { length: 6, characters: 'alphanumeric' }
    expect(toPinValue('aB-\uFF23\uFF441\u00E9', rule)).toBe('aBCd1')
  })
})

describe('resolvePinEdit', () => {
  it.each<[string, string, [number, number], string, string, [string, number]]>(
    [
      [
        'types into the empty cell',
        '12',
        [2, 2],
        '3',
        'insertText',
        ['123', 3],
      ],
      [
        'replaces the active character',
        '123456',
        [2, 3],
        '9',
        'insertText',
        ['129456', 3],
      ],
      [
        'moves on when the same character is typed',
        '123456',
        [2, 3],
        '3',
        'insertText',
        ['123456', 3],
      ],
      [
        'ignores a character it does not allow',
        '123456',
        [2, 3],
        'x',
        'insertText',
        ['123456', 2],
      ],
      [
        'ignores a digit after a full code',
        '123456',
        [6, 6],
        '7',
        'insertText',
        ['123456', 6],
      ],
      [
        'replaces a selection and moves the rest back',
        '123456',
        [1, 4],
        '9',
        'insertText',
        ['1956', 2],
      ],
      [
        'overwrites one cell for each character an input method commits',
        '123456',
        [1, 2],
        '89',
        'insertCompositionText',
        ['189456', 3],
      ],
      [
        'pastes from the active cell on',
        '123456',
        [2, 3],
        '9-8',
        'insertFromPaste',
        ['1298', 4],
      ],
      [
        'pastes over a selection only',
        '123456',
        [1, 3],
        '9',
        'insertFromPaste',
        ['19456', 2],
      ],
      [
        'pastes into the last cell of a full code',
        '123456',
        [6, 6],
        '9',
        'insertFromPaste',
        ['123459', 6],
      ],
      [
        'pastes a full code over everything',
        '12',
        [2, 2],
        '987-654',
        'insertFromPaste',
        ['987654', 6],
      ],
      [
        'takes a full code that a phone types at once',
        '12',
        [2, 2],
        '987654',
        'insertText',
        ['987654', 6],
      ],
      [
        'pastes nothing it allows',
        '123',
        [1, 2],
        'abc',
        'insertFromPaste',
        ['123', 1],
      ],
    ],
  )('%s', (_name, value, range, text, type, [expected, caret]) => {
    expect(insert(value, range, text, type)).toEqual({
      value: expected,
      caret,
    })
  })

  it('closes the gap after a deletion', () => {
    expect(
      resolvePinEdit(
        { value: '123456', start: 2, end: 3, type: 'deleteContentBackward' },
        '12456',
        2,
        numeric,
      ),
    ).toEqual({ value: '12456', caret: 2 })
  })

  it('does not replace a full one-character code while typing', () => {
    const rule: PinInputRule = { length: 1, characters: 'numeric' }
    expect(insert('1', [1, 1], '2', 'insertText', rule).value).toBe('1')
    expect(insert('1', [0, 1], '2', 'insertText', rule).value).toBe('2')
  })
})
