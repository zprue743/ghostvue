import { describe, expect, it } from 'vitest'

import { readCellText, writeCellText } from './data-grid-range-text'

/*
 * The clipboard text of cell ranges
 * (docs/components/data-grid-spec.md#grid-ranges-contract). The real clipboard
 * is covered by tests/e2e/data-grid-ranges.spec.ts.
 */

describe('data grid range text', () => {
  it.each<[string, string[][], string]>([
    ['a single value', [['3']], '3'],
    [
      'rows and columns',
      [
        ['Design', '2'],
        ['Build', '3'],
      ],
      'Design\t2\nBuild\t3',
    ],
    ['a tab', [['a\tb', 'c']], '"a\tb"\tc'],
    ['a line break', [['a\nb'], ['c']], '"a\nb"\nc'],
    ['a Windows line break', [['a\r\nb', 'c']], '"a\r\nb"\tc'],
    ['quotation marks', [['5" pipe', 'say "hi"']], '"5"" pipe"\t"say ""hi"""'],
    ['only a quotation mark', [['"']], '""""'],
    [
      'empty cells at every edge',
      [
        ['', 'a', ''],
        ['', '', ''],
      ],
      '\ta\t\n\t\t',
    ],
    ['one empty cell', [['']], '\n'],
    ['an empty cell at the end of a column', [['a'], ['']], 'a\n\n'],
    ['a column of empty cells', [[''], [''], ['']], '\n\n\n'],
    ['spaces', [[' a ', '\u00a0']], ' a \t\u00a0'],
  ])('writes and reads back %s', (_name, cells, text) => {
    expect(writeCellText(cells)).toBe(text)
    expect(readCellText(text)).toEqual(cells)
  })

  it.each<[string, string, string[][]]>([
    ['the line break that ends a copy from Excel', 'a\tb\r\n', [['a', 'b']]],
    ['Windows line breaks', 'a\r\nb\r\n', [['a'], ['b']]],
    ['old Mac line breaks', 'a\rb', [['a'], ['b']]],
    ['a quotation mark inside a value', '5" pipe\t6"', [['5" pipe', '6"']]],
    ['a quotation mark that never closes', '"a\tb\nc', [['"a', 'b'], ['c']]],
    ['text after a closing quotation mark', '"a" b\tc', [['"a" b', 'c']]],
    ['rows of different length', 'a\tb\nc', [['a', 'b'], ['c']]],
    ['no text', '', [['']]],
  ])('reads %s', (_name, text, cells) => {
    expect(readCellText(text)).toEqual(cells)
  })

  it('reads a long text in linear time', () => {
    const value = `"${'a""'.repeat(100_000)}"`
    expect(readCellText(value)).toEqual([['a"'.repeat(100_000)]])
    // Opens a quotation mark in every line and closes none of them.
    const rows = readCellText('"a\tb\n'.repeat(20_001))
    expect(rows).toHaveLength(20_001)
  })
})
