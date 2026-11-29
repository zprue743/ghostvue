/**
 * Read-only inventory of runnable example placement across the component
 * guides (issue #428): for every `docs/components/<slug>.md` guide, the
 * `<GhostExample>` embeds in display order with their registry layer and the
 * heading they sit under.
 *
 * Embeds are found with the docs app's own markdown transforms
 * (`expandExampleSnippets`, `mapOutsideFences`) so the inventory counts
 * exactly the hosts the VitePress build turns into live previews: quoted tags
 * inside fences are illustrations and are skipped, and so is anything inside
 * an HTML comment, which never reaches the rendered page. Layers come from
 * `examples/registry.ts`, the catalog docs and the playground already share.
 * Spec pages (`*-spec.md`, `spec-template.md`) and the generated
 * `docs/reference/` pages are not guides and are never scanned.
 *
 * Nothing here writes to the checkout.
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { createMarkdownRenderer } from 'vitepress'

import {
  importTypeScriptModule,
  loadExampleCatalog,
} from './mcp-asset-sources.js'

export const COMPONENT_GUIDES_DIRECTORY = 'docs/components'

/**
 * Spec pages describe embeds in prose (and sometimes quote the tag); only the
 * hand-written guides render live previews for readers.
 *
 * @param {string} fileName
 */
export function isComponentGuideFile(fileName) {
  return (
    fileName.endsWith('.md') &&
    !fileName.endsWith('-spec.md') &&
    fileName !== 'spec-template.md'
  )
}

/**
 * VitePress removes front matter before markdown-it runs, so a YAML comment
 * (`# note`) there must not read as a heading.
 *
 * @param {string} markdown
 */
function stripFrontMatter(markdown) {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const match = /^---\n[\s\S]*?\n---[ \t]*(?:\n|$)/.exec(normalized)
  return match ? normalized.slice(match[0].length) : normalized
}

// CommonMark allows up to three spaces before the opening `#` run.
const ATX_HEADING = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*$/gm

// A code span cannot run past the end of its paragraph: a blank line, or a
// line that opens an HTML comment block (CommonMark HTML block type 2, which
// may interrupt a paragraph), ends it first.
const PARAGRAPH_BREAK = /\n[ \t]*\n|\n {0,3}<!--/g

const PARAGRAPH_BREAK_AT = new RegExp(PARAGRAPH_BREAK.source, 'y')

// markdown-it's inline HTML comment (`html_re`): the body may not start with
// `>` or `->` and may not contain `--`, so the first `--` after the opener
// must be its `-->`. `<!-- a <!-- b -->` is literal text up to the second
// opener, which is the comment.
const INLINE_COMMENT = /<!---->|<!--(?:-?[^>-])(?:-?[^-])*-->/y

// markdown-it's inline HTML open tag. Its quoted attribute values are part of
// the tag, so `<a title="<!--">` opens no comment.
const HTML_OPEN_TAG =
  // eslint-disable-next-line no-control-regex -- unquoted values exclude control characters, as in markdown-it.
  /<[A-Za-z][A-Za-z0-9-]*(?:\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\s*=\s*(?:[^"'=<>`\x00-\x20]+|'[^']*'|"[^"]*"))?)*\s*\/?>/y

/**
 * Offset where the paragraph holding `from` ends in `chunk`.
 *
 * @param {string} chunk
 * @param {number} from
 */
function paragraphEnd(chunk, from) {
  PARAGRAPH_BREAK.lastIndex = from
  return PARAGRAPH_BREAK.exec(chunk)?.index ?? chunk.length
}

/**
 * Offset of the first `<!--` in a fence-free chunk that opens a real HTML
 * comment, or -1. CommonMark inline rules apply left to right: a backslash
 * escapes the next character (`\<!--` is literal text), and a backtick run
 * opens a code span only when a run of exactly the same length closes it
 * before the paragraph ends; an unmatched run is literal backticks, so a
 * `<!--` after it still opens a comment. A `<!--` at the start of a line
 * (after up to three spaces) begins an HTML block whatever precedes it, which
 * `PARAGRAPH_BREAK` keeps any code span from reaching past.
 *
 * Anywhere else on a line, `<!--` is an inline comment only where
 * markdown-it's inline HTML rule would read one (`INLINE_COMMENT`), and only
 * outside the metadata of an inline link or image (`[a](url "title")`) and
 * the attributes of a raw HTML tag, which markdown-it consumes whole before
 * any `<!--` inside them is considered. So `[a](url "<!--")` stays a link
 * title even when a `-->` follows later in the paragraph.
 *
 * @param {string} chunk
 */
function findCommentOpener(chunk) {
  // Unclosed `[` in the current paragraph: each may be a link label.
  let labels = 0
  let index = 0
  while (index < chunk.length) {
    if (chunk.startsWith('<!--', index)) {
      if (opensComment(chunk, index)) return index
      index += 1
      continue
    }
    const char = chunk[index]
    if (char === '\\') {
      index += 2
      continue
    }
    if (char === '\n') {
      PARAGRAPH_BREAK_AT.lastIndex = index
      if (PARAGRAPH_BREAK_AT.test(chunk)) labels = 0
      index += 1
      continue
    }
    if (char === '[') {
      labels += 1
      index += 1
      continue
    }
    if (char === ']') {
      if (labels > 0) {
        labels -= 1
        if (chunk[index + 1] === '(') {
          const end = inlineLinkTailEnd(
            chunk,
            index + 2,
            paragraphEnd(chunk, index),
          )
          if (end !== undefined) {
            index = end
            continue
          }
        }
      }
      index += 1
      continue
    }
    if (char === '<') {
      // A tag cannot reach past its paragraph, as markdown-it parses inline
      // content one paragraph at a time.
      HTML_OPEN_TAG.lastIndex = index
      index = HTML_OPEN_TAG.test(chunk.slice(0, paragraphEnd(chunk, index)))
        ? HTML_OPEN_TAG.lastIndex
        : index + 1
      continue
    }
    if (char !== '`') {
      index += 1
      continue
    }

    let runEnd = index
    while (chunk[runEnd] === '`') runEnd += 1
    const run = runEnd - index
    index =
      closingRunEnd(chunk, runEnd, run, paragraphEnd(chunk, runEnd)) ?? runEnd
  }
  return -1
}

/**
 * Whether the `<!--` at `at` opens a comment: always at the start of a line
 * (an HTML block, which runs to the first `-->` or the end of the page), and
 * mid-line only when it is a whole inline comment inside the same paragraph.
 *
 * @param {string} chunk
 * @param {number} at
 */
function opensComment(chunk, at) {
  const lineStart = chunk.lastIndexOf('\n', at - 1) + 1
  if (/^ {0,3}$/.test(chunk.slice(lineStart, at))) return true
  const paragraph = chunk.slice(0, paragraphEnd(chunk, at))
  INLINE_COMMENT.lastIndex = at
  return INLINE_COMMENT.test(paragraph)
}

/**
 * End offset of an inline link's `(destination "title")` tail starting just
 * after its `(`, or undefined when markdown-it would not read one there
 * (`parseLinkDestination` / `parseLinkTitle`), in which case the text is
 * scanned as ordinary inline content.
 *
 * @param {string} chunk
 * @param {number} from
 * @param {number} limit end of the paragraph
 */
function inlineLinkTailEnd(chunk, from, limit) {
  const skipSpace = (/** @type {number} */ at) => {
    while (at < limit && /[ \t\n]/.test(chunk[at] ?? '')) at += 1
    return at
  }

  let index = skipSpace(from)
  const destinationEnd = linkDestinationEnd(chunk, index, limit)
  if (destinationEnd !== undefined) index = destinationEnd

  const beforeTitle = index
  index = skipSpace(index)
  if (index > beforeTitle) {
    const titleEnd = linkTitleEnd(chunk, index, limit)
    if (titleEnd !== undefined) index = skipSpace(titleEnd)
  }
  return index < limit && chunk[index] === ')' ? index + 1 : undefined
}

/**
 * @param {string} chunk
 * @param {number} from
 * @param {number} limit
 */
function linkDestinationEnd(chunk, from, limit) {
  let index = from
  if (chunk[index] === '<') {
    index += 1
    while (index < limit) {
      const char = chunk[index]
      if (char === '>') return index + 1
      if (char === '<' || char === '\n') return undefined
      index += char === '\\' ? 2 : 1
    }
    return undefined
  }

  let depth = 0
  while (index < limit) {
    const char = chunk[index] ?? ''
    const code = char.charCodeAt(0)
    if (code <= 0x20 || code === 0x7f) break
    if (char === '\\' && index + 1 < limit) {
      if (chunk[index + 1] === ' ') break
      index += 2
      continue
    }
    if (char === '(') {
      depth += 1
      if (depth > 32) return undefined
    }
    if (char === ')') {
      if (depth === 0) break
      depth -= 1
    }
    index += 1
  }
  return index === from || depth !== 0 ? undefined : index
}

/**
 * @param {string} chunk
 * @param {number} from
 * @param {number} limit
 */
function linkTitleEnd(chunk, from, limit) {
  const open = chunk[from]
  const close = open === '(' ? ')' : open
  if (open !== '"' && open !== "'" && open !== '(') return undefined
  let index = from + 1
  while (index < limit) {
    const char = chunk[index]
    if (char === close) return index + 1
    if (char === '(' && close === ')') return undefined
    index += char === '\\' ? 2 : 1
  }
  return undefined
}

/**
 * End offset of the first backtick run of exactly `run` ticks in
 * `chunk[from, limit)`, or undefined when the span never closes.
 *
 * @param {string} chunk
 * @param {number} from
 * @param {number} run
 * @param {number} limit
 */
function closingRunEnd(chunk, from, run, limit) {
  let index = from
  while (index < limit) {
    if (chunk[index] !== '`') {
      index += 1
      continue
    }
    let end = index
    while (end < limit && chunk[end] === '`') end += 1
    if (end - index === run) return end
    index = end
  }
  return undefined
}

/**
 * Commented-out markup never reaches the rendered page: markdown-it passes a
 * `<!--` block through raw until the first line holding `-->` (or to the end
 * of the document when none follows), fence markers included, and the Vue
 * template compiler then drops the comment. So a
 * `<!-- <GhostExample … /> -->`, a heading inside a comment, and anything a
 * comment wraps together with a fenced block must not count as a live embed
 * or move the heading context.
 *
 * Comments are found on the whole page, not per chunk, because one can open
 * before a fence and close after it. Only a `<!--` outside every visible fence
 * opens a comment (`<!--` quoted in a code sample stays an illustration), and
 * whether a fence is visible depends on the comments before it, so the page is
 * rescanned after each comment is blanked: fence markers inside that comment
 * are gone and can no longer pair with a later fence and hide live text. The
 * close is the first `-->` wherever it sits, even on a fence-like line inside
 * the comment. Guides hold few comments, so a rescan per comment is cheap.
 *
 * A comment is blanked with spaces rather than deleted, so offsets stay put and
 * text after `-->` on the same line cannot slide to column 0 and read as an
 * ATX heading; newlines are kept.
 *
 * Within a chunk, a `<!--` inside an inline code span (`` `<!--` ``) is literal
 * code on the rendered page, so `findCommentOpener` skips code spans instead of
 * taking the first raw `<!--`.
 *
 * @param {string} markdown
 * @param {import('./example-inventory.js').DocsExampleParsing['mapOutsideFences']} mapOutsideFences
 */
function blankHtmlComments(markdown, mapOutsideFences) {
  let text = markdown
  for (;;) {
    let open = -1
    mapOutsideFences(text, (chunk, start) => {
      if (open === -1) {
        const at = findCommentOpener(chunk)
        if (at !== -1) open = start + at
      }
      return chunk
    })
    if (open === -1) return text

    const close = text.indexOf('-->', open + '<!--'.length)
    const end = close === -1 ? text.length : close + '-->'.length
    text =
      text.slice(0, open) +
      text.slice(open, end).replace(/[^\n]/g, ' ') +
      text.slice(end)
  }
}

/**
 * Plain heading text: drops a closing `#` run, a `{#custom-id}` anchor, and
 * inline code ticks, which are presentation rather than wording.
 *
 * @param {string} raw
 */
function headingText(raw) {
  return raw
    .replace(/[ \t]+#+$/, '')
    .replace(/[ \t]*\{#[^}]*\}$/, '')
    .replace(/`/g, '')
    .trim()
}

/**
 * Ordered runnable embeds on one guide.
 *
 * After HTML comments are blanked, the page is normalized with the build's own
 * rewrite, so self-closing tags, legacy sibling snippets, and already-expanded
 * hosts all become one expanded host each. A self-closing tag that survives normalization has an id
 * the rewrite rejected (`EXAMPLE_ID`); the docs host still mounts it with no
 * registry entry, so it is reported as unresolved instead of being dropped.
 *
 * @param {string} markdown
 * @param {import('./example-inventory.js').DocsExampleParsing} parsing
 * @returns {import('./example-inventory.js').GuideEmbed[]}
 */
export function collectGuideEmbeds(markdown, parsing) {
  // Comments are blanked before the rewrite: expanding a self-closing tag
  // inserts blank lines, which would split an inline `<!-- … -->` around it
  // into separate paragraphs and leave the tag looking live.
  const live = parsing.expandExampleSnippets(
    blankHtmlComments(
      parsing.omitReferenceDefinitions(stripFrontMatter(markdown)),
      parsing.mapOutsideFences,
    ),
  )
  /** @type {import('./example-inventory.js').GuideEmbed[]} */
  const embeds = []
  /** @type {{ text: string; depth: number } | undefined} */
  let heading

  parsing.mapOutsideFences(live, (chunk) => {
    /** @type {{ index: number; apply: () => void }[]} */
    const events = []
    for (const match of chunk.matchAll(ATX_HEADING)) {
      const depth = match[1]?.length ?? 1
      const text = headingText(match[2] ?? '')
      events.push({
        index: match.index,
        apply: () => {
          heading = { text, depth }
        },
      })
    }
    for (const pattern of [
      parsing.EXAMPLE_HOST_OPEN_TAG,
      parsing.EXAMPLE_TAG,
    ]) {
      for (const match of chunk.matchAll(pattern)) {
        const id = match[1] ?? ''
        events.push({
          index: match.index,
          apply: () => {
            embeds.push({
              id,
              heading: heading?.text ?? null,
              headingDepth: heading?.depth ?? null,
              wellFormed: parsing.EXAMPLE_ID.test(id),
            })
          },
        })
      }
    }
    events.sort((left, right) => left.index - right.index)
    for (const event of events) {
      event.apply()
    }
    return chunk
  })

  return embeds
}

/**
 * @param {string} page
 * @param {import('./example-inventory.js').GuideEmbed[]} embeds
 * @param {ReadonlyMap<string, 'headless' | 'themed'>} layers
 * @returns {import('./example-inventory.js').PageInventory}
 */
export function buildPageInventory(page, embeds, layers) {
  /** @type {Map<string, number>} */
  const seen = new Map()
  const examples = embeds.map((embed, index) => {
    seen.set(embed.id, (seen.get(embed.id) ?? 0) + 1)
    const layer = embed.wellFormed ? (layers.get(embed.id) ?? null) : null
    return {
      position: index + 1,
      id: embed.id,
      layer,
      heading: embed.heading,
      headingDepth: embed.headingDepth,
      /** @type {import('./example-inventory.js').UnresolvedReason | null} */
      unresolved: !embed.wellFormed
        ? 'malformed-id'
        : layer === null
          ? 'unknown-id'
          : null,
    }
  })

  const resolved = examples.filter((example) => example.layer !== null)
  const headless = resolved.filter((example) => example.layer === 'headless')
  const themed = resolved.filter((example) => example.layer === 'themed')
  const lead = resolved[0] ?? null

  return {
    page,
    kind:
      themed.length > 0
        ? 'themed-capable'
        : headless.length > 0
          ? 'headless-only'
          : 'no-examples',
    // A guide leads with its first resolved demo; an unresolved embed has no
    // layer to judge, and it is already listed under `unresolved`.
    lead: lead ? { id: lead.id, layer: lead.layer } : null,
    themedFirst: lead?.layer === 'themed',
    counts: {
      embeds: examples.length,
      headless: headless.length,
      themed: themed.length,
      unresolved: examples.length - resolved.length,
    },
    duplicates: [...seen]
      .filter(([, count]) => count > 1)
      .map(([id, count]) => ({ id, count })),
    examples,
  }
}

/**
 * Locale-independent ordering so the report is byte-identical on any machine
 * for an unchanged checkout.
 *
 * @param {string} left
 * @param {string} right
 */
function compareCodeUnits(left, right) {
  return left < right ? -1 : left > right ? 1 : 0
}

/**
 * @param {{
 *   guides: { page: string; markdown: string }[]
 *   catalog: readonly { id: string; layer: 'headless' | 'themed' }[]
 *   parsing: import('./example-inventory.js').DocsExampleParsing
 * }} input
 * @returns {import('./example-inventory.js').ExampleInventory}
 */
export function buildExampleInventory({ guides, catalog, parsing }) {
  const layers = new Map(catalog.map((entry) => [entry.id, entry.layer]))
  const pages = [...guides]
    .sort((left, right) => compareCodeUnits(left.page, right.page))
    .map(({ page, markdown }) =>
      buildPageInventory(page, collectGuideEmbeds(markdown, parsing), layers),
    )

  /** @param {(page: import('./example-inventory.js').PageInventory) => number} pick */
  const sum = (pick) => pages.reduce((total, page) => total + pick(page), 0)

  return {
    pages,
    totals: {
      guides: pages.length,
      themedCapable: pages.filter((page) => page.kind === 'themed-capable')
        .length,
      themedFirst: pages.filter((page) => page.themedFirst).length,
      headlessOnly: pages.filter((page) => page.kind === 'headless-only')
        .length,
      noExamples: pages.filter((page) => page.kind === 'no-examples').length,
      embeds: sum((page) => page.counts.embeds),
      headless: sum((page) => page.counts.headless),
      themed: sum((page) => page.counts.themed),
      unresolved: sum((page) => page.counts.unresolved),
    },
    unresolved: pages.flatMap((page) =>
      page.examples
        .filter((example) => example.unresolved !== null)
        .map((example) => ({
          page: page.page,
          id: example.id,
          position: example.position,
          reason:
            /** @type {import('./example-inventory.js').UnresolvedReason} */ (
              example.unresolved
            ),
        })),
    ),
  }
}

/**
 * Both inputs contain recipe guides only. A legacy headless lead can remain
 * during the migration. Changing its example or newly adding one introduces
 * a headless lead that readers will encounter on this revision.
 *
 * @param {import('./example-inventory.js').PageInventory[]} before
 * @param {import('./example-inventory.js').PageInventory[]} after
 */
export function findIntroducedHeadlessLeads(before, after) {
  const previous = new Map(before.map(({ page, lead }) => [page, lead]))
  return after.flatMap(({ page, lead }) => {
    const oldLead = previous.get(page)
    if (
      lead?.layer !== 'headless' ||
      (oldLead?.layer === 'headless' && oldLead.id === lead.id)
    ) {
      return []
    }
    return [{ page, id: lead.id, layer: lead.layer }]
  })
}

const KIND_LABELS = {
  'themed-capable': 'themed-capable guide',
  'headless-only': 'headless-only utility',
  'no-examples': 'no runnable examples',
}

/**
 * Plain-text report: one block per guide with its ordered embeds, then the
 * totals and any unresolved page/ID pairs.
 *
 * @param {import('./example-inventory.js').ExampleInventory} inventory
 */
export function formatExampleInventory(inventory) {
  const lines = []
  for (const page of inventory.pages) {
    const { counts } = page
    const flags = [KIND_LABELS[page.kind]]
    if (page.themedFirst) flags.push('themed-first')
    if (page.duplicates.length > 0) flags.push('duplicates')
    lines.push(`${page.page} — ${flags.join(', ')}`)
    lines.push(
      `  embeds ${String(counts.embeds)}: headless ${String(counts.headless)}, themed ${String(counts.themed)}, unresolved ${String(counts.unresolved)}`,
    )
    if (page.lead) {
      lines.push(`  lead: ${page.lead.id} [${page.lead.layer}]`)
    }
    for (const example of page.examples) {
      const layer = example.layer ?? `unresolved: ${String(example.unresolved)}`
      const heading = example.heading ?? '(before first heading)'
      lines.push(
        `  ${String(example.position)}. ${example.id} [${layer}] — ${heading}`,
      )
    }
    for (const duplicate of page.duplicates) {
      lines.push(
        `  duplicate: ${duplicate.id} embedded ${String(duplicate.count)} times`,
      )
    }
    lines.push('')
  }

  const { totals } = inventory
  lines.push(
    `Totals: ${String(totals.guides)} guides (${String(totals.themedCapable)} themed-capable, ${String(totals.themedFirst)} themed-first; ${String(totals.headlessOnly)} headless-only; ${String(totals.noExamples)} without examples)`,
  )
  lines.push(
    `Embeds: ${String(totals.embeds)} (headless ${String(totals.headless)}, themed ${String(totals.themed)}, unresolved ${String(totals.unresolved)})`,
  )
  for (const entry of inventory.unresolved) {
    lines.push(
      `Unresolved: ${entry.page} #${String(entry.position)} ${entry.id} (${entry.reason})`,
    )
  }
  return lines.join('\n') + '\n'
}

/**
 * The docs transforms are TypeScript with extensionless imports, so they load
 * through the same Vite module runner the MCP asset bundle uses.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<import('./example-inventory.js').DocsExampleParsing>}
 */
export async function loadDocsExampleParsing(repositoryRoot) {
  const renderer = await createMarkdownRenderer(join(repositoryRoot, 'docs'))
  /** @type {typeof import('../../apps/docs/.vitepress/expand-example-snippets')} */
  const snippets = await importTypeScriptModule(
    repositoryRoot,
    'apps/docs/.vitepress/expand-example-snippets.ts',
  )
  /** @type {typeof import('../../apps/docs/.vitepress/markdown-fences')} */
  const fences = await importTypeScriptModule(
    repositoryRoot,
    'apps/docs/.vitepress/markdown-fences.ts',
  )
  return {
    omitReferenceDefinitions(source) {
      if (!source.includes(']:')) return source
      // Reference definitions produce no block token. Keep the source lines
      // owned by rendered blocks so that multiline titles and lookalikes in
      // prose are distinguished by the same grammar as the guide.
      const env = { path: join(repositoryRoot, 'docs', 'index.md') }
      /** @type {ReturnType<typeof renderer.parse>} */
      const tokens = []
      renderer.block.parse(source, renderer, env, tokens)
      if (!('references' in env)) return source
      const lines = source.split('\n')
      const visible = Array(lines.length).fill('')
      for (const token of tokens) {
        // Lists and blockquotes can contain definitions between child blocks.
        if (
          !token.map ||
          /^(?:bullet_list|ordered_list|list_item|blockquote)_open$/.test(
            token.type,
          )
        )
          continue
        for (let line = token.map[0]; line < token.map[1]; line += 1) {
          visible[line] = lines[line]
        }
      }
      return visible.join('\n')
    },
    expandExampleSnippets: snippets.expandExampleSnippets,
    mapOutsideFences: fences.mapOutsideFences,
    EXAMPLE_TAG: snippets.EXAMPLE_TAG,
    EXAMPLE_HOST_OPEN_TAG: snippets.EXAMPLE_HOST_OPEN_TAG,
    EXAMPLE_ID: snippets.EXAMPLE_ID,
  }
}

/**
 * Accepts `data-table`, `data-table.md`, or `docs/components/data-table.md`.
 *
 * @param {string} filter
 */
function guidePathForFilter(filter) {
  const fileName = filter
    .replace(/^\.?\/?docs\/components\//, '')
    .replace(/\.md$/, '')
  return `${COMPONENT_GUIDES_DIRECTORY}/${fileName}.md`
}

/**
 * @param {{ repositoryRoot: string; pages?: string[] }} options
 * @returns {Promise<import('./example-inventory.js').ExampleInventory>}
 */
export async function readExampleInventory({ repositoryRoot, pages = [] }) {
  const directory = join(repositoryRoot, COMPONENT_GUIDES_DIRECTORY)
  const available = (await readdir(directory))
    .filter(isComponentGuideFile)
    .map((fileName) => `${COMPONENT_GUIDES_DIRECTORY}/${fileName}`)

  let selected = available
  if (pages.length > 0) {
    const wanted = pages.map(guidePathForFilter)
    const unknown = wanted.filter((page) => !available.includes(page))
    if (unknown.length > 0) {
      throw new Error(
        `Not a component guide: ${unknown.join(', ')} (spec pages and docs/reference are not inventoried).`,
      )
    }
    selected = [...new Set(wanted)]
  }

  const guides = await Promise.all(
    selected.map(async (page) => ({
      page,
      markdown: await readFile(join(repositoryRoot, page), 'utf8'),
    })),
  )
  const [catalog, parsing] = await Promise.all([
    loadExampleCatalog(repositoryRoot),
    loadDocsExampleParsing(repositoryRoot),
  ])
  return buildExampleInventory({ guides, catalog, parsing })
}
