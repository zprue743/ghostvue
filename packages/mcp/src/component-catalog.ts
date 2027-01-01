import { readdir, readFile } from 'node:fs/promises'

import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js'
import * as z from 'zod'

import { GhostvueToolError } from './errors.js'
import { manifestSchemaFile } from './identity.js'
import { compareCodeUnits } from './names.js'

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

export const componentPackageSchema = z.enum(componentPackages)

/** The paired manifest in the other package (§3.2 `relatedManifest`). */
export const relatedManifestSchema = z.strictObject({
  package: componentPackageSchema,
  family: z.string().min(1),
  manifestPath: z.string().min(1),
})

const described = { name: z.string(), description: z.string() }

const bindingsSchema = {
  bindingType: z.string().optional(),
  props: z.array(z.looseObject({ ...described, type: z.string() })),
  description: z.string(),
}

/** Root element of a component (manifest `host`). */
export const manifestHostSchema = z.looseObject({ kind: z.string() })

/**
 * Fields the tools read from a manifest. It only runs after the manifest
 * passed the bundled JSON Schema, so it narrows types rather than enforcing
 * the contract; the loose object keeps every other manifest field for
 * `get_component`.
 */
export const manifestFieldsSchema = z.looseObject({
  schemaVersion: z.string(),
  name: z.string(),
  package: componentPackageSchema,
  status: z.enum(componentStatuses),
  description: z.string(),
  summary: z.string().optional(),
  relations: z
    .looseObject({
      family: z.string(),
      root: z.string(),
      members: z.array(z.string()).optional(),
    })
    .optional(),
  props: z.array(
    z.looseObject({
      ...described,
      type: z.string(),
      values: z
        .array(z.union([z.string(), z.number(), z.boolean(), z.null()]))
        .optional(),
      default: z.unknown().optional(),
      required: z.boolean(),
      deprecated: z.boolean(),
    }),
  ),
  models: z.array(z.looseObject({ prop: z.string() })),
  events: z.array(z.looseObject({ ...described, payloadType: z.string() })),
  slots: z.array(
    z.looseObject({
      ...described,
      ...bindingsSchema,
      enabledBy: z.string().optional(),
    }),
  ),
  dynamicSlots: z
    .array(
      z.looseObject({
        ...bindingsSchema,
        pattern: z.string(),
        source: z.string(),
      }),
    )
    .optional(),
  exposed: z.array(z.looseObject(described)),
  host: manifestHostSchema.optional(),
  setup: z
    .looseObject({
      providers: z.array(
        z.looseObject({ names: z.array(z.string()), required: z.boolean() }),
      ),
      portal: z.string(),
    })
    .optional(),
  styling: z.looseObject({
    parts: z.array(z.looseObject(described)),
    states: z.array(z.looseObject(described)),
    attributes: z
      .array(z.looseObject({ ...described, values: z.array(z.string()) }))
      .optional(),
    cssProperties: z.array(z.looseObject(described)),
  }),
  accessibility: z.looseObject({
    role: z.string(),
    keyboard: z.record(z.string(), z.string()),
    requiredAriaAttributes: z.array(z.string()),
  }),
  examples: z.array(z.string()),
  spec: z.looseObject({ path: z.string(), status: z.string() }).optional(),
})

export type ManifestFields = z.output<typeof manifestFieldsSchema>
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

/**
 * Bundled load order of the `@ghostvue/themes` stylesheets, written by the
 * asset bundler from the same records as the manifest collection.
 */
export const themeStylesheetsFile = 'theme-stylesheets.json'

/** A stylesheet to load. `when` is the condition, in consumer terms. */
export const stylesheetSchema = z.strictObject({
  specifier: z.string().min(1),
  when: z.string().min(1).optional(),
})

const themeStylesheetsSchema = z.strictObject({
  palettes: z.array(z.string().min(1)).min(1),
  recipes: z.array(
    z.strictObject({
      specifier: z.string().min(1),
      family: z.string().min(1),
      includedInDefault: z.boolean(),
      scope: z.enum(['self', 'host']),
      partOf: z.string().min(1).optional(),
      components: z.array(z.string().min(1)).min(1).optional(),
      requires: z.array(stylesheetSchema).min(1),
    }),
  ),
})

export type ThemeStylesheets = z.output<typeof themeStylesheetsSchema>

/** One package's public exports, as the catalog uses them. */
interface PackageExports {
  readonly importPaths: readonly string[]
  readonly names: ReadonlySet<string>
}

/** One bundled manifest file and what the server learned loading it. */
export interface CatalogEntry {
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
export interface ComponentCatalog {
  readonly entries: readonly CatalogEntry[]
  readonly exports: Readonly<Record<ComponentPackage, PackageExports>>
  readonly stylesheets: ThemeStylesheets
}

function manifestPathFor(pkg: ComponentPackage, family: string): string {
  return `manifests/${manifestDirectories[pkg]}/${family}${manifestSuffix}`
}

export function otherPackage(pkg: ComponentPackage): ComponentPackage {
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

  // A missing or malformed export list or stylesheet list is a broken install,
  // not a manifest problem, so it rejects like the schema does.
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

  const stylesheets = themeStylesheetsSchema.parse(
    JSON.parse(
      await readFile(new URL(themeStylesheetsFile, assetsDirectory), 'utf8'),
    ),
  )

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
  return { entries, exports, stylesheets }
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

/**
 * Loads the catalog once per tool set and shares it between calls: the
 * bundle is immutable for the life of the process. A failed load is not
 * cached, so a transient read error does not poison later calls.
 */
export function createCatalogLoader(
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

/** The manifest of an entry, or `MANIFEST_INVALID` with why it was rejected. */
export function requireValid(entry: CatalogEntry): ManifestFields {
  if (!entry.manifest.valid) {
    throw new GhostvueToolError('MANIFEST_INVALID', entry.manifest.problem)
  }
  return entry.manifest.fields
}
