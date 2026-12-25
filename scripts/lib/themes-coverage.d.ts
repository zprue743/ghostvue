export type ThemesCoverageCategory =
  'wrapped' | 'shared' | 'recipe-only' | 'headless-only'

/** One registry family, reduced to what decides the category of its parts. */
export interface ThemesCoverageFamily {
  slug: string
  label: string
  /** Docs page of the family. */
  link?: string
  /** Components `@ghostvue/vue` exports. */
  components: string[]
  /** Components `@ghostvue/themes` exports. */
  themedExports: string[]
  /** Themed exports whose barrel line imports `@ghostvue/vue`. */
  directReExports: string[]
  /** `themes.shared`: themed exports that are the headless component object. */
  shared: string[]
  /** Import specifier of a recipe that `default.css` leaves out. */
  optInRecipe?: string
  headlessOnlyReason?: string
}

export interface ThemesCoverageEntry {
  name: string
  slug: string
  category: ThemesCoverageCategory
}

export function themesCoverage(
  families: readonly ThemesCoverageFamily[],
): ThemesCoverageEntry[]
export function findThemesCoverageViolations(
  families: readonly ThemesCoverageFamily[],
): string[]
export function buildThemesCoverageTable(
  families: readonly ThemesCoverageFamily[],
): string
