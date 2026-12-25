import * as z from 'zod'

import { jsonBytes } from './compact.js'
import { toolContractSchemaVersion } from './contract.js'
import { cursorKey, decodeCursor, encodeCursor } from './cursor.js'
import { readDocsPages } from './docs-corpus.js'
import { type DocsPage } from './docs-index.js'
import {
  type DocsContent,
  findSection,
  listHeadings,
  parseDocsPage,
  readUnits,
} from './docs-page.js'
import { GhostvueToolError } from './errors.js'
import { loadExampleSources } from './get-examples.js'
import { packageStampSources } from './identity.js'
import { closestNames, nameKey } from './names.js'
import { defineTool, type GhostvueTool } from './tool.js'

/** Size limit of one answer (compact contract §7). */
const answerBytes = 8192

/** Part of an answer its heading list may take before it gets shallower. */
const headingListBytes = 2048

const siteOrigin = 'https://ghostvue.dev'

/**
 * Splits a link into a corpus page link and an anchor. Search hits return the
 * plain form; a link copied from the docs site or a Markdown file works too.
 */
function parseLink(link: string): { page: string; anchor: string } {
  const path = link.startsWith(siteOrigin)
    ? link.slice(siteOrigin.length)
    : link
  const hash = path.indexOf('#')
  const page = (hash === -1 ? path : path.slice(0, hash))
    .replace(/\.(?:md|html)$/u, '')
    .replace(/^\/*/u, '/')
  return { page, anchor: hash === -1 ? '' : path.slice(hash + 1) }
}

/** Bundled pages by link, parsed when they are first read. */
interface DocsReader {
  readonly links: readonly string[]
  readonly find: (link: string) => DocsPage | undefined
  readonly parse: (page: DocsPage) => DocsContent
}

async function createReader(assetsDirectory: URL): Promise<DocsReader> {
  const [pages, exampleId] = await Promise.all([
    readDocsPages(assetsDirectory),
    loadExampleSources(assetsDirectory),
  ])
  const byLink = new Map(pages.map((page) => [page.link, page]))
  const parsed = new Map<DocsPage, DocsContent>()
  return {
    links: [...byLink.keys()],
    find: (link) =>
      // A directory page keeps its slash (`/components/`), others have none.
      byLink.get(link) ??
      byLink.get(link.replace(/\/$/u, '')) ??
      byLink.get(`${link}/`),
    parse: (page) => {
      const known = parsed.get(page) ?? parseDocsPage(page.body, exampleId)
      parsed.set(page, known)
      return known
    },
  }
}

/** The last part of a link, which names the page. */
function pageKey(link: string): string {
  return nameKey(link.replace(/\/$/u, '').replace(/^.*\//u, ''))
}

/** Options for {@link createGetDocTool}. */
export interface GetDocToolOptions {
  /** Directory holding `docs/pages.json`, with a trailing slash. */
  readonly assetsDirectory: URL
}

/**
 * Builds the `get_doc` tool (compact contract §5) over the docs pages in
 * `assetsDirectory`.
 *
 * A link without an anchor returns the page's headings and its start. A link
 * with one returns that section alone. Longer content continues with `cursor`.
 * Content is cut between blocks, never inside a code block. An example that
 * `get_examples` serves is named instead of repeated.
 */
export function createGetDocTool(options: GetDocToolOptions): GhostvueTool {
  let pending: Promise<DocsReader> | undefined
  const loadReader = () => {
    pending ??= createReader(options.assetsDirectory).catch(
      (error: unknown) => {
        // A transient read failure must not poison every later call.
        pending = undefined
        throw error
      },
    )
    return pending
  }

  return defineTool({
    name: 'get_doc',
    title: 'Get doc',
    description:
      'Read one docs page or section as Markdown, by the link search_docs returned. Add an #anchor from `headings` to read only that section.',
    input: {
      link: z
        .string()
        .min(1)
        .describe(
          'Docs link, e.g. /components/select or /themes/tokens#usage.',
        ),
      cursor: z
        .string()
        .min(1)
        .optional()
        .describe('nextCursor of the previous part.'),
    },
    output: {
      link: z.string().describe('Link that returns this content again.'),
      title: z.string(),
      section: z.string().describe('Top-level sidebar section.'),
      headings: z
        .array(z.string())
        .optional()
        .describe(
          'Sections as "## Text {#anchor}", without the deepest levels on a long page.',
        ),
      content: z.string().describe('Markdown.'),
      nextCursor: z
        .string()
        .optional()
        .describe('Pass as cursor for the next part; absent on the last.'),
    },
    handler: async ({ link, cursor }, context) => {
      const reader = await loadReader()
      const { page: pageLink, anchor } = parseLink(link)
      const page = reader.find(pageLink)
      if (page === undefined) {
        throw new GhostvueToolError(
          'NOT_FOUND',
          `No docs page ${shorten(pageLink)}.`,
          {
            suggestions: closestNames(pageLink, reader.links, { key: pageKey }),
          },
        )
      }

      const whole = reader.parse(page)
      const content = anchor === '' ? whole : findSection(whole, anchor)
      if (content === undefined) {
        const anchors = whole.headings.map((heading) => heading.anchor)
        throw new GhostvueToolError(
          'NOT_FOUND',
          `No section #${shorten(anchor)} on ${page.link}.`,
          {
            suggestions: closestNames(anchor, anchors).map(
              (close) => `${page.link}#${close}`,
            ),
          },
        )
      }

      const ownLink = anchor === '' ? page.link : `${page.link}#${anchor}`
      const key = cursorKey(ownLink, context.stamp.assetBundleId)
      const start =
        cursor === undefined
          ? 0
          : decodeCursor(cursor, {
              key,
              total: content.units.length,
              origin: 'a get_doc call with the same link',
            })

      const later = { link: ownLink, title: page.title, section: page.section }
      const below = content.headings.filter(({ level }) => level > 1)
      const first = {
        ...later,
        ...(start === 0 && below.length > 0
          ? { headings: listHeadings(below, headingListBytes) }
          : {}),
      }
      /** Bytes left for the content string of an answer with `fields`. */
      const roomIn = (fields: object) =>
        answerBytes -
        jsonBytes({
          schemaVersion: toolContractSchemaVersion,
          ghostvue: context.stamp,
          ...fields,
          content: '',
          nextCursor: encodeCursor(content.units.length, key),
        }) +
        jsonBytes('')
      const { text, next } = readUnits(content.units, start, {
        room: roomIn(first),
        emptyRoom: roomIn(later),
      })

      // A section answered in one part already shows its own headings.
      const fields = anchor !== '' && next === undefined ? later : first
      return {
        structuredContent: {
          ...fields,
          content: text,
          ...(next === undefined
            ? {}
            : { nextCursor: encodeCursor(next, key) }),
        },
        summary: `${page.title} (${ownLink})${next === undefined ? '' : ', continued with nextCursor'}.`,
      }
    },
  })
}

/** Client text repeated in an error, which has a size limit of its own. */
function shorten(text: string): string {
  return text.length > 100 ? `${text.slice(0, 100)}…` : text
}

/** `get_doc` over the package's own bundled `dist/assets/docs/pages.json`. */
export const getDocTool: GhostvueTool = createGetDocTool({
  assetsDirectory: packageStampSources().assetsDirectory,
})
