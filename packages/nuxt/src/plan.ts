/**
 * Pure resolution plan for the Nuxt module. Kept free of `@nuxt/kit` so the
 * headless-versus-themed rules are unit-testable without booting Nuxt.
 */
import {
  headlessComponentNames,
  headlessComposableNames,
  themedComponentNames,
} from './.registries/auto-imports.generated.js'
import {
  headlessComponentRecipes,
  themedComponentRecipes,
} from './.registries/component-stylesheets.generated.js'

/** Package that headless components and composables import from. */
export const HEADLESS_PACKAGE = '@ghostvue/vue'
/** Optional package that themed wrappers and theme stylesheets come from. */
export const THEMES_PACKAGE = '@ghostvue/themes'
/** The themed components without the stylesheet the package entry imports. */
export const THEMES_COMPONENTS = '@ghostvue/themes/components'

/**
 * Which layer auto-imported `Ghost*` component tags resolve to.
 *
 * - `'headless'` (default): every tag resolves to `@ghostvue/vue`. No CSS.
 * - `'themed'`: tags with a themed wrapper resolve to `@ghostvue/themes`
 *   (which loads its base stylesheet); the few headless-only utilities
 *   (`GhostPortal`, `GhostVisuallyHidden`, ...) keep resolving to
 *   `@ghostvue/vue`. Requires `@ghostvue/themes` to be installed.
 * - `false`: register no components; use named imports instead.
 */
export type GhostVueNuxtComponents = 'headless' | 'themed' | false

/**
 * Stylesheet exported by `@ghostvue/themes` as `@ghostvue/themes/<name>.css`.
 * `default`, `calm`, `vibrant`, and `mono` are full themes; `tokens` is the
 * token custom properties alone.
 */
export type GhostVueNuxtStylesheet =
  'default' | 'calm' | 'vibrant' | 'mono' | 'tokens'

/** Every accepted stylesheet name, in documentation order. */
export const ghostVueNuxtStylesheets: readonly GhostVueNuxtStylesheet[] = [
  'default',
  'calm',
  'vibrant',
  'mono',
  'tokens',
]

/** Palettes that `@ghostvue/themes` ships. */
export type GhostVueNuxtPalette = 'default' | 'calm' | 'vibrant' | 'mono'

/** Theme attributes the module writes on `<html>` in the server response. */
export interface GhostVueNuxtTheme {
  /**
   * Written as `data-ghost-theme`. For a palette made with `defineTheme`, load
   * its file and set the attribute in `app.head` instead.
   *
   * @defaultValue `'default'`
   */
  palette?: GhostVueNuxtPalette
  /**
   * Written as `data-ghost-mode`. Leave it out to follow the visitor's system.
   */
  mode?: 'light' | 'dark'
  /** Written as `data-ghost-density`. Leave it out for the palette's own. */
  density?: 'compact' | 'comfortable' | 'spacious'
  /**
   * Leaves `data-ghost-mode` to the `@nuxtjs/color-mode` module, which sets the
   * visitor's stored choice before the first paint. List that module in
   * `modules`. Not together with `mode`.
   *
   * @defaultValue `false`
   */
  colorMode?: boolean
}

/** Options for the `ghostvue` key in `nuxt.config`. */
export interface GhostVueNuxtOptions {
  /**
   * Layer that auto-imported `Ghost*` components resolve to.
   *
   * @defaultValue `'headless'`
   */
  components?: GhostVueNuxtComponents
  /**
   * Auto-import the public `useGhost*` composables from `@ghostvue/vue`.
   * Lower-level helpers such as `useFocusScope` remain named imports.
   *
   * @defaultValue `true`
   */
  composables?: boolean
  /**
   * Theme stylesheets to add to `nuxt.options.css`. Nothing is injected by
   * default, so headless apps ship no GhostVue CSS. Requires
   * `@ghostvue/themes` when non-empty.
   *
   * `'auto'` loads the palette of `theme`, the shared base and only the recipes
   * of the components in use. It needs `components: 'themed'`.
   *
   * @defaultValue `[]`
   */
  css?: readonly GhostVueNuxtStylesheet[] | 'auto'
  /**
   * Writes the theme class and attributes on `<html>`, so the first response
   * already has the right colors. Values your app sets in
   * `app.head.htmlAttrs` win.
   */
  theme?: GhostVueNuxtTheme
  /**
   * Renders each `GhostLink` with an `href` inside the application as a
   * `NuxtLink`. A link with its own `as` keeps it.
   *
   * @defaultValue `false`
   */
  links?: boolean
}

/** One name the module registers, with the package it imports from. */
export interface GhostVueNuxtImport {
  readonly name: string
  readonly from: typeof HEADLESS_PACKAGE | typeof THEMES_PACKAGE
}

/** A component, with what `css: 'auto'` has to load for it. */
export interface GhostVueNuxtComponentImport {
  readonly name: string
  readonly from:
    typeof HEADLESS_PACKAGE | typeof THEMES_PACKAGE | typeof THEMES_COMPONENTS
  /** Stylesheets in loading order. Missing when the component needs none. */
  readonly css?: readonly string[]
}

/** What the module registers for a given set of options. */
export interface GhostVueNuxtPlan {
  readonly components: readonly GhostVueNuxtComponentImport[]
  readonly composables: readonly GhostVueNuxtImport[]
  /** Module specifiers appended to `nuxt.options.css`. */
  readonly css: readonly string[]
  /** Attributes for `<html>`, without the `ghost-theme` class. */
  readonly htmlAttrs?: Readonly<Record<string, string>>
  /** True when `@nuxtjs/color-mode` owns `data-ghost-mode`. */
  readonly colorMode: boolean
  /** True when the plan imports anything from `@ghostvue/themes`. */
  readonly requiresThemes: boolean
}

const THEME_VALUES = {
  palette: ['default', 'calm', 'vibrant', 'mono'],
  mode: ['light', 'dark'],
  density: ['compact', 'comfortable', 'spacious'],
  colorMode: [true, false],
} as const

const THEME_ATTRIBUTES = {
  palette: 'data-ghost-theme',
  mode: 'data-ghost-mode',
  density: 'data-ghost-density',
} as const

const quoted = (values: readonly unknown[]) =>
  values
    .map((value) => (typeof value === 'string' ? `'${value}'` : String(value)))
    .join(', ')

/**
 * Fills in the palette and rejects what the module does not know: an ignored
 * typo would show the wrong colors without a message.
 */
function resolveTheme(
  theme: GhostVueNuxtTheme,
): GhostVueNuxtTheme & { palette: GhostVueNuxtPalette } {
  // Runtime guard for untyped (JavaScript) nuxt.config files.
  const given: unknown = theme
  if (typeof given !== 'object' || given === null || Array.isArray(given)) {
    throw new TypeError(
      `[@ghostvue/nuxt] ghostvue.theme needs an object, for example { palette: 'calm' }.`,
    )
  }
  for (const [key, value] of Object.entries(given)) {
    if (!(key in THEME_VALUES)) {
      throw new TypeError(
        `[@ghostvue/nuxt] Unknown theme option ${JSON.stringify(key)}. Use one of: ${Object.keys(THEME_VALUES).join(', ')}.`,
      )
    }
    const values: readonly unknown[] =
      THEME_VALUES[key as keyof typeof THEME_VALUES]
    if (value !== undefined && !values.includes(value)) {
      throw new TypeError(
        `[@ghostvue/nuxt] Unknown theme.${key} ${JSON.stringify(value)}. Use one of: ${quoted(values)}.`,
      )
    }
  }
  if (theme.colorMode && theme.mode) {
    throw new TypeError(
      `[@ghostvue/nuxt] theme.mode and theme.colorMode both set data-ghost-mode. Keep mode: '${theme.mode}' for one fixed mode, or colorMode: true for the visitor's choice.`,
    )
  }
  return { ...theme, palette: theme.palette ?? 'default' }
}

/** `default.css` has the default palette and every recipe, `tokens.css` only the palette. */
const paletteSheet = (palette: GhostVueNuxtPalette) =>
  `${THEMES_PACKAGE}/${palette === 'default' ? 'tokens' : palette}.css`

const recipesOf = (
  record: Readonly<Record<string, readonly string[]>>,
  name: string,
) => (Object.hasOwn(record, name) ? record[name] : undefined)

/** The component's own import plus its stylesheets, as the themed resolver does it. */
function withStylesheets(name: string): GhostVueNuxtComponentImport {
  const themed = recipesOf(themedComponentRecipes, name)
  const recipes = themed ?? recipesOf(headlessComponentRecipes, name) ?? []
  const from = themed ? THEMES_COMPONENTS : HEADLESS_PACKAGE
  // The base is on every page already. Importing it here as well keeps it
  // before the recipes when a bundler splits the styles by page.
  return recipes.length === 0
    ? { name, from }
    : {
        name,
        from,
        css: [
          `${THEMES_PACKAGE}/base.css`,
          ...recipes.map((slug) => `${THEMES_PACKAGE}/recipes/${slug}.css`),
        ],
      }
}

/**
 * Resolves options to the exact components, composables, and stylesheets to
 * register. Each component name appears once, so the headless and themed
 * layers never register competing definitions for the same tag.
 *
 * @throws TypeError for an unknown `components` mode, stylesheet name or theme
 * value, so a typo fails the build instead of silently shipping a different
 * layer.
 */
export function planGhostVueNuxt(
  options: GhostVueNuxtOptions = {},
): GhostVueNuxtPlan {
  const mode = options.components ?? 'headless'
  // Runtime guard for untyped (JavaScript) nuxt.config files.
  const modes: readonly unknown[] = ['headless', 'themed', false]
  if (!modes.includes(mode)) {
    throw new TypeError(
      `[@ghostvue/nuxt] Unknown components mode ${JSON.stringify(mode)}. Use 'headless', 'themed', or false.`,
    )
  }
  const auto = options.css === 'auto'
  if (auto && mode !== 'themed') {
    throw new TypeError(
      `[@ghostvue/nuxt] ghostvue.css: 'auto' loads the styles of themed components. Set components: 'themed', or list the stylesheets instead.`,
    )
  }
  // Without its attribute on the page, no palette has colors.
  const { theme: given = auto ? {} : undefined } = options
  const theme = given === undefined ? undefined : resolveTheme(given)

  const themed = new Set(themedComponentNames)
  // Themed mode covers the union so a future themed-only wrapper still
  // registers; today every themed name also exists headless.
  const names =
    mode === 'themed'
      ? [...new Set([...headlessComponentNames, ...themedComponentNames])]
      : headlessComponentNames
  const components: GhostVueNuxtComponentImport[] =
    mode === false
      ? []
      : names.map((name) =>
          auto
            ? withStylesheets(name)
            : {
                name,
                from:
                  mode === 'themed' && themed.has(name)
                    ? THEMES_PACKAGE
                    : HEADLESS_PACKAGE,
              },
        )

  const composables: GhostVueNuxtImport[] =
    options.composables === false
      ? []
      : headlessComposableNames.map((name) => ({
          name,
          from: HEADLESS_PACKAGE,
        }))

  const css =
    auto && theme
      ? [`${THEMES_PACKAGE}/base.css`, paletteSheet(theme.palette)]
      : listStylesheets(options.css === 'auto' ? [] : options.css)
  if (theme && css.length > 0) {
    const sheets = [paletteSheet(theme.palette)]
    if (theme.palette === 'default')
      sheets.push(`${THEMES_PACKAGE}/default.css`)
    if (!sheets.some((sheet) => css.includes(sheet))) {
      throw new TypeError(
        `[@ghostvue/nuxt] theme.palette is '${theme.palette}', but ghostvue.css does not load it. Add '${theme.palette}' to css, or use css: 'auto'.`,
      )
    }
  }

  return {
    components,
    composables,
    css,
    ...(theme
      ? {
          htmlAttrs: Object.fromEntries(
            (['palette', 'mode', 'density'] as const).flatMap((key) =>
              theme[key] ? [[THEME_ATTRIBUTES[key], theme[key]]] : [],
            ),
          ),
        }
      : {}),
    colorMode: theme?.colorMode === true,
    requiresThemes:
      css.length > 0 ||
      components.some(({ from }) => from !== HEADLESS_PACKAGE),
  }
}

function listStylesheets(
  sheets: readonly GhostVueNuxtStylesheet[] = [],
): string[] {
  const known = new Set<string>(ghostVueNuxtStylesheets)
  const css: string[] = []
  for (const sheet of sheets) {
    if (!known.has(sheet)) {
      throw new TypeError(
        `[@ghostvue/nuxt] Unknown stylesheet ${JSON.stringify(sheet)}. Use one of: ${ghostVueNuxtStylesheets.join(', ')}.`,
      )
    }
    const specifier = `${THEMES_PACKAGE}/${sheet}.css`
    if (!css.includes(specifier)) css.push(specifier)
  }
  return css
}
