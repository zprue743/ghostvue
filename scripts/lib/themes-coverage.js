/**
 * Which package a themed app imports each component from.
 *
 * Every public component is in one of four categories, and each family
 * registry in packages/vue/registry says which. `pnpm registries` writes the
 * table in docs/getting-started.md from it and fails when a component has no
 * category, so a part that `@ghostvue/themes` forgets to export is named.
 *
 * Contract: docs/plans/themed-exports.md
 */

const CATEGORY_LABELS = {
  'headless-only': 'Headless only',
  'recipe-only': 'Recipe only',
  shared: 'Shared',
  wrapped: 'Wrapped',
}

const registryPath = (family) =>
  `packages/vue/registry/${family.slug}.registry.json`

const isExported = (category) => category === 'wrapped' || category === 'shared'

/** Undefined when nothing decides: see {@link findThemesCoverageViolations}. */
function categoryOf(family, name) {
  if (family.themedExports.includes(name)) {
    return family.shared.includes(name) ? 'shared' : 'wrapped'
  }
  // A family with some themed parts must export the others too.
  if (family.themedExports.length > 0) return undefined
  if (family.optInRecipe) return 'recipe-only'
  return family.headlessOnlyReason ? 'headless-only' : undefined
}

/** Components that have a category, in the order of the families. */
export function themesCoverage(families) {
  return families.flatMap((family) =>
    family.components.flatMap((name) => {
      const category = categoryOf(family, name)
      return category ? [{ name, slug: family.slug, category }] : []
    }),
  )
}

function familyViolations(family) {
  const { slug, components, themedExports, shared } = family
  const missingShared = shared.filter((name) => !themedExports.includes(name))
  const uncategorized = components.filter((name) => !categoryOf(family, name))
  return [
    ...missingShared.map(
      (name) =>
        `themes.shared lists ${name}, which @ghostvue/themes does not export.`,
    ),
    ...family.directReExports
      .filter((name) => !shared.includes(name))
      .map(
        (name) =>
          `themesBarrel re-exports ${name} from @ghostvue/vue. List it in themes.shared.`,
      ),
    ...uncategorized
      .filter((name) => !missingShared.includes(name))
      .map((name) =>
        themedExports.length > 0
          ? `@ghostvue/themes exports other parts of this family but not ${name}. Add it to themesBarrel.`
          : `${name} has no themes category. Export it from themesBarrel (wrapped, or shared when it is also in themes.shared), list ghost-${slug}.css in themesOptInCssRecipes (recipe only), or explain why it has no theme in themes.headlessOnlyReason (headless only).`,
      ),
    ...(family.headlessOnlyReason && themedExports.length > 0
      ? [
          `themes.headlessOnlyReason is set, but @ghostvue/themes exports ${themedExports.join(', ')}. Remove the reason.`,
        ]
      : []),
    ...(family.headlessOnlyReason && family.optInRecipe
      ? [
          'themes.headlessOnlyReason is set, but the family has an opt-in recipe. Remove the reason.',
        ]
      : []),
  ].map((problem) => `${registryPath(family)}: ${problem}`)
}

export function findThemesCoverageViolations(families) {
  return families.flatMap(familyViolations)
}

function tableRow(family, category) {
  const name = family.link ? `[${family.label}](${family.link})` : family.label
  const details = {
    'headless-only': () => family.headlessOnlyReason,
    'recipe-only': () =>
      `Add \`${family.optInRecipe}\`, see [theme recipe](${family.link}#theme-recipe).`,
    shared: () => '',
    wrapped: () =>
      family.shared.length > 0
        ? `Shared: ${family.shared.map((part) => `\`${part}\``).join(', ')}`
        : '',
  }[category]()
  const source = isExported(category) ? '@ghostvue/themes' : '@ghostvue/vue'
  return `| ${[name, CATEGORY_LABELS[category], `\`${source}\``].join(' | ')} |${details ? ` ${details}` : ''} |`
}

/** One row per family. Those a themed app gets from elsewhere come first. */
export function buildThemesCoverageTable(families) {
  const coverage = themesCoverage(families)
  const rows = Object.keys(CATEGORY_LABELS).flatMap((category) =>
    families
      .filter((family) => {
        const categories = coverage
          .filter(({ slug }) => slug === family.slug)
          .map((entry) => entry.category)
        // A family with a wrapped part is wrapped, and lists its shared parts.
        return categories.includes('wrapped')
          ? category === 'wrapped'
          : categories.includes(category)
      })
      .sort((left, right) => left.label.localeCompare(right.label))
      .map((family) => tableRow(family, category)),
  )
  return [
    '| Component | Category | Import from | Recipe, reason or shared parts |',
    '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n')
}
