import type { RecipeRecord } from './theme-stylesheets.js'
import type { ThemesCoverageEntry } from './themes-coverage.js'

export interface ComponentStylesheetSource {
  readonly coverage: readonly ThemesCoverageEntry[]
  /** In load order, with everything each one requires. */
  readonly recipes: readonly RecipeRecord[]
  /** Slugs of the themed families with a `themes.noRecipeReason`. */
  readonly withoutRecipe: ReadonlySet<string>
}

export interface ComponentStylesheets {
  /** Recipe slugs in load order, by component of `@ghostvue/themes`. */
  themed: Record<string, string[]>
  /** The same for components that only `@ghostvue/vue` exports. */
  headless: Record<string, string[]>
  violations: string[]
}

export function buildComponentStylesheets(
  source: ComponentStylesheetSource,
): ComponentStylesheets
export function syncThemeResolver(options: {
  repositoryRoot: string
  write: boolean
}): Promise<{ violations: string[]; written: string[]; checked: string[] }>
