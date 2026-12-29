import type { CompiledToken, TokenManifest } from './compile-tokens.js'
import type { ContrastPair } from './contrast.js'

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
   * `undefined` is the same as omitting it.
   */
  fontFamily?: string | undefined
  /**
   * CSS `font-family` list for the code face, such as
   * `'"JetBrains Mono", ui-monospace, monospace'`. Sets only
   * `--ghost-type-family-mono` (prose inline code, bare `pre`, `kbd`, and the
   * code block). Validated like `fontFamily`. Unrelated to the `mono` flagship
   * palette. Does not load the font. Default: the system monospace stack.
   * `undefined` is the same as omitting it.
   */
  monoFamily?: string | undefined
}

export interface DefinedTheme {
  name: string
  css: string
  /** Stamped difference sheet for the shared palette sheet. */
  paletteCss: string
  tokens: TokenManifest['tokens']
  manifest: TokenManifest
}

export type FlagshipThemeName = 'calm' | 'vibrant' | 'mono'

export const flagshipThemes: readonly FlagshipThemeName[]

export const FLAGSHIP_THEME_INPUTS: readonly DefineThemeInput[]

export class DefineThemeError extends Error {
  name: 'DefineThemeError'
}

export function applyContrastAdjustments(
  tokens: CompiledToken[],
  pairs?: readonly ContrastPair[],
): CompiledToken[]

export function defineTheme(input: DefineThemeInput): DefinedTheme

export const sharedSheetHash: string

export function checkPaletteSheet(css: string): void

/** Build-time view of the built-in palettes' full, shared, and difference sheets. */
export function builtInPaletteSheets(): {
  shared: string
  full: Record<string, string>
  differences: Record<string, string>
}
