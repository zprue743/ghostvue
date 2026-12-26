import * as z from 'zod'

import { jsonBytes } from './compact.js'
import {
  componentPackageSchema,
  otherPackage,
  relatedManifestSchema,
  requireValid,
  type ComponentCatalog,
  type ComponentPackage,
} from './component-catalog.js'
import {
  componentFamilySchema,
  describeFamily,
  placeOf,
  type ComponentFamily,
  type ComponentPlace,
} from './component-family.js'
import { toolContractSchemaVersion } from './contract.js'
import { GhostvueToolError, shorten } from './errors.js'
import {
  closestNames,
  compareCodeUnits,
  editDistance,
  nameKey,
} from './names.js'
import { defineTool, type GhostvueTool, type ToolContext } from './tool.js'

/** Most bytes of a batch (compact contract §7). */
const batchBytes = 24_576

const maxNames = 10

const componentDetailSchema = z.enum(['compact', 'styling', 'full'])

/**
 * Names a `get_component` call for `pkg` can answer with an import. A manifest
 * can also describe a part that no package exports, such as
 * `GhostSegmentedControlIndicator`.
 */
function lookupNames(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
): string[] {
  const names = catalog.entries.flatMap((entry) =>
    entry.name !== undefined &&
    catalog.exports[pkg].names.has(entry.name) &&
    // A themed export without its own manifest answers with the headless one.
    (entry.package === pkg || pkg === '@ghostvue/themes')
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

/** Fails for names that `pkg` does not have, naming each one. */
function unknownComponents(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
  names: readonly string[],
): GhostvueToolError {
  const other = otherPackage(pkg)
  const own = lookupNames(catalog, pkg)
  const others = lookupNames(catalog, other)
  const elsewhere = (name: string) =>
    findName(name, own) === undefined && findName(name, others) !== undefined
  const suggestions = [
    ...new Set(
      names
        .filter((name) => !elsewhere(name))
        .flatMap((name) => closestNames(name, own)),
    ),
  ].slice(0, 5)
  const [first = '', ...more] = names
  const message =
    more.length > 0
      ? `Not in ${pkg}: ${names
          .map((name) =>
            elsewhere(name)
              ? `${shorten(name, 40)} (only in ${other})`
              : shorten(name, 40),
          )
          .join(', ')}.`
      : others.includes(first)
        ? `No manifest for ${shorten(first)} in ${pkg}; it exists in ${other}.`
        : `No manifest for ${shorten(first)} in ${pkg}.${didYouMean(catalog, { name: first, package: pkg })}`
  return new GhostvueToolError('NOT_FOUND', message, { suggestions })
}

/** The component a client means: its exact name, or another spelling of it. */
function findName(name: string, names: readonly string[]): string | undefined {
  if (names.includes(name)) return name
  const key = nameKey(name)
  return key === ''
    ? undefined
    : names.find((candidate) => nameKey(candidate) === key)
}

/** The components of one family that a request asks for. */
interface FamilyRequest {
  readonly place: ComponentPlace
  readonly names: Set<string>
  /** The names as the client wrote them. */
  readonly asked: string[]
}

function groupByFamily(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
  asked: readonly string[],
  withParts: boolean,
): FamilyRequest[] {
  const exported = lookupNames(catalog, pkg)
  const found = asked.map((name) => ({ name, found: findName(name, exported) }))
  const unknown = found.filter((entry) => entry.found === undefined)
  if (unknown.length > 0) {
    throw unknownComponents(
      catalog,
      pkg,
      unknown.map(({ name }) => name),
    )
  }

  const families = new Map<string, FamilyRequest>()
  for (const { name, found: component = name } of found) {
    const place = placeOf(catalog, pkg, component)
    const request = families.get(place.family) ?? {
      place,
      names: new Set(),
      asked: [],
    }
    families.set(place.family, request)
    request.asked.push(name)
    const isRoot = component === place.root
    for (const each of isRoot && withParts ? place.names : [component]) {
      request.names.add(each)
    }
  }
  return [...families.values()]
}

/**
 * The whole families that fit into one answer, in the order asked, and the
 * names of the rest. The first one always fits.
 */
function fillAnswer(
  requests: readonly FamilyRequest[],
  describe: (request: FamilyRequest) => ComponentFamily,
  head: object,
): { families: ComponentFamily[]; omitted?: string[] } {
  const families: ComponentFamily[] = []
  const answerWith = (list: ComponentFamily[]) => {
    const omitted = requests.slice(list.length).flatMap(({ asked }) => asked)
    return { families: list, ...(omitted.length > 0 && { omitted }) }
  }
  for (const request of requests) {
    const next = [...families, describe(request)]
    if (
      families.length > 0 &&
      jsonBytes({ ...head, ...answerWith(next) }) > batchBytes
    ) {
      break
    }
    families.push(...next.slice(families.length))
  }
  return answerWith(families)
}

const manifestOutputSchema = z.looseObject({
  schemaVersion: z.string(),
  name: z.string(),
  package: componentPackageSchema,
})

/** The `1.0.0` answer: the manifest as the package ships it. */
function readManifest(
  catalog: ComponentCatalog,
  input: { readonly name: string; readonly package: ComponentPackage },
) {
  const find = (pkg: ComponentPackage) =>
    catalog.entries.find(
      (candidate) => candidate.package === pkg && candidate.name === input.name,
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
    throw unknownComponents(catalog, input.package, [input.name])
  }
  const manifest = requireValid(entry)
  // A themed manifest lists only what the wrapper adds; the forwarded
  // headless contract (for example GhostRadioGroup's v-model) comes along
  // so one lookup answers how to use the themed component.
  const inherited =
    own !== undefined && headless !== undefined ? headless : undefined
  return {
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
  }
}

const invalid = (reason: string) =>
  new GhostvueToolError('INVALID_INPUT', `Invalid arguments: ${reason}`)

/**
 * Builds `get_component` (compact contract §5, GHO-17 plan §5.2).
 *
 * The default answer has a component with its parts, or up to ten components,
 * as lines a consumer can type. `detail: "styling"` adds the styling hooks,
 * and `detail: "full"` is the `1.0.0` answer with one whole manifest.
 */
export function createGetComponentTool(
  loadCatalog: () => Promise<ComponentCatalog>,
): GhostvueTool {
  return defineTool({
    name: 'get_component',
    title: 'Get component',
    description:
      'How to use GhostVue components. GhostDialog brings its parts. Themed ones: package @ghostvue/themes.',
    bareInput: 'name',
    input: {
      name: z.string().min(1).optional().describe('e.g. GhostButton'),
      names: z
        .array(z.string())
        .max(maxNames)
        .optional()
        .describe('Several at once.'),
      package: componentPackageSchema.default('@ghostvue/vue'),
      parts: z.boolean().optional().describe('false: leave out parts.'),
      detail: componentDetailSchema
        .default('compact')
        .describe('styling: CSS hooks too. full: whole manifest.'),
    },
    output: {
      detail: componentDetailSchema,
      package: componentPackageSchema,
      families: z.array(componentFamilySchema).optional(),
      omitted: z.array(z.string()).optional().describe('Ask for these next.'),
      family: z.string().optional(),
      relatedManifest: relatedManifestSchema.optional(),
      manifest: manifestOutputSchema.optional(),
      exportPackage: componentPackageSchema.optional(),
      importPaths: z.array(z.string()).optional(),
      inheritedManifest: z
        .strictObject({
          package: componentPackageSchema,
          family: z.string(),
          manifestPath: z.string(),
          manifest: manifestOutputSchema,
        })
        .optional(),
    },
    handler: async (input, context: ToolContext) => {
      const { name, names, parts, detail, package: pkg } = input
      const asked = names ?? (name === undefined ? [] : [name])
      if (asked.length === 0) throw invalid('pass name or names.')
      if (name !== undefined && names !== undefined) {
        throw invalid('pass either name or names, not both.')
      }
      if (detail === 'full') {
        if (name === undefined || parts !== undefined) {
          throw invalid('detail "full" takes one name, without names or parts.')
        }
        const catalog = await loadCatalog()
        return {
          structuredContent: {
            detail,
            ...readManifest(catalog, { name, package: pkg }),
          },
        }
      }

      const catalog = await loadCatalog()
      return {
        structuredContent: {
          detail,
          package: pkg,
          ...fillAnswer(
            groupByFamily(catalog, pkg, asked, parts ?? true),
            ({ place, names: components }) =>
              describeFamily(catalog, {
                package: pkg,
                place,
                names: place.names.filter((each) => components.has(each)),
                detail,
              }),
            {
              schemaVersion: toolContractSchemaVersion,
              ghostvue: context.stamp,
              detail,
              package: pkg,
            },
          ),
        },
      }
    },
  })
}
