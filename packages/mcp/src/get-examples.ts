import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

import * as z from 'zod'

import { firstSentence, jsonBytes } from './compact.js'
import {
  detailInputSchema,
  detailOutputSchema,
  toolContractSchemaVersion,
} from './contract.js'
import { GhostvueToolError } from './errors.js'
import { packageStampSources } from './identity.js'
import { nameKey } from './names.js'
import { defineTool, type GhostvueTool } from './tool.js'

/**
 * Bundled example catalog (GHO-17 plan §4): `examples/registry.ts` metadata as
 * `{ "examples": [{ id, title, description, layer, sourcePath }] }`, written
 * by the asset bundler in registry order.
 */
export const exampleCatalogFile = 'examples/catalog.json'

/**
 * Bundled copies of `examples/<id>.vue`. The bundler guarantees one source
 * per catalog id and one catalog id per source.
 */
const exampleSourcesDirectory = 'examples/sources/'

/** Default and maximum page size (GHO-17 plan §5.3). */
const defaultLimit = 50
const maxLimit = 100

/**
 * Size limit of a compact component list (compact contract §7). A component
 * with many examples continues on the next page instead of exceeding it.
 */
const componentPageBytes = 4096

const exampleLayerSchema = z.enum(['headless', 'themed'])

/**
 * Catalog ids become file paths under `examples/sources/`, so every segment
 * must start with a letter or digit. That rules out `..`, empty segments, and
 * absolute paths even if a corrupted bundle carried them. Client input is
 * never turned into a path: ids are only looked up in the parsed catalog.
 */
const bundledIdPattern = /^[A-Za-z0-9][\w.-]*(?:\/[A-Za-z0-9][\w.-]*)+$/

/**
 * Shape the tool relies on in the bundled catalog. Loose objects let the
 * bundler add fields later without breaking older servers.
 */
const catalogFileSchema = z.looseObject({
  examples: z.array(
    z.looseObject({
      id: z.string().regex(bundledIdPattern),
      title: z.string(),
      description: z.string(),
      layer: exampleLayerSchema,
      sourcePath: z.string(),
    }),
  ),
})

type CatalogExample = z.output<typeof catalogFileSchema>['examples'][number]

const exampleEntrySchema = z.strictObject({
  id: z.string().describe('Example id, e.g. button/basic.'),
  title: z.string(),
  description: z.string(),
  layer: exampleLayerSchema,
  sourcePath: z
    .string()
    .optional()
    .describe('Repository path, examples/<id>.vue. Only with detail "full".'),
  source: z.string().optional().describe('The exact .vue file.'),
})

/**
 * Loads and checks the catalog at most once per process. A rejected load is
 * not cached, so a transient read failure does not poison every later call.
 */
function catalogLoader(
  assetsDirectory: URL,
): () => Promise<readonly CatalogExample[]> {
  let pending: Promise<readonly CatalogExample[]> | undefined
  return () => {
    pending ??= readCatalog(new URL(exampleCatalogFile, assetsDirectory)).catch(
      (error: unknown) => {
        pending = undefined
        throw error
      },
    )
    return pending
  }
}

async function readCatalog(file: URL): Promise<readonly CatalogExample[]> {
  // A missing or unreadable file propagates as a plain error, which the tool
  // wrapper logs in full and reports as a sanitized INTERNAL error.
  const json: unknown = JSON.parse(await readFile(file, 'utf8'))
  const parsed = catalogFileSchema.safeParse(json)
  // Bundled JSON that fails its shape is a release bug (§10). Messages reach
  // the client, so they name the bundled file, never a host path.
  if (!parsed.success) {
    throw invalidCatalog(z.prettifyError(parsed.error))
  }
  const seen = new Set<string>()
  for (const example of parsed.data.examples) {
    if (seen.has(example.id)) {
      throw invalidCatalog(`example ${example.id} is listed more than once.`)
    }
    seen.add(example.id)
    // `sourcePath` is the §3.3 identity clients see; it must name the same
    // file the server reads, or a client would be told the wrong path.
    if (example.sourcePath !== sourcePathOf(example.id)) {
      throw invalidCatalog(
        `example ${example.id} has sourcePath ${example.sourcePath}, expected ${sourcePathOf(example.id)}.`,
      )
    }
  }
  return parsed.data.examples
}

function invalidCatalog(detail: string): GhostvueToolError {
  return new GhostvueToolError(
    'MANIFEST_INVALID',
    `Bundled ${exampleCatalogFile} does not match the example catalog shape: ${detail}`,
  )
}

/** §3.3: the repository path an example id names. */
function sourcePathOf(id: string): string {
  return `examples/${id}.vue`
}

/**
 * Cursors are opaque to clients (§5.3, "like `list_components`") but carry
 * an offset plus a fingerprint of the filters and bundle that produced them.
 * A cursor replayed with other filters, or against another bundle, would
 * silently skip or repeat rows, so it is rejected as `INVALID_INPUT` instead.
 * `includeSource` and `limit` are not part of the fingerprint: changing them
 * between pages does not change which rows exist or their order.
 */
const cursorSchema = z.strictObject({
  offset: z.int().min(1),
  key: z.string(),
})

function cursorKey(filters: unknown, assetBundleId: string): string {
  return createHash('sha256')
    .update(JSON.stringify([assetBundleId, filters]))
    .digest('base64url')
    .slice(0, 22)
}

function encodeCursor(offset: number, key: string): string {
  return Buffer.from(JSON.stringify({ offset, key }), 'utf8').toString(
    'base64url',
  )
}

function decodeCursor(cursor: string, key: string, total: number): number {
  const reject = (): never => {
    throw new GhostvueToolError(
      'INVALID_INPUT',
      'Invalid arguments: cursor: not a nextCursor from a get_examples call with the same id, component, and layer against this server. Omit cursor to start from the first page.',
    )
  }
  let json: unknown
  try {
    json = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
  } catch {
    return reject()
  }
  const parsed = cursorSchema.safeParse(json)
  if (!parsed.success || parsed.data.key !== key) return reject()
  if (parsed.data.offset >= total) return reject()
  return parsed.data.offset
}

/** Options for {@link createGetExamplesTool}. */
export interface GetExamplesToolOptions {
  /** Directory holding `examples/catalog.json`, with a trailing slash. */
  readonly assetsDirectory: URL
}

/**
 * How many of `entries` a compact component page holds: as many as stay
 * within {@link componentPageBytes}, and at least one.
 */
function countThatFit(
  entries: readonly unknown[],
  emptyPageBytes: number,
): number {
  let bytes = emptyPageBytes
  let count = 0
  for (const entry of entries) {
    // Plus one for the comma between two entries.
    bytes += jsonBytes(entry) + 1
    if (count > 0 && bytes > componentPageBytes) break
    count += 1
  }
  return count
}

/**
 * Builds the `get_examples` tool (compact contract §5, GHO-17 plan §5.3) over
 * the example catalog and sources in `assetsDirectory`.
 *
 * Query modes:
 * - `id`: the one example with that id and its exact source, or `NOT_FOUND`.
 * - `component`: metadata of every example of the component, in catalog order.
 *   `GhostSelect`, `ghost-select`, and `select` are the same component. No
 *   match is an empty page, not an error.
 * - neither: a metadata-only catalog page; `source` is never included, so a
 *   client cannot pull every `.vue` file in one call.
 *
 * `includeSource` overrides the default for `id` and `component`.
 * `detail: "full"` is the `1.0.0` answer, which has source for both and adds
 * `sourcePath`. `id` and `component` are mutually exclusive. `layer` filters
 * every mode. Results are paged with `limit` and `cursor` / `nextCursor`.
 * Example SFCs are read as text and never executed.
 */
export function createGetExamplesTool(
  options: GetExamplesToolOptions,
): GhostvueTool {
  const { assetsDirectory } = options
  const loadCatalog = catalogLoader(assetsDirectory)

  async function readSource(id: string): Promise<string> {
    // The id passed the bundled-id pattern, so this URL stays inside the
    // sources directory.
    return readFile(
      new URL(`${exampleSourcesDirectory}${id}.vue`, assetsDirectory),
      'utf8',
    )
  }

  return defineTool({
    name: 'get_examples',
    title: 'Get examples',
    description:
      'Find and read runnable GhostVue examples. Pass `component` to list its examples as metadata, then `id` to read one with its .vue source. With neither, page through the whole catalog.',
    input: {
      id: z
        .string()
        .min(1)
        .optional()
        .describe('One example with its source, e.g. button/basic.'),
      component: z
        .string()
        // The bare name only: `button/` or a full id would otherwise silently
        // match nothing.
        .regex(
          /^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/,
          'Must be a component name, e.g. GhostButton or button',
        )
        .optional()
        .describe('Component to list, e.g. GhostButton or button.'),
      detail: detailInputSchema,
      layer: exampleLayerSchema
        .optional()
        .describe('Only this layer. Default: both.'),
      includeSource: z
        .boolean()
        .optional()
        .describe(
          'Default: true for id, false for component. The catalog never has source.',
        ),
      limit: z
        .number()
        .int()
        .min(1)
        .max(maxLimit)
        .optional()
        .describe(
          `Examples per page. Default ${String(defaultLimit)}, or about 4 KB for a component.`,
        ),
      cursor: z
        .string()
        .min(1)
        .optional()
        .describe('nextCursor of the previous page.'),
    },
    output: {
      detail: detailOutputSchema,
      examples: z.array(exampleEntrySchema),
      nextCursor: z
        .string()
        .nullable()
        .optional()
        .describe('Pass as cursor for the next page; absent on the last.'),
    },
    handler: async (input, context) => {
      const { id, component, detail, layer } = input
      if (id !== undefined && component !== undefined) {
        throw new GhostvueToolError(
          'INVALID_INPUT',
          'Invalid arguments: pass either id or component, not both.',
        )
      }

      const compact = detail === 'compact'
      const componentKey =
        component === undefined ? undefined : nameKey(component)

      const catalog = await loadCatalog()
      let matches: readonly CatalogExample[]
      if (id !== undefined) {
        const example = catalog.find((entry) => entry.id === id)
        if (example === undefined) {
          throw new GhostvueToolError('NOT_FOUND', `No example with id ${id}.`)
        }
        // A layer filter on an exact id is an assertion about that example,
        // so a mismatch is reported like an unknown id rather than as an
        // empty page the client could mistake for success (as get_tokens
        // does for `name` + `tier`).
        if (layer !== undefined && example.layer !== layer) {
          throw new GhostvueToolError(
            'NOT_FOUND',
            `No ${layer} example with id ${id}; it is a ${example.layer} example.`,
          )
        }
        matches = [example]
      } else {
        matches = catalog.filter(
          (entry) =>
            (componentKey === undefined ||
              nameKey(entry.id.slice(0, entry.id.indexOf('/'))) ===
                componentKey) &&
            (layer === undefined || entry.layer === layer),
        )
      }

      const key = cursorKey(
        [id ?? null, componentKey ?? null, layer ?? null],
        context.stamp.assetBundleId,
      )
      const offset =
        input.cursor === undefined
          ? 0
          : decodeCursor(input.cursor, key, matches.length)
      // M2: source is fetched by id or component only; catalog pages stay
      // small whatever includeSource says.
      const withSource =
        (id !== undefined || component !== undefined) &&
        (input.includeSource ?? (id !== undefined || !compact))

      const rows = matches
        .slice(offset, offset + (input.limit ?? defaultLimit))
        .map((example) => ({
          id: example.id,
          title: example.title,
          description: compact
            ? firstSentence(example.description)
            : example.description,
          layer: example.layer,
          ...(compact ? {} : { sourcePath: example.sourcePath }),
        }))
      const pageLength =
        compact &&
        component !== undefined &&
        !withSource &&
        input.limit === undefined
          ? countThatFit(
              rows,
              jsonBytes({
                schemaVersion: toolContractSchemaVersion,
                ghostvue: context.stamp,
                detail,
                examples: [],
                nextCursor: encodeCursor(matches.length, key),
              }),
            )
          : rows.length
      const end = offset + pageLength
      const nextCursor = end < matches.length ? encodeCursor(end, key) : null

      // At most `maxLimit` small text files per call; reading them fresh
      // keeps memory flat instead of caching every source for the process.
      const examples = await Promise.all(
        rows
          .slice(0, pageLength)
          .map(async (row) =>
            withSource ? { ...row, source: await readSource(row.id) } : row,
          ),
      )

      const scope =
        id !== undefined
          ? `example ${id}`
          : component !== undefined
            ? `examples for ${component}`
            : 'catalog examples (metadata only)'
      return {
        structuredContent: {
          detail,
          examples,
          ...(compact && nextCursor === null ? {} : { nextCursor }),
        },
        summary: `${String(pageLength)} of ${String(matches.length)} ${scope}${withSource ? ' with source' : ''}.`,
      }
    },
  })
}

/** `get_examples` over the package's own bundled `dist/assets/examples/`. */
export const getExamplesTool: GhostvueTool = createGetExamplesTool({
  assetsDirectory: packageStampSources().assetsDirectory,
})
