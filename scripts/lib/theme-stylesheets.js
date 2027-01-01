/**
 * Which stylesheets of `@ghostvue/themes` an app loads, and in what order.
 *
 * `default.css` has everything but the opt-in recipes. An app without it loads
 * one palette, `base.css`, and the recipes of the components it uses. Some
 * recipes build on others: the date picker renders a calendar. The primitives
 * registry says so in `themesCssRequires`, and the themes manifest collection
 * publishes it as `palettes` and `recipes`. An opt-in recipe that restyles the
 * component of another recipe, such as the progress ring, names that recipe in
 * `themesCssVariants`. It then requires it and belongs to the same family. One that
 * contains other recipes, and is loaded in their place, names them in
 * `themesCssBundles`.
 *
 * An opt-in recipe can also come in pieces, for an app that arranges the parts of
 * the component itself. `themesCssParts` names the recipe that has the piece
 * already, and the components that the piece styles.
 *
 * tests/integration/theme-stylesheets.test.ts mounts every example and compares
 * the records with the stylesheets that style what each component renders.
 */
import { access, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const PACKAGE = '@ghostvue/themes'
const BASE = `${PACKAGE}/base.css`

/** Stylesheets for plain elements. They belong to no component. */
const UTILITY_RECIPES = new Set(['ghost-layout.css', 'ghost-prose.css'])

const REGISTRY = 'packages/vue/registry/primitives.registry.json'

/** @param {string} file `ghost-button.css` */
const slugOf = (file) => file.replace(/^ghost-|\.css$/gu, '')

/** @param {string} file */
const specifierOf = (file) => `${PACKAGE}/recipes/${slugOf(file)}.css`

/**
 * @param {import('./theme-stylesheets.d.ts').RecipeSource} source
 * @returns {import('./theme-stylesheets.d.ts').RecipeRecords}
 */
export function buildRecipeRecords({
  inDefault,
  optIn,
  requires,
  variants = {},
  parts = {},
  bundles = {},
  families,
}) {
  const files = [...inDefault, ...optIn]
  const known = new Set(files)
  const included = new Set(inDefault)
  /** @type {string[]} */
  const violations = []

  for (const file of Object.keys(requires)) {
    if (!known.has(file)) violations.push(`${file} is not a recipe.`)
  }
  for (const file of Object.keys(variants)) {
    if (!optIn.includes(file)) {
      violations.push(`${file} is a variant, but not an opt-in recipe.`)
    }
  }

  for (const [file, { of }] of Object.entries(parts)) {
    for (const recipe of [file, of]) {
      if (!optIn.includes(recipe)) {
        violations.push(`${recipe} is in parts, but is not an opt-in recipe.`)
      }
    }
  }

  for (const [file, contained] of Object.entries(bundles)) {
    const before = optIn.slice(0, Math.max(optIn.indexOf(file), 0))
    if (!contained.every((recipe) => before.includes(recipe))) {
      violations.push(
        `${file} has to be an opt-in recipe, after the opt-in recipes it contains.`,
      )
    }
  }

  /**
   * Everything a file requires, directly or through another recipe, with the
   * condition. In load order, because each file is visited once its own
   * requirements are.
   *
   * @type {Map<string, Map<string, string | undefined>>}
   */
  const resolved = new Map()
  /** @type {Set<string>} */
  const visiting = new Set()
  /** @param {string} file */
  const resolve = (file) => {
    const done = resolved.get(file)
    if (done) return done
    /** @type {Map<string, string | undefined>} */
    const needs = new Map()
    if (visiting.has(file)) {
      violations.push(`${file} requires itself.`)
      return needs
    }
    visiting.add(file)
    const original = variants[file]
    const contained = bundles[file] ?? []
    const direct = [
      ...(original === undefined ? [] : [{ recipe: original }]),
      ...[file, ...contained].flatMap((recipe) => requires[recipe] ?? []),
    ].filter(({ recipe }) => {
      if (known.has(recipe)) return true
      violations.push(`${file} requires ${recipe}, which is not a recipe.`)
      return false
    })
    for (const { recipe, when } of direct) {
      if (included.has(file) && !included.has(recipe)) {
        violations.push(`${file} is in default.css, and ${recipe} is not.`)
      }
      for (const [inherited, condition] of resolve(recipe)) {
        // A condition is about the props of that recipe's own component.
        if (condition !== undefined) continue
        // Needed always once one way to it has no condition.
        if (!needs.has(inherited) || when === undefined) {
          needs.set(inherited, when)
        }
      }
    }
    for (const { recipe, when } of direct) needs.set(recipe, when)
    visiting.delete(file)
    resolved.set(file, needs)
    return needs
  }
  for (const file of files) resolve(file)

  const order = [...resolved.keys()]
  const recipes = order.flatMap((file) => {
    const part = parts[file]
    const styled = part?.of ?? variants[file] ?? bundles[file]?.[0] ?? file
    const family = families.get(slugOf(styled))
    if (family === undefined) {
      if (!UTILITY_RECIPES.has(file)) {
        violations.push(
          `${file} has no component manifest that says which family it styles.`,
        )
      }
      return []
    }
    const needs = resolved.get(file) ?? new Map()
    return [
      {
        specifier: specifierOf(file),
        family,
        includedInDefault: included.has(file),
        // An opt-in recipe styles headless parts, which bring no theme scope.
        // A variant styles the same component as the recipe it restyles.
        scope: /** @type {const} */ (included.has(styled) ? 'self' : 'host'),
        ...(part === undefined
          ? {}
          : {
              partOf: specifierOf(part.of),
              components: [...part.components],
            }),
        requires: [
          { specifier: BASE },
          ...order
            .filter((other) => needs.has(other))
            .map((other) => {
              const when = needs.get(other)
              return {
                specifier: specifierOf(other),
                ...(when === undefined ? {} : { when }),
              }
            }),
        ],
      },
    ]
  })
  return {
    recipes,
    violations: violations.map((problem) => `themesCssRequires: ${problem}`),
  }
}

/** @param {string} path */
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))

/**
 * The palettes and recipes of this repository.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<import('./theme-stylesheets.d.ts').ThemeStylesheets>}
 */
export async function readThemeStylesheets(repositoryRoot) {
  const manifests = join(repositoryRoot, 'packages/vue/manifests')
  const [registry, packageJson, files] = await Promise.all([
    readJson(join(repositoryRoot, REGISTRY)),
    readJson(join(repositoryRoot, 'packages/themes/package.json')),
    readdir(manifests),
  ])
  /** @type {[string, string][]} */
  const families = await Promise.all(
    files.map(async (file) => {
      const { relations } = await readJson(join(manifests, file))
      const slug = file.replace(/^ghost-|\.manifest\.json$/gu, '')
      // A new component has no relations before its specification is approved.
      return [slug, relations?.family ?? slug]
    }),
  )
  const { recipes, violations } = buildRecipeRecords({
    inDefault: registry.themesCssImports,
    optIn: registry.themesOptInCssRecipes,
    requires: registry.themesCssRequires,
    variants: registry.themesCssVariants,
    parts: registry.themesCssParts,
    bundles: registry.themesCssBundles,
    families: new Map(families),
  })
  return {
    palettes: Object.keys(packageJson.exports).flatMap((subpath) =>
      /^\.\/(?!default\.|base\.)[a-z][a-z0-9-]*\.css$/u.test(subpath)
        ? [`${PACKAGE}/${subpath.slice('./'.length)}`]
        : [],
    ),
    recipes,
    violations: violations.map((violation) => `${REGISTRY}: ${violation}`),
  }
}

/**
 * The records as the published collection has them. Which pieces a recipe has is
 * for our own tools, and not in the schema of the collection.
 *
 * @param {readonly import('./theme-stylesheets.js').RecipeRecord[]} recipes
 */
export const publishedRecipes = (recipes) =>
  recipes.map(({ specifier, family, includedInDefault, scope, requires }) => ({
    specifier,
    family,
    includedInDefault,
    scope,
    requires,
  }))

/**
 * Compares the records with the stylesheets in the built package.
 *
 * @param {string} dist
 * @param {Pick<import('./theme-stylesheets.d.ts').ThemeStylesheets, 'palettes' | 'recipes'>} stylesheets
 * @returns {Promise<string[]>}
 */
export async function checkPublishedStylesheets(dist, { palettes, recipes }) {
  const recorded = new Set([
    ...palettes,
    ...recipes.flatMap(({ specifier, requires }) => [
      ...requires.map((required) => required.specifier),
      specifier,
    ]),
  ])
  const missing = await Promise.all(
    [...recorded].map(async (specifier) => {
      try {
        await access(join(dist, specifier.slice(PACKAGE.length)))
        return []
      } catch {
        return [`${specifier} is recorded but not published.`]
      }
    }),
  )
  const published = await readdir(join(dist, 'recipes'))
  return [
    ...missing.flat(),
    ...published
      .filter((file) => !UTILITY_RECIPES.has(`ghost-${file}`))
      .map((file) => `${PACKAGE}/recipes/${file}`)
      .filter((specifier) => !recorded.has(specifier))
      .sort()
      .map((specifier) => `${specifier} is published but not recorded.`),
  ]
}
