/** A stylesheet to load before a recipe. */
export interface RequiredStylesheet {
  specifier: string
  /** Condition in consumer terms. Absent when it is always needed. */
  when?: string
}

/** One component stylesheet, as the manifest collection publishes it. */
export interface RecipeRecord {
  specifier: string
  family: string
  includedInDefault: boolean
  scope: 'self' | 'host'
  /** The recipe that has all of this one already. Load one of the two. */
  partOf?: string
  /** With `partOf`: the components that it styles. */
  components?: string[]
  requires: RequiredStylesheet[]
}

/** What the records are built from. File names are `ghost-<slug>.css`. */
export interface RecipeSource {
  /** Recipes of `default.css`, in its order. */
  readonly inDefault: readonly string[]
  readonly optIn: readonly string[]
  readonly requires: Readonly<
    Record<string, readonly { recipe: string; when?: string }[]>
  >
  /** The recipe that an opt-in recipe restyles, by its own file name. */
  readonly variants?: Readonly<Record<string, string>> | undefined
  /** The recipe that an opt-in recipe is a piece of, by its own file name. */
  readonly parts?:
    | Readonly<
        Record<
          string,
          { readonly of: string; readonly components: readonly string[] }
        >
      >
    | undefined
  /** The opt-in recipes that an opt-in recipe contains, by its own file name. */
  readonly bundles?: Readonly<Record<string, readonly string[]>> | undefined
  /** Component family by recipe slug. */
  readonly families: ReadonlyMap<string, string>
}

export interface RecipeRecords {
  /** In the order to load them. */
  recipes: RecipeRecord[]
  violations: string[]
}

export interface ThemeStylesheets extends RecipeRecords {
  /** Import specifiers, the default palette first. */
  palettes: string[]
}

export function buildRecipeRecords(source: RecipeSource): RecipeRecords
export function readThemeStylesheets(
  repositoryRoot: string,
): Promise<ThemeStylesheets>
/** The records as the published collection has them, without the pieces. */
export function publishedRecipes(
  recipes: readonly RecipeRecord[],
): Omit<RecipeRecord, 'partOf' | 'components'>[]
export function checkPublishedStylesheets(
  dist: string,
  stylesheets: Pick<ThemeStylesheets, 'palettes' | 'recipes'>,
): Promise<string[]>
