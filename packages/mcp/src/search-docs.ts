import * as z from 'zod'

import { detailInputSchema, detailOutputSchema } from './contract.js'
import { readDocsPages } from './docs-corpus.js'
import {
  buildDocsIndex,
  type DocsIndex,
  searchDocsIndex,
} from './docs-index.js'
import { GhostvueToolError } from './errors.js'
import { packageStampSources } from './identity.js'
import { defineTool, type GhostvueTool } from './tool.js'

/** Who a page is written for. */
const audiences = ['consumer', 'contributor', 'all'] as const

/** Sidebar sections with specifications, decision records and guides. */
const contributorSections: ReadonlySet<string> = new Set(['Contribute'])

/** Default and maximum hit count (GHO-17 plan §5.4). */
const defaultLimit = 10
const maxLimit = 25

const hitSchema = z.strictObject({
  title: z.string().describe('Sidebar link text of the page.'),
  link: z.string().describe('Docs site path, e.g. /components/button.'),
  section: z.string().describe('Top-level sidebar section of the page.'),
  score: z
    .number()
    .positive()
    .describe('BM25 relevance, rounded to 3 decimals. Higher is better.'),
  snippet: z
    .string()
    .describe(
      'Plain-text excerpt around the first match, at most 280 characters, with … where text was cut.',
    ),
})

/**
 * Loads the corpus and builds its index at most once per process; the index
 * is a pure function of the bundled bytes. A rejected load is not cached, so
 * a transient read failure does not poison every later call.
 */
function indexLoader(assetsDirectory: URL): () => Promise<DocsIndex> {
  let pending: Promise<DocsIndex> | undefined
  return () => {
    pending ??= readDocsPages(assetsDirectory)
      .then(buildDocsIndex)
      .catch((error: unknown) => {
        pending = undefined
        throw error
      })
    return pending
  }
}

/** Options for {@link createSearchDocsTool}. */
export interface SearchDocsToolOptions {
  /** Directory holding `docs/pages.json`, with a trailing slash. */
  readonly assetsDirectory: URL
}

/**
 * Builds the `search_docs` tool (GHO-17 plan §5.4) over the docs corpus in
 * `assetsDirectory`.
 *
 * Matching is by exact term after lowercasing; there is no stemming or typo
 * tolerance in v1. A component name also matches that component's page. A
 * query whose every token is shorter than two characters matches nothing and
 * returns no hits rather than an error, because it is a valid, non-empty query.
 *
 * Contributor pages are left out unless the call asks for them (compact
 * contract §5), because a specification describes the plan and the page of
 * the component describes what ships.
 */
export function createSearchDocsTool(
  options: SearchDocsToolOptions,
): GhostvueTool {
  const loadIndex = indexLoader(options.assetsDirectory)

  return defineTool({
    name: 'search_docs',
    title: 'Search docs',
    description:
      'Search the GhostVue docs by whole words and get the best pages, each with a snippet. Read a page with get_doc. A component name, such as `DataTable` or `data table`, finds its page.',
    input: {
      query: z
        .string()
        .refine((value) => value.trim() !== '', 'Must not be empty')
        .describe('Words to search for.'),
      detail: detailInputSchema,
      audience: z
        .enum(audiences)
        .optional()
        .describe(
          'Default: consumer. contributor searches specifications, decision records and contributor guides.',
        ),
      limit: z
        .number()
        .int()
        .min(1)
        .max(maxLimit)
        .default(defaultLimit)
        .describe('Maximum hits.'),
      section: z
        .string()
        .min(1)
        .optional()
        .describe('Only this top-level sidebar section, e.g. Components.'),
    },
    output: {
      detail: detailOutputSchema,
      hits: z
        .array(hitSchema)
        .describe('Matching pages, best first. Empty when nothing matches.'),
    },
    handler: async ({ query, detail, limit, section, ...input }) => {
      const index = await loadIndex()
      // Section labels come from the bundle, so they cannot be a static enum
      // in the input schema. An unknown label is still a caller error, and
      // listing the valid labels lets the client correct it in one step.
      if (section !== undefined && !index.sections.includes(section)) {
        throw new GhostvueToolError(
          'INVALID_INPUT',
          `Invalid arguments: section must be one of ${index.sections.join(', ')}.`,
        )
      }

      const audience =
        input.audience ??
        (detail === 'full' ||
        (section !== undefined && contributorSections.has(section))
          ? 'all'
          : 'consumer')
      const hits = searchDocsIndex(index, {
        query,
        limit,
        includes: (page) =>
          (section === undefined || page.section === section) &&
          (audience === 'all' ||
            contributorSections.has(page.section) ===
              (audience === 'contributor')),
      })
      const scope = section === undefined ? '' : ` in ${section}`
      return {
        structuredContent: { detail, hits },
        summary:
          hits.length === 0
            ? `No docs pages match${scope}.`
            : `${String(hits.length)} docs page${hits.length === 1 ? '' : 's'}${scope}, best first: ${hits.map((hit) => hit.link).join(', ')}`,
      }
    },
  })
}

/** `search_docs` over the package's own bundled `dist/assets/docs/pages.json`. */
export const searchDocsTool: GhostvueTool = createSearchDocsTool({
  assetsDirectory: packageStampSources().assetsDirectory,
})
