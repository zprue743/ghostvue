/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  findSection,
  listHeadings,
  parseDocsPage,
  readUnits,
  type DocsUnits,
} from './docs-page.js'

const noExamples = () => undefined

/** Every page of `units`, each at most `room` JSON bytes. */
function pagesOf(units: DocsUnits, room: number): string[] {
  const pages: string[] = []
  let start = 0
  for (;;) {
    const { text, next } = readUnits(units, start, { room, emptyRoom: room })
    pages.push(text)
    if (next === undefined) return pages
    expect(next).toBeGreaterThan(start)
    start = next
  }
}

describe('parseDocsPage', () => {
  it('names headings as the docs site does', () => {
    const { headings } = parseDocsPage(
      [
        '# GhostButton',
        '## Sizes & tones',
        '## `v-model` [and forms](./form.md)',
        '### 2 ways to **focus**',
        '## Sizes & tones',
        '## Custom name {#short}',
        '```md',
        '## Not a heading',
        '```',
      ].join('\n\n'),
      noExamples,
    )

    expect(headings.map(({ level, anchor }) => [level, anchor])).toEqual([
      [1, 'ghostbutton'],
      [2, 'sizes-tones'],
      [2, 'v-model-and-forms'],
      [3, '_2-ways-to-focus'],
      [2, 'sizes-tones-1'],
      [2, 'short'],
    ])
    expect(headings[2]?.text).toBe('v-model and forms')
  })

  it('drops the tags of a heading once, as VitePress does', () => {
    const { headings } = parseDocsPage(
      '## Status <Badge type="info">New</Badge>\n\n## Text <<b>b>',
      noExamples,
    )

    expect(headings.map(({ text, anchor }) => [text, anchor])).toEqual([
      ['Status New', 'status-new'],
      ['Text <b>', 'text-b'],
    ])
  })

  it('replaces a shipped example with the call that returns it', () => {
    const { units } = parseDocsPage(
      'Before.\n\n```vue\n<template>A</template>\n```\n\n```vue\n<template>B</template>\n```',
      (source) =>
        source === '<template>A</template>' ? 'tree/basic' : undefined,
    )

    expect(pagesOf(units, 5000)).toEqual([
      'Before.\n\nExample `tree/basic`: call `get_examples` with this id for its source.\n\n```vue\n<template>B</template>\n```',
    ])
  })

  it('drops comments and table padding, but nothing inside code', () => {
    const { units } = parseDocsPage(
      [
        '<!-- @generated begin -->',
        '',
        '| Prop     | Type      |',
        '| -------- | --------- |',
        '| `size`   | `a \\| b` |',
        '',
        '```md',
        '<!-- kept -->',
        '| a    | b    |',
        '```',
      ].join('\n'),
      noExamples,
    )

    expect(pagesOf(units, 5000)).toEqual([
      '| Prop | Type |\n| --- | --- |\n| `size` | `a \\| b` |\n\n```md\n<!-- kept -->\n| a    | b    |\n```',
    ])
  })
})

describe('readUnits', () => {
  it('never cuts a code block and returns a larger one whole', () => {
    const code = `\`\`\`ts\n${'const a = 1\n\n'.repeat(30)}\`\`\``
    const { units } = parseDocsPage(`Text.\n\n${code}\n\nEnd.`, noExamples)

    expect(pagesOf(units, 200)).toEqual(['Text.', code, 'End.'])
  })

  it('moves a block that fits a page of its own to the next page', () => {
    const { units } = parseDocsPage(
      `${'a'.repeat(100)}\n\n- one ${'b'.repeat(60)}\n- two ${'c'.repeat(60)}`,
      noExamples,
    )

    expect(pagesOf(units, 200)).toEqual([
      'a'.repeat(100),
      `- one ${'b'.repeat(60)}\n- two ${'c'.repeat(60)}`,
    ])
  })

  it('cuts a long list between items and a long table between rows', () => {
    const items = Array.from({ length: 9 }, (_, n) => `- item ${String(n)}`)
    const rows = Array.from({ length: 9 }, (_, n) => `| row ${String(n)} |`)
    const list = pagesOf(parseDocsPage(items.join('\n'), noExamples).units, 60)
    const table = pagesOf(
      parseDocsPage(['| Name |', '| --- |', ...rows].join('\n'), noExamples)
        .units,
      60,
    )

    expect(list.length).toBeGreaterThan(1)
    expect(list.join('\n')).toBe(items.join('\n'))
    expect(table.length).toBeGreaterThan(1)
    for (const page of table) {
      // A row without its header cannot be read.
      expect(page).toMatch(/^\| Name \|\n\| --- \|\n\| row/)
    }
    expect(table.flatMap((page) => page.split('\n').slice(2))).toEqual(rows)
  })

  it('cuts inside a quoted table and keeps the quote marks', () => {
    const rows = Array.from({ length: 6 }, (_, n) => `> | row ${String(n)} |`)
    const pages = pagesOf(
      parseDocsPage(
        ['> Show rows', '>', '> | Name |', '> | --- |', ...rows].join('\n'),
        noExamples,
      ).units,
      70,
    )

    expect(pages[0]).toMatch(/^> Show rows\n>\n> \| Name \|\n> \| --- \|\n/)
    expect(pages[1]).toMatch(/^> \| Name \|\n> \| --- \|\n> \| row/)
  })

  it('cuts a paragraph above the limit between lines, and no other', () => {
    const names = Array.from({ length: 9 }, (_, n) => `\`name${String(n)}\`,`)
    const long = pagesOf(parseDocsPage(names.join('\n'), noExamples).units, 60)
    const short = pagesOf(
      parseDocsPage(`${'a'.repeat(50)}\n\none\ntwo`, noExamples).units,
      60,
    )

    expect(long.length).toBeGreaterThan(1)
    expect(long.join('\n')).toBe(names.join('\n'))
    expect(short).toEqual(['a'.repeat(50), 'one\ntwo'])
  })

  it('does not end a page with a heading', () => {
    const { units } = parseDocsPage(
      `${'a'.repeat(80)}\n\n## Next\n\n${'b'.repeat(80)}`,
      noExamples,
    )

    expect(pagesOf(units, 110)).toEqual([
      'a'.repeat(80),
      `## Next\n\n${'b'.repeat(80)}`,
    ])
  })
})

describe('findSection', () => {
  const page = parseDocsPage(
    '# Page\n\nIntro.\n\n## One\n\nA.\n\n### Inside\n\nB.\n\n## Two\n\nC.',
    noExamples,
  )

  it('holds a heading and everything below it', () => {
    const section = findSection(page, 'one')

    expect(section && pagesOf(section.units, 5000)).toEqual([
      '## One\n\nA.\n\n### Inside\n\nB.',
    ])
    expect(section?.headings.map(({ anchor }) => anchor)).toEqual(['inside'])
  })

  it('reaches the end of the page and knows no other anchor', () => {
    const section = findSection(page, 'two')

    expect(section && pagesOf(section.units, 5000)).toEqual(['## Two\n\nC.'])
    expect(findSection(page, 'three')).toBeUndefined()
  })
})

describe('listHeadings', () => {
  const headings = [
    { level: 2, text: 'One', anchor: 'one' },
    { level: 3, text: 'Inside', anchor: 'inside' },
    { level: 2, text: 'Two', anchor: 'second' },
  ]

  it('writes a heading as Markdown with its anchor', () => {
    expect(listHeadings(headings, 1000)).toEqual([
      '## One {#one}',
      '### Inside {#inside}',
      '## Two {#second}',
    ])
  })

  it('leaves out the deepest levels first when the list is long', () => {
    expect(listHeadings(headings, 40)).toEqual([
      '## One {#one}',
      '## Two {#second}',
    ])
    expect(listHeadings(headings, 5)).toHaveLength(2)
  })
})
