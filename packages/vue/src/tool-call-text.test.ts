/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  escapeBidiControls,
  escapeInvisible,
  writePayload,
} from './tool-call-text'

/* Rule T9 in docs/components/tool-call-spec.md. */

describe('writePayload', () => {
  it('leaves a string as it is', () => {
    expect(writePayload('rm -rf "./build"\n\tdone')).toBe(
      'rm -rf "./build"\n\tdone',
    )
  })

  it('writes line breaks the way a page parses them', () => {
    expect(writePayload('a\r\nb')).toBe('a\nb')
  })

  it.each([
    [
      { path: 'a.txt', force: true },
      '{\n  "path": "a.txt",\n  "force": true\n}',
    ],
    [[1, 2], '[\n  1,\n  2\n]'],
    [null, 'null'],
    [0, '0'],
    [false, 'false'],
  ])('writes %j as indented JSON', (value, text) => {
    expect(writePayload(value)).toBe(text)
  })

  it('writes a bigint as its digits, without quotes', () => {
    expect(writePayload(-12345678901234567890n)).toBe('-12345678901234567890')
    expect(writePayload({ id: 9007199254740993n })).toBe(
      '{\n  "id": 9007199254740993\n}',
    )
  })

  it('never changes a string that looks like a written bigint', () => {
    const value = { id: 1n, note: '~1', other: '"~~2"', '~3': '~~~4' }
    expect(writePayload(value)).toBe(
      '{\n  "id": 1,\n  "note": "~1",\n  "other": "\\"~~2\\"",\n  "~3": "~~~4"\n}',
    )
  })

  it('returns undefined for a value that cannot be written', () => {
    const circular: Record<string, unknown> = {}
    circular['self'] = circular
    const throwing = {
      toJSON() {
        throw new Error('no')
      },
    }
    for (const value of [circular, () => 1, Symbol('s'), throwing]) {
      expect(writePayload(value)).toBeUndefined()
    }
  })
})

describe('escapeInvisible', () => {
  it('keeps text, line breaks, tabs and spaces', () => {
    const text = 'Größe 東京 👍\n\tنص "x" \\'
    expect(escapeInvisible(text)).toBe(text)
  })

  it.each([
    ['right-to-left override', '\u202E', '\\u202e'],
    ['isolate', '\u2066', '\\u2066'],
    ['zero-width space', '\u200B', '\\u200b'],
    ['zero-width joiner', '\u200D', '\\u200d'],
    ['byte order mark', '\uFEFF', '\\ufeff'],
    ['soft hyphen', '\u00AD', '\\u00ad'],
    ['no-break space', '\u00A0', '\\u00a0'],
    ['line separator', '\u2028', '\\u2028'],
    ['Hangul filler', '\u3164', '\\u3164'],
    ['blank Braille pattern', '\u2800', '\\u2800'],
    ['variation selector', '\uFE0F', '\\ufe0f'],
    ['tag character', '\u{E0041}', '\\u{e0041}'],
    ['lone surrogate', '\uD800', '\\ud800'],
    ['escape', '\u001B', '\\u001b'],
    ['null', '\0', '\\u0000'],
    ['lone carriage return', '\r', '\\u000d'],
  ])('writes a %s as an escape', (_, character, escaped) => {
    expect(escapeInvisible(`a${character}b`)).toBe(`a${escaped}b`)
  })
})

describe('escapeBidiControls', () => {
  it('escapes only what reorders text', () => {
    expect(escapeBidiControls('a\u202Eb\u200Fc\u2067d\u061Ce')).toBe(
      'a\\u202eb\\u200fc\\u2067d\\u061ce',
    )
    const other = 'e\u0301 \u{1F468}\u200D\u{1F4BB} \u00A0\u200B'
    expect(escapeBidiControls(other)).toBe(other)
  })
})
