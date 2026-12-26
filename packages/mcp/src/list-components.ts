import * as z from 'zod'

import { firstSentence } from './compact.js'
import {
  componentPackageSchema,
  componentPackages,
  componentStatuses,
  relatedManifestSchema,
  requireValid,
  type CatalogEntry,
  type ComponentCatalog,
  type ComponentPackage,
  type ManifestFields,
} from './component-catalog.js'
import { detailInputSchema, detailOutputSchema } from './contract.js'
import { cursorKey, decodeCursor, encodeCursor } from './cursor.js'
import { compareCodeUnits, nameKey } from './names.js'
import { defineTool, type GhostvueTool } from './tool.js'

/** Default page size per detail level (compact contract §5). */
const defaultLimits = { compact: 50, full: 200 } as const

type ComponentStatus = (typeof componentStatuses)[number]

/** Default row: one per component name (compact contract §5). */
const componentRowSchema = z.strictObject({
  name: z.string(),
  summary: z.string(),
  packages: z.partialRecord(componentPackageSchema, z.enum(componentStatuses)),
})

/** Row of `detail: "full"`: one per manifest file. */
const manifestRowSchema = z.strictObject({
  name: z.string(),
  package: componentPackageSchema,
  family: z.string(),
  manifestPath: z.string(),
  relatedManifest: relatedManifestSchema.optional(),
  status: z.enum(componentStatuses),
  manifestSchemaVersion: z
    .string()
    .describe('The component manifest’s own schemaVersion.'),
  description: z.string(),
  exampleIds: z.array(z.string()),
  spec: z
    .strictObject({ path: z.string(), status: z.string() })
    .optional()
    .describe('Approved specification reference; omitted when absent.'),
})

type ComponentRow = z.output<typeof componentRowSchema>

/** What a caller filters by. */
interface Filters {
  readonly package: ComponentPackage | 'all'
  readonly statuses: ReadonlySet<ComponentStatus> | undefined
  readonly query: string | undefined
}

/** A component with the text a query is matched against. */
interface Component {
  readonly row: ComponentRow
  readonly text: string
}

/** Every component that a package exports, with its manifests joined. */
function componentsOf(
  catalog: ComponentCatalog,
  pkg: Filters['package'],
): Component[] {
  // A row names both packages, so a component of the requested package also
  // needs its manifest in the other one. Any other manifest there may be
  // corrupt without failing the listing.
  const requested =
    pkg === 'all'
      ? undefined
      : new Set([...catalog.exports[pkg].names].map(nameKey))
  const byName = new Map<string, Map<ComponentPackage, ManifestFields>>()
  for (const entry of catalog.entries) {
    if (
      requested !== undefined &&
      entry.package !== pkg &&
      !requested.has(nameKey(entry.family))
    ) {
      continue
    }
    const fields = requireValid(entry)
    const manifests =
      byName.get(fields.name) ?? new Map<ComponentPackage, ManifestFields>()
    byName.set(fields.name, manifests.set(entry.package, fields))
  }

  const components: Component[] = []
  for (const [name, manifests] of byName) {
    const packages: ComponentRow['packages'] = {}
    const described: ManifestFields[] = []
    for (const owner of componentPackages) {
      // Many themed parts are the headless part under the same name, so the
      // headless manifest is also theirs.
      const fields = manifests.get(owner) ?? manifests.get('@ghostvue/vue')
      if (fields === undefined || !catalog.exports[owner].names.has(name)) {
        continue
      }
      packages[owner] = fields.status
      if (pkg === 'all' || pkg === owner) described.push(fields)
    }
    const [first] = described
    if (first === undefined) continue
    components.push({
      row: {
        name,
        summary: first.summary ?? firstSentence(first.description),
        packages,
      },
      text: described
        .flatMap((fields) => [fields.summary ?? '', fields.description])
        .join('\n')
        .toLowerCase(),
    })
  }
  return components
}

/** Words of a query: `fileUpload`, `file-upload` and `GhostFileUpload` agree. */
function wordsOf(query: string): string[] {
  return query
    .replace(/(?<=[a-z0-9])(?=[A-Z])/gu, ' ')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word, index) => word !== '' && !(index === 0 && word === 'ghost'))
}

/**
 * How well a component answers a query, best first, or `undefined` for no
 * match: exact name, start of the name, part of it, then every word in the
 * text.
 */
function rankOf(
  { row, text }: Component,
  key: string,
  words: readonly string[],
): number | undefined {
  if (key !== '') {
    const name = nameKey(row.name)
    if (name === key) return 0
    if (name.startsWith(key)) return 1
    if (name.includes(key)) return 2
  }
  return words.every((word) => text.includes(word)) ? 3 : undefined
}

/** The default answer: components in order of relevance, then by name. */
function searchComponents(
  catalog: ComponentCatalog,
  filters: Filters,
): ComponentRow[] {
  const query = filters.query ?? ''
  const key = nameKey(query)
  const words = wordsOf(query)
  const inScope =
    filters.package === 'all' ? componentPackages : [filters.package]

  return componentsOf(catalog, filters.package)
    .flatMap((component) => {
      const { packages } = component.row
      const hasStatus =
        filters.statuses === undefined ||
        inScope.some((pkg) => {
          const status = packages[pkg]
          return status !== undefined && filters.statuses?.has(status)
        })
      const rank = hasStatus ? rankOf(component, key, words) : undefined
      return rank === undefined ? [] : [{ row: component.row, rank }]
    })
    .sort(
      (left, right) =>
        left.rank - right.rank ||
        compareCodeUnits(left.row.name, right.row.name),
    )
    .map(({ row }) => row)
}

/** The `1.0.0` answer: one row per manifest, in catalog order. */
function listManifests(
  catalog: ComponentCatalog,
  filters: Filters,
): z.output<typeof manifestRowSchema>[] {
  const needle = filters.query?.toLowerCase()
  return (
    catalog.entries
      .filter(
        (entry) =>
          filters.package === 'all' || entry.package === filters.package,
      )
      // Filtering by query needs every row's name and description, so a
      // corrupt manifest in scope fails the whole listing (§10).
      .map((entry) => ({ entry, fields: requireValid(entry) }))
      .filter(
        ({ fields }) =>
          (filters.statuses === undefined ||
            filters.statuses.has(fields.status)) &&
          (needle === undefined ||
            fields.name.toLowerCase().includes(needle) ||
            fields.description.toLowerCase().includes(needle)),
      )
      .map(({ entry, fields }) => manifestRow(entry, fields))
  )
}

function manifestRow(
  entry: CatalogEntry,
  fields: ManifestFields,
): z.output<typeof manifestRowSchema> {
  return {
    name: fields.name,
    package: entry.package,
    family: entry.family,
    manifestPath: entry.manifestPath,
    ...(entry.relatedManifest && { relatedManifest: entry.relatedManifest }),
    status: fields.status,
    manifestSchemaVersion: fields.schemaVersion,
    description: fields.description,
    exampleIds: fields.examples,
    ...(fields.spec && {
      spec: { path: fields.spec.path, status: fields.spec.status },
    }),
  }
}

/**
 * Builds `list_components` (compact contract §5, GHO-17 plan §5.1).
 *
 * The default answer has one short row per component name and says which
 * packages export it, so a component that only `@ghostvue/vue` has is listed
 * too. `detail: "full"` is the `1.0.0` answer with one row per manifest.
 */
export function createListComponentsTool(
  loadCatalog: () => Promise<ComponentCatalog>,
): GhostvueTool {
  return defineTool({
    name: 'list_components',
    title: 'List components',
    description:
      'Find GhostVue components by name or purpose. Read one with get_component.',
    input: {
      package: z.enum([...componentPackages, 'all']).default('all'),
      status: z
        .array(z.enum(componentStatuses))
        .min(1)
        .optional()
        .describe('Default: all.'),
      query: z
        .string()
        .optional()
        .describe('Name or words, e.g. file upload. Best match first.'),
      detail: detailInputSchema,
      limit: z
        .int()
        .min(1)
        .max(500)
        .optional()
        .describe(
          `Default ${String(defaultLimits.compact)}, full ${String(defaultLimits.full)}.`,
        ),
      cursor: z
        .string()
        .min(1)
        .optional()
        .describe('nextCursor of the previous page.'),
    },
    output: {
      detail: detailOutputSchema,
      items: z.array(z.union([componentRowSchema, manifestRowSchema])),
      nextCursor: z.string().nullable().optional(),
      totalApprox: z.int().min(0).describe('Matches on all pages.'),
    },
    handler: async (input, context) => {
      const { detail } = input
      const catalog = await loadCatalog()
      const filters: Filters = {
        package: input.package,
        statuses:
          input.status === undefined ? undefined : new Set(input.status),
        query: input.query,
      }
      const matches =
        detail === 'compact'
          ? searchComponents(catalog, filters)
          : listManifests(catalog, filters)

      const key = cursorKey(
        [
          detail,
          filters.package,
          filters.statuses === undefined ? null : [...filters.statuses].sort(),
          filters.query ?? null,
        ],
        context.stamp.assetBundleId,
      )
      const offset =
        input.cursor === undefined
          ? 0
          : decodeCursor(input.cursor, {
              key,
              total: matches.length,
              origin:
                'a list_components call with the same package, status, query, and detail',
            })
      const items = matches.slice(
        offset,
        offset + (input.limit ?? defaultLimits[detail]),
      )
      const end = offset + items.length
      const nextCursor = end < matches.length ? encodeCursor(end, key) : null

      return {
        structuredContent: {
          detail,
          items,
          // `1.0.0` says null on the last page.
          ...(nextCursor === null && detail === 'compact'
            ? {}
            : { nextCursor }),
          totalApprox: matches.length,
        },
      }
    },
  })
}
