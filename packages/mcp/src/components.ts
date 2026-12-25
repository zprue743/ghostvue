import * as z from 'zod'

import {
  componentPackageSchema,
  createCatalogLoader,
  otherPackage,
  relatedManifestSchema,
  requireValid,
  type ComponentCatalog,
  type ComponentPackage,
} from './component-catalog.js'
import { GhostvueToolError } from './errors.js'
import { createListComponentsTool } from './list-components.js'
import { compareCodeUnits, editDistance, nameKey } from './names.js'
import { defineTool, type GhostvueTool } from './tool.js'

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

  const listComponents = createListComponentsTool(loadCatalog)

  const getComponent = defineTool({
    name: 'get_component',
    title: 'Get component',
    description:
      'Read the manifest of one GhostVue component. Pass package "@ghostvue/themes" for a themed export; it comes with the headless manifest it inherits or shares.',
    bareInput: 'name',
    input: {
      name: z.string().min(1).describe('e.g. GhostButton'),
      package: componentPackageSchema
        .default('@ghostvue/vue')
        .describe('Package it is imported from.'),
    },
    output: {
      family: z.string(),
      package: componentPackageSchema.describe('Owner of the manifest.'),
      relatedManifest: relatedManifestSchema.optional(),
      manifest: manifestOutputSchema.describe(
        'Follows the schema ghostvue.manifestSchemaId.',
      ),
      exportPackage: componentPackageSchema.describe('The requested package.'),
      importPaths: z
        .array(z.string())
        .describe('Empty when exportPackage does not export it.'),
      inheritedManifest: z
        .strictObject({
          package: componentPackageSchema,
          family: z.string(),
          manifestPath: z.string(),
          manifest: manifestOutputSchema,
        })
        .optional()
        .describe('Headless manifest whose API a themed one forwards.'),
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
      // a Vue-only component such as `GhostPortal` stays NOT_FOUND there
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
      }
    },
  })

  return [listComponents, getComponent]
}
