/** OKLCH hue in `[0, 360]` (`360` ≡ `0`), or a parseable sRGB/OKLCH/HSL CSS color. */
export type ColorSeed = number | string

export type ThemeDensity = 'compact' | 'comfortable' | 'spacious'
export type ElevationFlavor = 'subtle' | 'standard' | 'dramatic'
export type GradientFlavor = 'none' | 'subtle' | 'aurora'
export type InteractivityFlavor = 'none' | 'subtle' | 'expressive'
export type InkFlavor = 'fixed' | 'tinted'
export type PrintMode = 'mode' | 'light'

/** Tokens that `overrides` can set. */
export type ThemeOverrideToken =
  | 'surface.bg'
  | 'surface.fg'
  | 'surface.subtle.bg'
  | 'surface.muted.bg'
  | 'surface.inverse.bg'
  | 'surface.inverse.fg'
  | 'elevation.1.bg'
  | 'elevation.2.bg'
  | 'elevation.3.bg'
  | 'elevation.4.bg'
  | 'elevation.5.bg'
  | 'text.default'
  | 'text.muted'
  | 'text.subtle'
  | 'text.inverse'
  | 'text.primary'
  | 'border.default'
  | 'border.muted'
  | 'border.strong'
  | 'border.hairline'
  | 'border.primary'
  | 'border.focus'
  | 'control.border'

/** Exact colors for one token. Both modes are required. */
export interface ThemeColorOverride {
  light: string
  dark: string
}

export interface DefineThemeInput {
  /** `data-ghost-theme` value. Kebab-case. Not `default`. */
  name: string
  primary: ColorSeed
  /** Neutral hue/color, or the string `'none'` for chroma 0. Default: primary hue, low chroma. */
  neutralTint?: ColorSeed
  /** Defaults: current `default` theme status seeds (not derived from primary). */
  status?: {
    success?: ColorSeed
    warning?: ColorSeed
    danger?: ColorSeed
    info?: ColorSeed
  }
  /** `0` sharp → `1` designed (including pill). Default `1`. */
  roundness?: number
  /** Unset `data-ghost-density` under this theme. Default `'comfortable'`. */
  density?: ThemeDensity
  /** Unitless duration scale. Default `1`. */
  motionIntensity?: number
  /** Shadow/lift recipe. Default `'standard'`. */
  elevation?: ElevationFlavor
  /** `gradient.accent` / aurora recipe. Default `'subtle'`. */
  gradient?: GradientFlavor
  /** Spotlight glow recipe. Default `'subtle'` (authored default tokens). */
  interactivity?: InteractivityFlavor
  /**
   * Whether text, focus and inverse-surface colors follow the neutral hue.
   * `'fixed'` keeps the library's slate ink; `'tinted'` moves it onto
   * `neutralTint` at the same lightness (no hue with `neutralTint: 'none'`).
   * Default `'fixed'`.
   */
  ink?: InkFlavor
  /**
   * What a page prints. `'mode'` keeps an explicit `data-ghost-mode` in print;
   * `'light'` prints the light palette whatever mode is set. Default `'mode'`.
   */
  print?: PrintMode
  /**
   * Hue of the five heatmap shades, `--ghost-chart-scale-0` to `-4`: an OKLCH hue
   * or a CSS color that gives its hue. The shades keep the contrast of the
   * default blue ones, so they are not the exact color. A nearly gray color
   * throws. Default: the same blue as in every theme.
   */
  chartScaleHue?: ColorSeed
  /**
   * Exact colors for named surface, text and border tokens, applied before the
   * contrast checks. Generated text is re-picked to stay readable on them; an
   * override that is itself unreadable throws. Colors must be in sRGB, and
   * opaque except on `control.border` and on borders other than `border.focus`,
   * which also sets the focus ring.
   */
  overrides?: Partial<Record<ThemeOverrideToken, ThemeColorOverride>>
  /**
   * CSS `font-family` list for this theme, such as `'"Inter", system-ui, sans-serif'`.
   * Sets `--ghost-type-family-sans` and `--ghost-action-label-family`. Quoted
   * names or plain identifiers only; `;`, braces, `<`, `>`, backslashes,
   * parentheses, and newlines throw. Does not load the font. Default: the
   * system UI sans stack.
   */
  fontFamily?: string
  /**
   * CSS `font-family` list for the code face, such as
   * `'"JetBrains Mono", ui-monospace, monospace'`. Sets only
   * `--ghost-type-family-mono` (prose inline code, bare `pre`, `kbd`, and the
   * code block). Validated like `fontFamily`. Unrelated to the `mono` flagship
   * palette. Does not load the font. Default: the system monospace stack.
   */
  monoFamily?: string
}

export interface DefinedThemeToken {
  name: string
  type: string
  tier: string
  description: string
  value: { light: string; dark: string }
  cssVar?: string
}

export interface DefinedTheme {
  name: string
  /** Full, self-contained token sheet. */
  css: string
  /**
   * The same palette as a difference sheet for
   * `@ghostvue/themes/palettes/shared.css`: only the declarations the shared
   * sheet does not make, in `@layer ghostvue-theme.palette`. Starts with a
   * stamp naming the shared sheet it was computed against; verify it with
   * {@link checkPaletteSheet} after upgrading.
   */
  paletteCss: string
  tokens: DefinedThemeToken[]
  manifest: {
    schemaVersion: string
    source: 'generated'
    package: string
    theme: string
    modes: string[]
    densities: string[]
    defaultDensity: string
    tokens: DefinedTheme['tokens']
  }
}

export type FlagshipThemeName = 'calm' | 'vibrant' | 'mono'

export const flagshipThemes: readonly FlagshipThemeName[]

export const FLAGSHIP_THEME_INPUTS: readonly DefineThemeInput[]

export class DefineThemeError extends Error {
  name: 'DefineThemeError'
}

/**
 * Generates a theme. Returns CSS scoped to `[data-ghost-theme='name']`.
 * Throws {@link DefineThemeError} on invalid input or unfixable WCAG AA misses.
 */
export function defineTheme(input: DefineThemeInput): DefinedTheme

/**
 * First 16 hex digits of the SHA-256 of the shared palette sheet
 * (`@ghostvue/themes/palettes/shared.css`) that this package version ships.
 * Every `paletteCss` stamp names it.
 */
export const sharedSheetHash: string

/**
 * Throws {@link DefineThemeError}, naming both hashes, when `css` has no
 * shared-sheet stamp or was generated for a different shared sheet than
 * {@link sharedSheetHash}. Run it in CI on checked-in `paletteCss` sheets.
 */
export function checkPaletteSheet(css: string): void
