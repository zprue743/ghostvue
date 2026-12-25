import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'

import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js'
import * as z from 'zod'

import { GhostvueToolError } from './errors.js'
import { manifestSchemaFile } from './identity.js'
import { defineTool, type GhostvueTool } from './tool.js'

/**
 * Packages that ship component manifests (GHO-17 plan §3.2). The order is the
 * listing order inside a family: headless before its themed wrapper.
 */
export const componentPackages = ['@ghostvue/vue', '@ghostvue/themes'] as const

/** One of {@link componentPackages}. */
export type ComponentPackage = (typeof componentPackages)[number]

/**
 * Manifest `status` values. Mirrors the `status` enum in the bundled
 * `manifest.schema.json`; `components.test.ts` fails if the two drift.
 */
export const componentStatuses = [
  'experimental',
  'beta',
  'stable',
  'deprecated',
] as const

/** Bundle directory per package: `manifests/<directory>/<family>.manifest.json`. */
const manifestDirectories = {
  '@ghostvue/vue': 'vue',
  '@ghostvue/themes': 'themes',
} as const satisfies Record<ComponentPackage, string>

const manifestSuffix = '.manifest.json'

/**
 * Bundled public export list (`componentExportsSchema`), written by the asset
 * bundler from the same registry barrels that generate both package entries.
 */
export const componentExportsFile = 'component-exports.json'

const componentPackageSchema = z.enum(componentPackages)

/** The paired manifest in the other package (§3.2 `relatedManifest`). */
const relatedManifestSchema = z.strictObject({
  package: componentPackageSchema,
  family: z.string().min(1),
  manifestPath: z.string().min(1),
})

/**
 * Fields the tools read from a manifest. It only runs after the manifest
 * passed the bundled JSON Schema, so it narrows types rather than enforcing
 * the contract; the loose object keeps every other manifest field for
 * `get_component`.
 */
const manifestFieldsSchema = z.looseObject({
  schemaVersion: z.string(),
  name: z.string(),
  package: componentPackageSchema,
  status: z.enum(componentStatuses),
  description: z.string(),
  examples: z.array(z.string()),
  spec: z.looseObject({ path: z.string(), status: z.string() }).optional(),
})

type ManifestFields = z.output<typeof manifestFieldsSchema>
type RelatedManifest = z.output<typeof relatedManifestSchema>

const packageExportsSchema = z.strictObject({
  importPaths: z.array(z.string().min(1)).min(1),
  exports: z.array(z.string().min(1)),
})

/**
 * Shape of {@link componentExportsFile}: per package, the import specifiers
 * that expose its components and the value names it publicly exports.
 */
const componentExportsSchema = z.strictObject({
  '@ghostvue/vue': packageExportsSchema,
  '@ghostvue/themes': packageExportsSchema,
})

/** One package's public exports, as the catalog uses them. */
interface PackageExports {
  readonly importPaths: readonly string[]
  readonly names: ReadonlySet<string>
}

/** One bundled manifest file and what the server learned loading it. */
interface CatalogEntry {
  readonly family: string
  readonly package: ComponentPackage
  readonly manifestPath: string
  readonly relatedManifest: RelatedManifest | undefined
  /**
   * Manifest `name` when the file is JSON with a string `name`, even if the
   * rest is invalid, so a lookup can report `MANIFEST_INVALID` instead of
   * `NOT_FOUND` for a corrupt file.
   */
  readonly name: string | undefined
  /** The validated manifest, or why it was rejected. */
  readonly manifest:
    | { readonly valid: true; readonly fields: ManifestFields }
    | { readonly valid: false; readonly problem: string }
}

/** Every bundled manifest in listing order: family, then package order. */
interface ComponentCatalog {
  readonly entries: readonly CatalogEntry[]
  readonly exports: Readonly<Record<ComponentPackage, PackageExports>>
}

function manifestPathFor(pkg: ComponentPackage, family: string): string {
  return `manifests/${manifestDirectories[pkg]}/${family}${manifestSuffix}`
}

function otherPackage(pkg: ComponentPackage): ComponentPackage {
  return pkg === '@ghostvue/vue' ? '@ghostvue/themes' : '@ghostvue/vue'
}

async function readFamilies(
  assetsDirectory: URL,
  pkg: ComponentPackage,
): Promise<string[]> {
  const names = await readdir(
    new URL(`manifests/${manifestDirectories[pkg]}/`, assetsDirectory),
  )
  return names
    .filter((name) => name.endsWith(manifestSuffix))
    .map((name) => name.slice(0, -manifestSuffix.length))
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch {
    return { ok: false }
  }
}

/**
 * Loads and validates every bundled manifest.
 *
 * Validation happens here, in the serving process, rather than trusting the
 * build: the plan (§5.2) requires the manifest to pass the bundled
 * `manifest.schema.json` with the same Ajv 2020 build and options CI uses
 * (`scripts/lib/component-manifests.js`), so a corrupt or hand-edited install
 * surfaces as `MANIFEST_INVALID` instead of being served. A failing manifest
 * is recorded per entry so one bad file does not hide the others from
 * `get_component`.
 *
 * Missing directories or an unreadable schema are not manifest problems:
 * they reject, and the tool reports a sanitized `INTERNAL` error.
 */
async function loadComponentCatalog(
  assetsDirectory: URL,
): Promise<ComponentCatalog> {
  const schemaText = await readFile(
    new URL(manifestSchemaFile, assetsDirectory),
    'utf8',
  )
  const ajv = new Ajv2020({ allErrors: true, strict: true })
  // The bundled schema is a JSON Schema document, so `JSON.parse`'s `any` is
  // narrowed to an object here before Ajv compiles it.
  const schema = z.looseObject({}).parse(JSON.parse(schemaText))
  const validate = ajv.compile(schema)

  // A missing or malformed export list is a broken install, not a manifest
  // problem, so it rejects like the schema does.
  const exportsFile = componentExportsSchema.parse(
    JSON.parse(
      await readFile(new URL(componentExportsFile, assetsDirectory), 'utf8'),
    ),
  )
  const exports = {
    '@ghostvue/vue': {
      importPaths: exportsFile['@ghostvue/vue'].importPaths,
      names: new Set(exportsFile['@ghostvue/vue'].exports),
    },
    '@ghostvue/themes': {
      importPaths: exportsFile['@ghostvue/themes'].importPaths,
      names: new Set(exportsFile['@ghostvue/themes'].exports),
    },
  } satisfies Record<ComponentPackage, PackageExports>

  const familiesByPackage = new Map<ComponentPackage, Set<string>>()
  for (const pkg of componentPackages) {
    familiesByPackage.set(
      pkg,
      new Set(await readFamilies(assetsDirectory, pkg)),
    )
  }

  const entries: CatalogEntry[] = []
  for (const pkg of componentPackages) {
    const related = otherPackage(pkg)
    for (const family of familiesByPackage.get(pkg) ?? []) {
      const manifestPath = manifestPathFor(pkg, family)
      const text = await readFile(
        new URL(manifestPath, assetsDirectory),
        'utf8',
      )
      const parsed = parseJson(text)
      const name =
        parsed.ok &&
        typeof parsed.value === 'object' &&
        parsed.value !== null &&
        typeof Reflect.get(parsed.value, 'name') === 'string'
          ? String(Reflect.get(parsed.value, 'name'))
          : undefined

      entries.push({
        family,
        package: pkg,
        manifestPath,
        // §3.2: a themed wrapper and its headless component share the
        // filename stem (`family`), so pairing is by family, not by name.
        relatedManifest: familiesByPackage.get(related)?.has(family)
          ? {
              package: related,
              family,
              manifestPath: manifestPathFor(related, family),
            }
          : undefined,
        name,
        manifest: checkManifest(parsed, pkg, manifestPath, validate, ajv),
      })
    }
  }

  markDuplicateNames(entries)
  entries.sort(
    (a, b) =>
      compareCodeUnits(a.family, b.family) ||
      componentPackages.indexOf(a.package) -
        componentPackages.indexOf(b.package),
  )
  return { entries, exports }
}

function checkManifest(
  parsed: { ok: true; value: unknown } | { ok: false },
  pkg: ComponentPackage,
  manifestPath: string,
  validate: ValidateFunction,
  ajv: Ajv2020,
): CatalogEntry['manifest'] {
  const invalid = (reason: string) => ({
    valid: false as const,
    problem: `Bundled manifest ${manifestPath} ${reason}`,
  })
  if (!parsed.ok) return invalid('is not valid JSON.')
  if (!validate(parsed.value)) {
    return invalid(
      `fails ${manifestSchemaFile}: ${ajv.errorsText(validate.errors)}`,
    )
  }
  const fields = manifestFieldsSchema.safeParse(parsed.value)
  if (!fields.success) {
    // Only reachable if the bundled schema loosens a field this server
    // relies on; still a bundle that this server cannot serve faithfully.
    return invalid(`does not match the fields this server reads.`)
  }
  // The directory decides `package` in identity (§3.2 `manifestPath`), so a
  // file whose own `package` disagrees would be listed under the wrong one.
  if (fields.data.package !== pkg) {
    return invalid(`declares package ${fields.data.package}.`)
  }
  return { valid: true, fields: fields.data }
}

/**
 * `get_component` looks a manifest up by `name` within one package, so two
 * files claiming the same name there would make the answer depend on file
 * order. Both are rejected instead.
 */
function markDuplicateNames(entries: CatalogEntry[]): void {
  const seen = new Map<string, number>()
  for (const entry of entries) {
    if (entry.name === undefined) continue
    const key = `${entry.package}\u0000${entry.name}`
    seen.set(key, (seen.get(key) ?? 0) + 1)
  }
  entries.forEach((entry, index) => {
    if (entry.name === undefined) return
    if ((seen.get(`${entry.package}\u0000${entry.name}`) ?? 0) > 1) {
      entries[index] = {
        ...entry,
        manifest: {
          valid: false,
          problem: `Bundled manifest ${entry.manifestPath} shares the name ${entry.name} with another ${entry.package} manifest.`,
        },
      }
    }
  })
}

/** Locale-independent order, so listings are identical on every host. */
function compareCodeUnits(a: string, b: string): number {
  if (a < b) return -1
  return a > b ? 1 : 0
}

/**
 * Loads the catalog once per tool set and shares it between calls: the
 * bundle is immutable for the life of the process. A failed load is not
 * cached, so a transient read error does not poison later calls.
 */
function createCatalogLoader(
  assetsDirectory: URL,
): () => Promise<ComponentCatalog> {
  let pending: Promise<ComponentCatalog> | undefined
  return () => {
    pending ??= loadComponentCatalog(assetsDirectory).catch(
      (error: unknown) => {
        pending = undefined
        throw error
      },
    )
    return pending
  }
}

/** Lowercased name without separators or the `Ghost` prefix, for comparing. */
function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/gu, '')
    .replace(/^ghost/u, '')
}

/** Names a `get_component` call for `pkg` can answer. */
function lookupNames(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
): string[] {
  const names = catalog.entries.flatMap((entry) =>
    entry.name !== undefined &&
    // A themed export without its own manifest answers with the headless one.
    (entry.package === pkg ||
      (pkg === '@ghostvue/themes' &&
        catalog.exports[pkg].names.has(entry.name)))
      ? [entry.name]
      : [],
  )
  return [...new Set(names)]
}

/**
 * Sentence naming the closest component to an unknown name, or an empty
 * string when none is close. The requested package is searched first, so the
 * suggested call works as it stands.
 */
function didYouMean(
  catalog: ComponentCatalog,
  requested: { readonly name: string; readonly package: ComponentPackage },
): string {
  const closest = (pkg: ComponentPackage) =>
    closestName(requested.name, lookupNames(catalog, pkg))
  const own = closest(requested.package)
  if (own !== undefined) return ` Did you mean ${own}?`
  const related = otherPackage(requested.package)
  const other = closest(related)
  return other === undefined ? '' : ` Did you mean ${other} in ${related}?`
}

/**
 * Closest of `names` to `name`, ignoring case, separators, and the `Ghost`
 * prefix. Only a likely typo counts: one edit in a short name, two in a
 * longer one. Ties go to the first name in code-unit order.
 */
function closestName(
  name: string,
  names: readonly string[],
): string | undefined {
  const wanted = nameKey(name)
  if (wanted === '') return undefined
  let limit = wanted.length > 5 ? 2 : 1
  let closest: string | undefined
  for (const candidate of [...names].sort(compareCodeUnits)) {
    const key = nameKey(candidate)
    // The length check also keeps a very long input from being compared.
    if (Math.abs(key.length - wanted.length) > limit) continue
    const distance = editDistance(wanted, key)
    if (distance > limit || (closest !== undefined && distance === limit)) {
      continue
    }
    limit = distance
    closest = candidate
  }
  return closest
}

/**
 * Insertions, deletions, substitutions, and swaps of neighboring characters
 * that turn `a` into `b` (optimal string alignment).
 */
function editDistance(a: string, b: string): number {
  let beforePrevious: number[] = []
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1]
      let cost = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (same ? 0 : 1),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, (beforePrevious[j - 2] ?? 0) + 1)
      }
      current.push(cost)
    }
    beforePrevious = previous
    previous = current
  }
  return previous[b.length] ?? 0
}

function requireValid(entry: CatalogEntry): ManifestFields {
  if (!entry.manifest.valid) {
    throw new GhostvueToolError('MANIFEST_INVALID', entry.manifest.problem)
  }
  return entry.manifest.fields
}

/**
 * `list_components` cursors are opaque to clients (§5.1) but carry an offset
 * plus a fingerprint of the filters and bundle that produced them. A cursor
 * replayed with other filters, or against another bundle, would silently skip
 * or repeat rows, so it is rejected as `INVALID_INPUT` instead.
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
      'Invalid arguments: cursor: not a nextCursor from a list_components call with the same package, status, and query against this server. Omit cursor to start from the first page.',
    )
  }
  const json = parseJson(Buffer.from(cursor, 'base64url').toString('utf8'))
  if (!json.ok) return reject()
  const parsed = cursorSchema.safeParse(json.value)
  if (!parsed.success || parsed.data.key !== key) return reject()
  if (parsed.data.offset >= total) return reject()
  return parsed.data.offset
}

const summarySchema = z.strictObject({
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

const manifestOutputSchema = z.looseObject({
  schemaVersion: z.string(),
  name: z.string(),
  package: componentPackageSchema,
})

/** Creates `list_components` and `get_component` over one asset bundle. */
export function createComponentTools(
  assetsDirectory: URL,
): readonly GhostvueTool[] {
  const loadCatalog = createCatalogLoader(assetsDirectory)

  const listComponents = defineTool({
    name: 'list_components',
    title: 'List components',
    description:
      'List GhostVue component manifests as summary rows with optional package, status, and text filters. Use get_component for a full manifest.',
    input: {
      package: z
        .enum([...componentPackages, 'all'])
        .default('all')
        .describe('Restrict to one origin package.'),
      status: z
        .array(z.enum(componentStatuses))
        .min(1)
        .optional()
        .describe('Only manifests with one of these statuses. Default: all.'),
      query: z
        .string()
        .optional()
        .describe(
          'Case-insensitive substring match on component name or description.',
        ),
      limit: z
        .int()
        .min(1)
        .max(500)
        .default(200)
        .describe('Max rows returned.'),
      cursor: z
        .string()
        .min(1)
        .optional()
        .describe('Opaque nextCursor from a previous response.'),
    },
    output: {
      items: z.array(summarySchema),
      nextCursor: z
        .string()
        .nullable()
        .describe('Pass as cursor for the next page; null on the last page.'),
      totalApprox: z
        .int()
        .min(0)
        .describe('Rows matching the filters across all pages.'),
    },
    handler: async (input, context) => {
      const catalog = await loadCatalog()
      const inScope = catalog.entries.filter(
        (entry) => input.package === 'all' || entry.package === input.package,
      )
      // Filtering by query needs every row's name and description, so a
      // corrupt manifest in scope fails the whole listing (§10).
      const rows = inScope.map((entry) => ({
        entry,
        fields: requireValid(entry),
      }))

      const statuses =
        input.status === undefined ? undefined : new Set(input.status)
      const needle = input.query?.toLowerCase()
      const matches = rows.filter(
        ({ fields }) =>
          (statuses === undefined || statuses.has(fields.status)) &&
          (needle === undefined ||
            fields.name.toLowerCase().includes(needle) ||
            fields.description.toLowerCase().includes(needle)),
      )

      const key = cursorKey(
        [
          input.package,
          statuses === undefined ? null : [...statuses].sort(),
          input.query ?? null,
        ],
        context.stamp.assetBundleId,
      )
      const offset =
        input.cursor === undefined
          ? 0
          : decodeCursor(input.cursor, key, matches.length)
      const page = matches.slice(offset, offset + input.limit)
      const end = offset + page.length

      return {
        structuredContent: {
          items: page.map(({ entry, fields }) => ({
            name: fields.name,
            package: entry.package,
            family: entry.family,
            manifestPath: entry.manifestPath,
            ...(entry.relatedManifest && {
              relatedManifest: entry.relatedManifest,
            }),
            status: fields.status,
            manifestSchemaVersion: fields.schemaVersion,
            description: fields.description,
            exampleIds: fields.examples,
            ...(fields.spec && {
              spec: { path: fields.spec.path, status: fields.spec.status },
            }),
          })),
          nextCursor: end < matches.length ? encodeCursor(end, key) : null,
          totalApprox: matches.length,
        },
        summary: `Listed ${String(page.length)} of ${String(matches.length)} matching components.`,
      }
    },
  })

  const getComponent = defineTool({
    name: 'get_component',
    title: 'Get component',
    description:
      'Return one full GhostVue component manifest, validated against the bundled manifest schema. Pass package "@ghostvue/themes" for a themed export; a themed compound part without its own manifest returns the @ghostvue/vue manifest it shares, and a themed manifest comes with the headless manifest it inherits.',
    input: {
      name: z
        .string()
        .min(1)
        .describe('Component name from its manifest, e.g. GhostButton.'),
      package: componentPackageSchema
        .default('@ghostvue/vue')
        .describe(
          'Package the component is imported from; @ghostvue/themes for themed exports.',
        ),
    },
    output: {
      family: z.string(),
      package: componentPackageSchema.describe(
        'Package that owns the returned manifest. Differs from exportPackage when a themed export shares the headless manifest.',
      ),
      relatedManifest: relatedManifestSchema.optional(),
      manifest: manifestOutputSchema.describe(
        'The full component manifest; it conforms to the schema named by ghostvue.manifestSchemaId.',
      ),
      exportPackage: componentPackageSchema.describe(
        'The requested package, whose export this contract describes.',
      ),
      importPaths: z
        .array(z.string())
        .describe(
          'Import specifiers that export this name from exportPackage; empty when exportPackage does not publicly export it.',
        ),
      inheritedManifest: z
        .strictObject({
          package: componentPackageSchema,
          family: z.string(),
          manifestPath: z.string(),
          manifest: manifestOutputSchema,
        })
        .optional()
        .describe(
          'For a themed manifest, the @ghostvue/vue manifest of the same name whose props, models, events, and slots the wrapper forwards.',
        ),
    },
    handler: async (input) => {
      const catalog = await loadCatalog()
      const find = (pkg: ComponentPackage) =>
        catalog.entries.find(
          (candidate) =>
            candidate.package === pkg && candidate.name === input.name,
        )
      const requested = catalog.exports[input.package]
      const exported = requested.names.has(input.name)
      const own = find(input.package)
      const headless =
        input.package === '@ghostvue/themes' ? find('@ghostvue/vue') : undefined
      // Most themed compound parts (`GhostTabsTrigger`) re-export or wrap the
      // headless part without a themed manifest, so their contract is the
      // headless one. Only a name @ghostvue/themes really exports qualifies:
      // a Vue-only part such as `GhostTableHeaderCell` stays NOT_FOUND there
      // instead of implying an import that does not exist.
      const entry = own ?? (exported ? headless : undefined)
      if (entry === undefined) {
        const elsewhere = catalog.entries.some(
          (candidate) =>
            candidate.package !== input.package &&
            candidate.name === input.name,
        )
        throw new GhostvueToolError(
          'NOT_FOUND',
          elsewhere
            ? `No manifest for ${input.name} in ${input.package}; it exists in ${otherPackage(input.package)}.`
            : `No manifest for ${input.name} in ${input.package}.${didYouMean(catalog, input)}`,
        )
      }
      const manifest = requireValid(entry)
      // A themed manifest lists only what the wrapper adds; the forwarded
      // headless contract (for example GhostRadioGroup's v-model) comes along
      // so one lookup answers how to use the themed component.
      const inherited =
        own !== undefined && headless !== undefined ? headless : undefined
      const summaryOwner =
        entry.package === input.package
          ? entry.package
          : `${input.package} export, ${entry.package} manifest`
      return {
        structuredContent: {
          family: entry.family,
          package: entry.package,
          ...(entry.relatedManifest && {
            relatedManifest: entry.relatedManifest,
          }),
          manifest,
          exportPackage: input.package,
          importPaths: exported ? [...requested.importPaths] : [],
          ...(inherited && {
            inheritedManifest: {
              package: inherited.package,
              family: inherited.family,
              manifestPath: inherited.manifestPath,
              manifest: requireValid(inherited),
            },
          }),
        },
        summary: `${manifest.name} (${summaryOwner}, ${manifest.status}).`,
      }
    },
  })

  return [listComponents, getComponent]
}
