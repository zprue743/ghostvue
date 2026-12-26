/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { firstSentence } from './compact.js'

describe('firstSentence', () => {
  it.each([
    ['One. Two.', 'One.'],
    ['Only one', 'Only one'],
    ['Only one.', 'Only one.'],
    ['Is it open? Then close it.', 'Is it open?'],
    ['Uses `v1.2` now. Later more.', 'Uses `v1.2` now.'],
    ['Reads tokens.json in one go. More.', 'Reads tokens.json in one go.'],
    ['Layouts, e.g. Grid, i.e. Rows. More.', 'Layouts, e.g. Grid, i.e. Rows.'],
    ['Rows vs. Columns. More.', 'Rows vs. Columns.'],
    ['First. `code` starts the second.', 'First.'],
    ['First (with a note.) Second.', 'First (with a note.)'],
    ['Two\nlines. More.', 'Two lines.'],
    ['', ''],
  ])('reads %j as %j', (text, expected) => {
    expect(firstSentence(text)).toBe(expected)
  })
})
