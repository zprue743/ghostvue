import type { CompiledToken, TokenManifest } from './compile-tokens.js'

/** OKLCH hue in `[0, 360]` (`360` ≡ `0`), or a parseable sRGB/OKLCH/HSL CSS color. */
export type ColorSeed = number | string

export type ThemeDensity = 'compact' | 'comfortable' | 'spacious'
export type ElevationFlavor = 'subtle' | 'standard' | 'dramatic'
export type GradientFlavor = 'none' | 'subtle' | 'aurora'
export type InteractivityFlavor = 'none' | 'subtle' | 'expressive'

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
