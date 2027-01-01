import * as z from 'zod'

import {
  componentPackageSchema,
  requireValid,
  stylesheetSchema,
  type ComponentCatalog,
  type ComponentPackage,
  type ManifestFields,
  type ThemeStylesheets,
} from './component-catalog.js'
import {
  componentSummarySchema,
  summarizeComponent,
} from './component-summary.js'

/** One family of components (compact contract §5). */
export const componentFamilySchema = z.strictObject({
  family: z.string(),
  root: z.string(),
  import: z.string(),
  styles: z
    .strictObject({
      includedInDefault: z.boolean(),
      scope: z.enum(['self', 'host']),
      palettes: z.array(z.string()),
      imports: z.array(stylesheetSchema),
    })
    .optional(),
  components: z.array(componentSummarySchema),
  notExported: z
    .partialRecord(componentPackageSchema, z.array(z.string()))
    .optional(),
})

export type ComponentFamily = z.output<typeof componentFamilySchema>
type Styles = NonNullable<ComponentFamily['styles']>
type Stylesheet = z.output<typeof stylesheetSchema>

/** Always the first stylesheet after the palette. */
const baseStylesheet = '@ghostvue/themes/base.css'

/** Where a component belongs, from the headless manifest when there is one. */
export interface ComponentPlace {
  readonly family: string
  readonly root: string
  /** Every name of the family that a package exports, the root first. */
  readonly names: readonly string[]
}

function manifestOf(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
  name: string,
): ManifestFields | undefined {
  const entry = catalog.entries.find(
    (candidate) => candidate.package === pkg && candidate.name === name,
  )
  return entry && requireValid(entry)
}

/** Both manifests of a component, as `pkg` serves it. */
function manifestsOf(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
  name: string,
) {
  return {
    headless: manifestOf(catalog, '@ghostvue/vue', name),
    themed:
      pkg === '@ghostvue/themes' ? manifestOf(catalog, pkg, name) : undefined,
  }
}

/** The family of a component that `pkg` exports. */
export function placeOf(
  catalog: ComponentCatalog,
  pkg: ComponentPackage,
  name: string,
): ComponentPlace {
  const { headless, themed } = manifestsOf(catalog, pkg, name)
  const relations = (headless ?? themed)?.relations
  // A component whose specification is a draft has no family yet. Its recipe
  // is recorded under the name of its files, which the family will have.
  if (relations === undefined) {
    const files = catalog.entries.find((entry) => entry.name === name)?.family
    const family = files?.replace(/^ghost-/u, '') ?? name
    return { family, root: name, names: [name] }
  }
  const { family, root } = relations
  const members =
    manifestOf(catalog, '@ghostvue/vue', root)?.relations?.members ?? []
  return { family, root, names: [root, ...members] }
}

/** Load order for the recipes of one family, joined into one list. */
function importsFor(
  family: ThemeStylesheets['recipes'],
  { recipes }: ThemeStylesheets,
): Stylesheet[] {
  const conditions = new Map<string, string | undefined>()
  for (const { specifier, requires } of family) {
    for (const needed of [...requires, { specifier }]) {
      // Needed always once one of the recipes needs it without a condition.
      if (
        !conditions.has(needed.specifier) ||
        !('when' in needed) ||
        needed.when === undefined
      ) {
        conditions.set(
          needed.specifier,
          'when' in needed ? needed.when : undefined,
        )
      }
    }
  }
  return [baseStylesheet, ...recipes.map(({ specifier }) => specifier)].flatMap(
    (specifier) => {
      if (specifier !== baseStylesheet && !conditions.has(specifier)) return []
      const when = conditions.get(specifier)
      return [when === undefined ? { specifier } : { specifier, when }]
    },
  )
}

/**
 * Stylesheets of a family. A themed family without a recipe needs only the
 * base, and its parts take the styles of the component around them. The
 * recipes do not style headless parts, except the opt-in ones. An opt-in recipe
 * beside one of `default.css` restyles the same component, like the progress
 * ring, and only an app that wants that look loads it, so it is left out. So is
 * any opt-in recipe after the first of its family: it takes the place of the
 * first one, like `gantt-all.css`.
 */
function stylesOf(
  { stylesheets }: ComponentCatalog,
  pkg: ComponentPackage,
  family: string,
): Styles | undefined {
  const own = stylesheets.recipes.filter((recipe) => recipe.family === family)
  const inDefault = own.filter((recipe) => recipe.includedInDefault)
  const recipes = inDefault.length > 0 ? inDefault : own.slice(0, 1)
  if (pkg === '@ghostvue/vue' && (inDefault.length > 0 || own.length === 0)) {
    return undefined
  }
  return {
    includedInDefault: recipes.every((recipe) => recipe.includedInDefault),
    scope: recipes.some(({ scope }) => scope === 'host') ? 'host' : 'self',
    palettes: stylesheets.palettes,
    imports: importsFor(recipes, stylesheets),
  }
}

/** One family with the components in `names`, as `pkg` exports them. */
export function describeFamily(
  catalog: ComponentCatalog,
  {
    package: pkg,
    place: { family, root },
    names,
    detail,
  }: {
    readonly package: ComponentPackage
    readonly place: ComponentPlace
    readonly names: readonly string[]
    readonly detail: 'compact' | 'styling'
  },
): ComponentFamily {
  const { names: exported } = catalog.exports[pkg]
  const available = names.filter((name) => exported.has(name))
  const missing = names.filter((name) => !exported.has(name))
  const styles = stylesOf(catalog, pkg, family)
  return {
    family,
    root,
    import: `import { ${available.join(', ')} } from '${pkg}'`,
    ...(styles && { styles }),
    components: available.map((name) =>
      summarizeComponent(manifestsOf(catalog, pkg, name), detail),
    ),
    ...(missing.length > 0 && { notExported: { '@ghostvue/vue': missing } }),
  }
}
