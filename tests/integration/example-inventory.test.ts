/** @vitest-environment node */

import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ghostExamples } from '../../examples/registry'
import {
  buildExampleInventory,
  collectGuideEmbeds,
  findIntroducedHeadlessLeads,
  formatExampleInventory,
  isComponentGuideFile,
  loadDocsExampleParsing,
  readExampleInventory,
} from '../../scripts/lib/example-inventory.js'

const repositoryRoot = resolve(process.cwd())

const parsing = await loadDocsExampleParsing(repositoryRoot)

const catalog = [
  { id: 'widget/basic', layer: 'headless' },
  { id: 'widget/advanced', layer: 'headless' },
  { id: 'widget/themed', layer: 'themed' },
  { id: 'helper/basic', layer: 'headless' },
] as const

function inventoryOf(guides: { page: string; markdown: string }[]) {
  return buildExampleInventory({ guides, catalog, parsing })
}

describe('findIntroducedHeadlessLeads', () => {
  const page = 'docs/components/widget.md'
  const themed = '<GhostExample id="widget/themed" />'
  const headless = '<GhostExample id="widget/basic" />'
  const themedFirst = inventoryOf([
    { page, markdown: `${themed}\n\n${headless}` },
  ])
  const headlessFirst = inventoryOf([
    { page, markdown: `${headless}\n\n${themed}` },
  ])

  it('reports a new or changed recipe guide that introduces a headless lead', () => {
    const expected = [{ page, id: 'widget/basic', layer: 'headless' }]
    expect(findIntroducedHeadlessLeads([], headlessFirst.pages)).toEqual(
      expected,
    )
    expect(
      findIntroducedHeadlessLeads(themedFirst.pages, headlessFirst.pages),
    ).toEqual(expected)
  })

  it('allows unrelated changes to keep the same legacy lead and allows a fix', () => {
    const unrelated = inventoryOf([
      {
        page,
        markdown: `# Widget\n\n${headless}\n\nUpdated prose.\n\n${themed}`,
      },
    ])
    expect(
      findIntroducedHeadlessLeads(headlessFirst.pages, unrelated.pages),
    ).toEqual([])
    expect(
      findIntroducedHeadlessLeads(headlessFirst.pages, themedFirst.pages),
    ).toEqual([])
  })

  it('reports a newly headless lead even if its example id stayed the same', () => {
    const reassigned = buildExampleInventory({
      guides: [{ page, markdown: themed }],
      catalog: [{ id: 'widget/themed', layer: 'headless' }],
      parsing,
    })
    expect(
      findIntroducedHeadlessLeads(themedFirst.pages, reassigned.pages),
    ).toEqual([{ page, id: 'widget/themed', layer: 'headless' }])
  })
})

describe('collectGuideEmbeds', () => {
  it('keeps display order and attaches the nearest heading', () => {
    const embeds = collectGuideEmbeds(
      [
        '# GhostWidget',
        '',
        '<GhostExample id="widget/advanced" />',
        '',
        '## Basic use {#basic}',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        '### `size` and density',
        '',
        '<GhostExample id="widget/themed" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds).toEqual([
      {
        id: 'widget/advanced',
        heading: 'GhostWidget',
        headingDepth: 1,
        wellFormed: true,
      },
      {
        id: 'widget/basic',
        heading: 'Basic use',
        headingDepth: 2,
        wellFormed: true,
      },
      {
        id: 'widget/themed',
        heading: 'size and density',
        headingDepth: 3,
        wellFormed: true,
      },
    ])
  })

  it('skips quoted tags and headings inside backtick and tilde fences', () => {
    const embeds = collectGuideEmbeds(
      [
        '## Real',
        '',
        '```md',
        '## Not a heading',
        '<GhostExample id="widget/themed" />',
        '```',
        '',
        '~~~~md',
        '```',
        '<GhostExample id="widget/advanced" />',
        '```',
        '~~~~',
        '',
        '<GhostExample id="widget/basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Real' },
    ])
  })

  it('skips quoted tags in fences indented by one to three spaces', () => {
    // CommonMark lets a fence marker sit up to three spaces in; markdown-it
    // renders the content as code, so the quoted tag must not count.
    for (const indent of [' ', '  ', '   ']) {
      const embeds = collectGuideEmbeds(
        [
          '## Real',
          '',
          `${indent}\`\`\`md`,
          '<GhostExample id="widget/themed" />',
          `${indent}\`\`\``,
          '',
          `${indent}~~~`,
          '<GhostExample id="widget/advanced" />',
          '~~~',
          '',
          '<GhostExample id="widget/basic" />',
          '',
        ].join('\n'),
        parsing,
      )

      expect(
        embeds.map(({ id }) => id),
        JSON.stringify(indent),
      ).toEqual(['widget/basic'])
    }
  })

  it('does not treat four-space or inline-backtick lines as fences', () => {
    // Four spaces make an indented code block, not a fence, and a backtick in
    // the info string makes the line inline code; neither hides what follows.
    const embeds = collectGuideEmbeds(
      [
        '    ```md',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        '```md `inline`',
        '',
        '<GhostExample id="widget/advanced" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id }) => id)).toEqual([
      'widget/basic',
      'widget/advanced',
    ])
  })

  it('skips quoted tags in fences inside a blockquote', () => {
    // markdown-it renders a `>`-prefixed fence as code in the blockquote; the
    // fence closes at its marker or where a line drops the `>` prefix.
    const embeds = collectGuideEmbeds(
      [
        '## Real',
        '',
        '> ```md',
        '> <GhostExample id="widget/themed" />',
        '> ```',
        '',
        '> > ~~~',
        '> > <GhostExample id="widget/advanced" />',
        '> > ~~~',
        '',
        '> ```md',
        '> <GhostExample id="helper/basic" />',
        '',
        '<GhostExample id="widget/basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Real' },
    ])
  })

  it('counts a legacy sibling snippet or an expanded host once', () => {
    const embeds = collectGuideEmbeds(
      [
        '<GhostExample id="widget/basic" />',
        '',
        '<<< @/../examples/widget/basic.vue',
        '',
        '<GhostExample id="widget/themed">',
        '',
        '<<< @/../examples/widget/themed.vue',
        '',
        '</GhostExample>',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map((embed) => embed.id)).toEqual([
      'widget/basic',
      'widget/themed',
    ])
  })

  it('counts an expanded host whose source slot is a fenced block', () => {
    // The docs build binds a fence between the host tags as the example's
    // source, so the host is live even though the fence splits it in two.
    const embeds = collectGuideEmbeds(
      [
        '## Fenced source',
        '',
        '<GhostExample id="widget/basic">',
        '',
        '```vue',
        '<GhostExample id="widget/themed" />',
        '```',
        '',
        '</GhostExample>',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Fenced source' },
    ])
  })

  it('reads ATX headings indented by up to three spaces', () => {
    const embeds = collectGuideEmbeds(
      [
        '## Top',
        '',
        '   ## Indented',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        '    ## Four spaces is code, not a heading',
        '',
        '<GhostExample id="widget/advanced" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Indented' },
      { id: 'widget/advanced', heading: 'Indented' },
    ])
  })

  it('skips embeds and headings inside HTML comments but keeps quoted comments in fences', () => {
    const embeds = collectGuideEmbeds(
      [
        '## Live',
        '',
        '<!-- <GhostExample id="widget/themed" /> -->',
        '',
        '<!--',
        '## Hidden heading',
        '',
        '<GhostExample id="widget/advanced">',
        '',
        '<<< @/../examples/widget/advanced.vue',
        '',
        '</GhostExample>',
        '-->',
        '',
        '<!-- note --> ## Not a heading after a comment',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        '```md',
        '<!-- quoted, not a comment the page hides -->',
        '```',
        '',
        '<!-- unterminated, runs to the end <GhostExample id="helper/basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds).toEqual([
      {
        id: 'widget/basic',
        heading: 'Live',
        headingDepth: 2,
        wellFormed: true,
      },
    ])
  })

  it('keeps a comment open across a fenced block it wraps', () => {
    const embeds = collectGuideEmbeds(
      [
        '## Live',
        '',
        '<!--',
        '```md',
        'A fence inside the comment is hidden with it.',
        '```',
        '',
        '## Hidden heading',
        '',
        '<GhostExample id="widget/themed" />',
        '-->',
        '',
        '<GhostExample id="widget/basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds).toEqual([
      {
        id: 'widget/basic',
        heading: 'Live',
        headingDepth: 2,
        wellFormed: true,
      },
    ])
  })

  it('closes a comment at the first --> even when it sits on a fence-like line', () => {
    // markdown-it ends a comment block on the first line holding `-->`; fence
    // markers inside the comment do not open a fence that could swallow it.
    const embeds = collectGuideEmbeds(
      [
        '<!--',
        '```md',
        '-->',
        '',
        '<GhostExample id="widget/basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map((embed) => embed.id)).toEqual(['widget/basic'])
  })

  it('does not open a comment from <!-- quoted inside a visible fence', () => {
    const embeds = collectGuideEmbeds(
      [
        '## Live',
        '',
        '```md',
        '<!-- a quoted opener with no close in this fence',
        '```',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        '```md',
        '-->',
        '```',
        '',
        '<GhostExample id="widget/advanced" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Live' },
      { id: 'widget/advanced', heading: 'Live' },
    ])
  })

  it('does not open a comment from <!-- inside an inline code span', () => {
    // Each line quotes `<!--` as code with no `-->` anywhere on the page; read
    // as a real opener, it would blank every embed after it.
    const embeds = collectGuideEmbeds(
      [
        '## Comments',
        '',
        'Use `<!--` for comments.',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        'Double ticks: `` `<!--` `` and a span that wraps',
        'a line: `see',
        'the <!--` here.',
        '',
        '<GhostExample id="widget/advanced" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Comments' },
      { id: 'widget/advanced', heading: 'Comments' },
    ])
  })

  it('still opens a comment after an unmatched backtick, an escaped tick, or a closed code span', () => {
    // None of these leaves `<!--` inside a code span, so each comment hides
    // its embed: a lone tick is literal, `\`` is escaped, a `` run is not
    // closed by a single tick, and a span that ends before `<!--` is over.
    const embeds = collectGuideEmbeds(
      [
        'A lone ` tick <!-- <GhostExample id="widget/themed" /> -->',
        '',
        'Escaped \\` tick <!-- <GhostExample id="widget/themed" /> --> `',
        '',
        'Longer `` run <!-- <GhostExample id="widget/themed" /> --> `',
        '',
        'Closed `code` then <!-- <GhostExample id="widget/themed" /> -->',
        '',
        'A span cut off by a paragraph break `',
        '',
        '<!-- <GhostExample id="widget/themed" /> -->`',
        '',
        '<GhostExample id="widget/basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map((embed) => embed.id)).toEqual(['widget/basic'])
  })

  it('does not open a comment from a mid-line <!-- that its paragraph never closes', () => {
    // markdown-it renders an unclosed inline `<!--`, including one in a link
    // title, as literal text; only a line-start `<!--` runs to the end.
    const embeds = collectGuideEmbeds(
      [
        '## Syntax',
        '',
        'See [syntax](https://example.test "<!--") for comments.',
        '',
        '<GhostExample id="widget/basic" />',
        '',
        'An opener <!-- left open',
        '',
        '<GhostExample id="widget/advanced" />',
        '',
        '-->',
        '',
        'Closed in its paragraph <!-- <GhostExample id="widget/themed" />',
        'still hidden -->',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds.map(({ id, heading }) => ({ id, heading }))).toEqual([
      { id: 'widget/basic', heading: 'Syntax' },
      { id: 'widget/advanced', heading: 'Syntax' },
    ])
  })

  it('keeps a <!-- inside link or tag metadata from opening a comment that a later --> would close', () => {
    // Each line renders through VitePress as a link (or raw tag) followed by
    // a live GhostExample; the trailing `-->` or real comment closes nothing
    // that the metadata opened.
    const lines = [
      '[syntax](https://example.test "<!--") <GhostExample id="button/basic"></GhostExample> <!-- guide note -->',
      '[syntax](https://example.test \'<!--\') <GhostExample id="widget/basic" /> -->',
      '[syntax](https://example.test (<!--)) <GhostExample id="widget/basic" /> -->',
      '[syntax](https://example.test/<!--) <GhostExample id="widget/basic" /> -->',
      '![image](https://example.test "<!--") <GhostExample id="widget/basic" /> -->',
      '[outer [syntax](https://example.test "<!--") <GhostExample id="widget/basic" /> -->',
      '[syntax](\n  https://example.test\n  "<!--"\n) <GhostExample id="widget/basic" /> -->',
      '<a title="<!--">tag</a> <GhostExample id="widget/basic" /> -->',
    ]
    for (const line of lines) {
      const expected = line.includes('button/basic')
        ? 'button/basic'
        : 'widget/basic'
      expect(
        collectGuideEmbeds(`${line}\n`, parsing).map((embed) => embed.id),
        line,
      ).toEqual([expected])
    }
  })

  it('still hides embeds inside real comments next to link metadata', () => {
    const lines = [
      // A real comment after a link whose title quotes `<!--`.
      '[syntax](https://example.test "<!--") <!-- <GhostExample id="widget/themed" /> -->',
      // Not a link (no label, an escaped label, a broken title), so the
      // `<!--` there opens an inline comment that the later `-->` closes.
      '(https://example.test "<!--") <GhostExample id="widget/themed" /> -->',
      '\\[syntax](https://example.test "<!--") <GhostExample id="widget/themed" /> -->',
      '[syntax](https://example.test "<!--" x) <GhostExample id="widget/themed" /> -->',
      // A comment in the link text is real inline HTML.
      '[<!-- <GhostExample id="widget/themed" /> -->](https://example.test)',
    ]
    for (const line of lines) {
      expect(
        collectGuideEmbeds(
          `${line}\n\n<GhostExample id="widget/basic" />\n`,
          parsing,
        ).map((embed) => embed.id),
        line,
      ).toEqual(['widget/basic'])
    }
  })

  it('reads inline comments with markdown-it grammar, which forbids -- in the body', () => {
    // `<!-- a <!-- b -->` is literal text up to the second opener, and
    // `<!--->` / `--->` do not delimit a comment, so these embeds render.
    const lines = [
      'Text <!-- <GhostExample id="widget/basic" /> <!-- note -->',
      'Text <!-- <GhostExample id="widget/basic" /> --->',
      'Text <!---> <GhostExample id="widget/basic" /> -->',
    ]
    for (const line of lines) {
      expect(
        collectGuideEmbeds(`${line}\n`, parsing).map((embed) => embed.id),
        line,
      ).toEqual(['widget/basic'])
    }
  })

  it('ignores front matter comments and reports malformed ids', () => {
    const embeds = collectGuideEmbeds(
      [
        '---',
        '# YAML comment, not a heading',
        'outline: deep',
        '---',
        '',
        '<GhostExample id="Widget/Basic" />',
        '',
      ].join('\n'),
      parsing,
    )

    expect(embeds).toEqual([
      {
        id: 'Widget/Basic',
        heading: null,
        headingDepth: null,
        wellFormed: false,
      },
    ])
  })
})

describe('buildExampleInventory', () => {
  it('distinguishes themed-first, headless-lead, headless-only, and empty guides', () => {
    const inventory = inventoryOf([
      {
        page: 'docs/components/widget.md',
        markdown:
          '<GhostExample id="widget/basic" />\n\n<GhostExample id="widget/themed" />\n',
      },
      {
        page: 'docs/components/themed-widget.md',
        markdown:
          '<GhostExample id="widget/themed" />\n\n<GhostExample id="widget/basic" />\n',
      },
      {
        page: 'docs/components/helper.md',
        markdown: '<GhostExample id="helper/basic" />\n',
      },
      { page: 'docs/components/index.md', markdown: '# Components\n' },
    ])

    const byPage = new Map(inventory.pages.map((page) => [page.page, page]))
    expect(byPage.get('docs/components/widget.md')).toMatchObject({
      kind: 'themed-capable',
      themedFirst: false,
      lead: { id: 'widget/basic', layer: 'headless' },
      counts: { embeds: 2, headless: 1, themed: 1, unresolved: 0 },
    })
    expect(byPage.get('docs/components/themed-widget.md')).toMatchObject({
      kind: 'themed-capable',
      themedFirst: true,
      lead: { id: 'widget/themed', layer: 'themed' },
    })
    expect(byPage.get('docs/components/helper.md')).toMatchObject({
      kind: 'headless-only',
      themedFirst: false,
      counts: { embeds: 1, headless: 1, themed: 0, unresolved: 0 },
    })
    expect(byPage.get('docs/components/index.md')).toMatchObject({
      kind: 'no-examples',
      lead: null,
      counts: { embeds: 0 },
    })
    expect(inventory.totals).toEqual({
      guides: 4,
      themedCapable: 2,
      themedFirst: 1,
      headlessOnly: 1,
      noExamples: 1,
      embeds: 5,
      headless: 3,
      themed: 2,
      unresolved: 0,
    })
  })

  it('does not let a commented-out example change the count, lead, or classification', () => {
    const live = [
      '# GhostWidget',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '## More',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')
    // A themed embed commented out ahead of the lead would, if counted, make
    // the page themed-capable and themed-first with one extra embed.
    const commented = [
      '# GhostWidget',
      '',
      '<!-- <GhostExample id="widget/themed" /> -->',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '## More',
      '',
      '<!--',
      '<GhostExample id="widget/themed" />',
      '-->',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')

    const [withoutComments] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: live },
    ]).pages
    const inventory = inventoryOf([
      { page: 'docs/components/widget.md', markdown: commented },
    ])

    expect(inventory.pages[0]).toEqual(withoutComments)
    expect(inventory.pages[0]).toMatchObject({
      kind: 'headless-only',
      themedFirst: false,
      lead: { id: 'widget/basic', layer: 'headless' },
      counts: { embeds: 2, headless: 2, themed: 0, unresolved: 0 },
      duplicates: [],
    })
    expect(inventory.totals).toMatchObject({
      themedCapable: 0,
      themedFirst: 0,
      headlessOnly: 1,
      embeds: 2,
      themed: 0,
    })
  })

  it('does not let an embed hidden after a commented-out fence change the count, lead, or classification', () => {
    const live = [
      '# GhostWidget',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')
    // The themed embed sits after a fence but before `-->`, so it is hidden;
    // counted, it would become the lead and make the page themed-first.
    const commented = [
      '# GhostWidget',
      '',
      '<!--',
      '```vue',
      '<GhostWidget />',
      '```',
      '',
      '<GhostExample id="widget/themed" />',
      '-->',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')

    const [withoutComments] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: live },
    ]).pages
    const [page] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: commented },
    ]).pages

    expect(page).toEqual(withoutComments)
    expect(page).toMatchObject({
      kind: 'headless-only',
      themedFirst: false,
      lead: { id: 'widget/basic', layer: 'headless' },
      counts: { embeds: 2, headless: 2, themed: 0, unresolved: 0 },
    })
  })

  it('does not let a tag quoted in an indented fence change the count, lead, or classification', () => {
    const live = [
      '# GhostWidget',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')
    // Counted, the quoted themed tag would become the lead and make the page
    // themed-first. The live embed after the closing fence must still count.
    const quoted = [
      '# GhostWidget',
      '',
      '  ```md',
      '  <GhostExample id="widget/themed" />',
      '  ```',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')

    const [withoutQuote] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: live },
    ]).pages
    const [page] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: quoted },
    ]).pages

    expect(page).toEqual(withoutQuote)
    expect(page).toMatchObject({
      kind: 'headless-only',
      themedFirst: false,
      lead: { id: 'widget/basic', layer: 'headless' },
      counts: { embeds: 2, headless: 2, themed: 0, unresolved: 0 },
    })
  })

  it('does not let <!-- quoted in inline code hide later embeds from the count, lead, or classification', () => {
    const live = [
      '# GhostWidget',
      '',
      'Comments are written as HTML comments.',
      '',
      '<GhostExample id="widget/themed" />',
      '',
      '<!-- <GhostExample id="widget/advanced" /> -->',
      '',
      '<GhostExample id="widget/basic" />',
      '',
    ].join('\n')
    // Read as a real opener, the quoted `<!--` would blank the rest of the
    // page: no lead, no embeds, and a guide without examples.
    const quoted = live.replace(
      'Comments are written as HTML comments.',
      'Comments open with `<!--` and close later.',
    )

    const [withoutQuote] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: live },
    ]).pages
    const [page] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: quoted },
    ]).pages

    expect(page).toEqual(withoutQuote)
    expect(page).toMatchObject({
      themedFirst: true,
      lead: { id: 'widget/themed', layer: 'themed' },
      counts: { embeds: 2, headless: 1, themed: 1, unresolved: 0 },
    })
    // The real comment after the quote still hides its embed.
    expect(page?.examples.map((example) => example.id)).toEqual([
      'widget/themed',
      'widget/basic',
    ])
  })

  it('does not let a blockquoted fence or a link-title <!-- change the count, lead, or classification', () => {
    const live = [
      '# GhostWidget',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')
    // Counted, the blockquoted themed tag would become the lead and make the
    // page themed-first; read as a comment, the link title would hide both
    // live embeds and leave a guide without examples.
    const quoted = [
      '# GhostWidget',
      '',
      '> ```md',
      '> <GhostExample id="widget/themed" />',
      '> ```',
      '',
      'Write comments as [HTML comments](https://example.test "<!--").',
      '',
      '<GhostExample id="widget/basic" />',
      '',
      '<GhostExample id="widget/advanced" />',
      '',
    ].join('\n')

    const [withoutQuote] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: live },
    ]).pages
    const [page] = inventoryOf([
      { page: 'docs/components/widget.md', markdown: quoted },
    ]).pages

    expect(page).toEqual(withoutQuote)
    expect(page).toMatchObject({
      kind: 'headless-only',
      themedFirst: false,
      lead: { id: 'widget/basic', layer: 'headless' },
      counts: { embeds: 2, headless: 2, themed: 0, unresolved: 0 },
    })
  })

  it.each(['[comments]: /docs "<!--"', "[comments]: /docs\n  '<!--'"])(
    'counts a live embed immediately after the reference definition %j',
    (definition) => {
      const [page] = inventoryOf([
        {
          page: 'docs/components/widget.md',
          markdown: [
            '## Live examples',
            '',
            definition,
            '<GhostExample id="widget/themed" /> -->',
            '',
            '<!-- <GhostExample id="widget/basic" /> -->',
          ].join('\n'),
        },
      ]).pages

      expect(page).toMatchObject({
        counts: { embeds: 1, themed: 1 },
        lead: { id: 'widget/themed', layer: 'themed' },
        themedFirst: true,
        examples: [{ id: 'widget/themed', heading: 'Live examples' }],
      })
    },
  )

  it('counts every duplicate embed and flags the repeated id', () => {
    const inventory = inventoryOf([
      {
        page: 'docs/components/widget.md',
        markdown:
          '<GhostExample id="widget/basic" />\n\n<GhostExample id="widget/advanced" />\n\n<GhostExample id="widget/basic" />\n',
      },
    ])
    const [page] = inventory.pages

    expect(page?.counts.embeds).toBe(3)
    expect(page?.examples.map((example) => example.position)).toEqual([1, 2, 3])
    expect(page?.duplicates).toEqual([{ id: 'widget/basic', count: 2 }])
    expect(formatExampleInventory(inventory)).toContain(
      'duplicate: widget/basic embedded 2 times',
    )
  })

  it('names the page and id of every embed without registry metadata', () => {
    const inventory = inventoryOf([
      {
        page: 'docs/components/widget.md',
        markdown:
          '<GhostExample id="widget/missing" />\n\n<GhostExample id="widget/basic" />\n\n<GhostExample id="Bad" />\n',
      },
    ])

    expect(inventory.unresolved).toEqual([
      {
        page: 'docs/components/widget.md',
        id: 'widget/missing',
        position: 1,
        reason: 'unknown-id',
      },
      {
        page: 'docs/components/widget.md',
        id: 'Bad',
        position: 3,
        reason: 'malformed-id',
      },
    ])
    // The lead is the first demo a reader can actually see.
    expect(inventory.pages[0]?.lead).toEqual({
      id: 'widget/basic',
      layer: 'headless',
    })
    expect(formatExampleInventory(inventory)).toContain(
      'Unresolved: docs/components/widget.md #1 widget/missing (unknown-id)',
    )
  })

  it('prints byte-identical output regardless of read order', () => {
    const guides = [
      {
        page: 'docs/components/b.md',
        markdown: '<GhostExample id="widget/basic" />\n',
      },
      {
        page: 'docs/components/a.md',
        markdown: '<GhostExample id="helper/basic" />\n',
      },
    ]

    const forward = formatExampleInventory(inventoryOf(guides))
    const reversed = formatExampleInventory(inventoryOf([...guides].reverse()))

    expect(reversed).toBe(forward)
    expect(forward.indexOf('docs/components/a.md')).toBeLessThan(
      forward.indexOf('docs/components/b.md'),
    )
  })
})

describe('isComponentGuideFile', () => {
  it('excludes spec pages and the spec template', () => {
    expect(isComponentGuideFile('data-table.md')).toBe(true)
    expect(isComponentGuideFile('data-table-spec.md')).toBe(false)
    expect(isComponentGuideFile('data-table-virtualization-spec.md')).toBe(
      false,
    )
    expect(isComponentGuideFile('spec-template.md')).toBe(false)
  })
})

describe('readExampleInventory', () => {
  it('reports real guides with registry layers through the Vite-loaded docs transforms', async () => {
    const inventory = await readExampleInventory({
      repositoryRoot,
      pages: ['visually-hidden', 'docs/components/data-table.md'],
    })
    // Inventory ids are plain strings; registry ids are `<component>/<name>`.
    const layers = new Map<string, (typeof ghostExamples)[number]['layer']>(
      ghostExamples.map((example) => [example.id, example.layer]),
    )

    expect(inventory.pages.map((page) => page.page)).toEqual([
      'docs/components/data-table.md',
      'docs/components/visually-hidden.md',
    ])
    expect(inventory.unresolved).toEqual([])
    for (const page of inventory.pages) {
      for (const example of page.examples) {
        expect(example.layer).toBe(layers.get(example.id))
      }
    }
    expect(inventory.pages[1]?.kind).toBe('headless-only')
  })

  it('refuses spec pages and unknown guides instead of reporting nothing', async () => {
    await expect(
      readExampleInventory({ repositoryRoot, pages: ['data-table-spec'] }),
    ).rejects.toThrow(
      'Not a component guide: docs/components/data-table-spec.md',
    )
  })
})
