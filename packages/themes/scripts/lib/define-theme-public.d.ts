/** OKLCH hue in `[0, 360]` (`360` ≡ `0`), or a parseable sRGB/OKLCH/HSL CSS color. */
export type ColorSeed = number | string

export type ThemeDensity = 'compact' | 'comfortable' | 'spacious'
export type ElevationFlavor = 'subtle' | 'standard' | 'dramatic'
export type GradientFlavor = 'none' | 'subtle' | 'aurora'
export type InteractivityFlavor = 'none' | 'subtle' | 'expressive'
export type InkFlavor = 'fixed' | 'tinted'
export type PrintMode = 'mode' | 'light'

/** Tokens that `overrides` gives an exact color for each mode. */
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
  | `action.${'primary' | 'neutral' | 'danger'}.${'bg' | 'fg'}`
  | `chart.series.${0 | 1 | 2 | 3}`
  | 'material.glass.bg'

/** Exact colors for one token. Both modes are required. */
export interface ThemeColorOverride {
  light: string
  dark: string
}

/** The points of a `cubic-bezier()`. x is from 0 to 1, and y from -1 to 2. */
export type ThemeEasing = readonly [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
]

/** A spring that comes to rest within 2 seconds. Its duration follows from it. */
export interface ThemeSpring {
  /** Up to 2000. */
  stiffness: number
  damping: number
  /** Default `1`. */
  mass?: number
}

/**
 * Tokens with one value for both modes. A length is one number and its unit;
 * `var()`, `calc()` and other CSS text throw, and so does a value outside the
 * range.
 */
export interface ThemeValueOverrides {
  /** `0.625rem` to `2rem`. */
  'type.size.xs'?: string
  /** `0.625rem` to `2rem`. */
  'type.size.sm'?: string
  /** `0.625rem` to `2rem`. */
  'type.size.md'?: string
  /** `0.625rem` to `2rem`. */
  'type.size.lg'?: string
  /** `0.625rem` to `6rem`. The default grows with the window; an exact size does not. */
  'type.size.xl'?: string
  /** `0.625rem` to `6rem`. The default grows with the window; an exact size does not. */
  'type.size.2xl'?: string
  /** `0.625rem` to `6rem`. The default grows with the window; an exact size does not. */
  'type.size.3xl'?: string
  /** 100 to 900. */
  'type.weight.regular'?: number
  /** 100 to 900. */
  'type.weight.medium'?: number
  /** 100 to 900. */
  'type.weight.semibold'?: number
  /** 100 to 900. */
  'type.weight.bold'?: number
  /** 100 to 900. */
  'action.label.weight'?: number
  /** `-0.1em` to `0.25em`. */
  'type.letter.tight'?: string
  /** `-0.1em` to `0.25em`. */
  'type.letter.normal'?: string
  /** `-0.1em` to `0.25em`. */
  'type.letter.wide'?: string
  /** `-0.1em` to `0.25em`. */
  'action.label.letter'?: string
  /** 1 to 2. */
  'type.line.tight'?: number
  /** 1 to 2. */
  'type.line.snug'?: number
  /** 1 to 2. */
  'type.line.normal'?: number
  /** 1 to 2. */
  'action.label.line'?: number
  /** OpenType tags with whole numbers from 0 to 99, such as `{ kern: 1, ss01: 1 }`. */
  'type.feature.default'?: Readonly<Record<string, number>>
  'motion.easing.standard'?: ThemeEasing
  /** `motion.enter.easing` follows it unless set. */
  'motion.easing.decelerate'?: ThemeEasing
  /** `motion.exit.easing` follows it unless set. */
  'motion.easing.accelerate'?: ThemeEasing
  'motion.enter.easing'?: ThemeEasing
  'motion.exit.easing'?: ThemeEasing
  'motion.spring.gentle'?: ThemeSpring
  'motion.spring.snappy'?: ThemeSpring
  'motion.spring.bouncy'?: ThemeSpring
  'interactive.leave.spring'?: ThemeSpring
  /** `0rem` to `2rem`. */
  'motion.translate'?: string
  /** 0.9 to 1. */
  'motion.scale'?: number
  /** 0.9 to 1. */
  'motion.press.scale'?: number
  /** 0 to 0.16. */
  'state.layer.hover'?: number
  /** 0 to 0.16. */
  'state.layer.press'?: number
  /** 0 to 0.16. */
  'state.layer.selected'?: number
  /** 0 to 0.16. */
  'state.layer.dragged'?: number
  /** 0 to 0.12. */
  'state.mix.soft'?: number
  /** 0 to 1. */
  'state.mix.border'?: number
  /** `0.125rem` to `1.5rem`, and at most the thumb of the same size. */
  'track.thickness.sm'?: string
  /** `0.125rem` to `1.5rem`, and at most the thumb of the same size. */
  'track.thickness.md'?: string
  /** `0.125rem` to `1.5rem`, and at most the thumb of the same size. */
  'track.thickness.lg'?: string
  /** `0.5rem` to `1.5rem`, and at least the thickness of the same size. */
  'track.thumb.sm'?: string
  /** `0.5rem` to `1.5rem`, and at least the thickness of the same size. */
  'track.thumb.md'?: string
  /** `0.5rem` to `1.5rem`, and at least the thickness of the same size. */
  'track.thumb.lg'?: string
  /** `0rem` to `4rem`. */
  'material.glass.blur'?: string
  /** 0 to 3. */
  'material.glass.saturate'?: number
  /** 0 to 0.2. */
  'material.glass.noise.opacity'?: number
  /** 0 to 0.2. */
  'material.grain.noise.opacity'?: number
  /** 0.3 to 1. */
  'action.disabled.opacity'?: number
  /** 0 to 1. */
  'action.spinner.opacity'?: number
  /** `0.75em` to `2em`. */
  'action.icon.size'?: string
  /** `0.75em` to `2em`. */
  'action.spinner.size'?: string
  /** `1px` to `4px`. */
  'action.spinner.width'?: string
  /** `0.5px` to `4px`, on high-density screens too. */
  'border.hairline.width'?: string
  /** `2px` to `6px`. */
  'focus.ring.width'?: string
  /** `0px` to `6px`. */
  'focus.ring.offset'?: string
  /** 0 to 15. */
  'interactive.tilt.max'?: number
  /** `0px` to `16px`. */
  'interactive.magnetic.distance'?: string
  /** `1rem` to `20rem`. */
  'interactive.lens.size'?: string
  /** `0rem` to `1rem`. */
  'space.inset.2xs'?: string
}

export type ThemeOverrides = Partial<
  Record<ThemeOverrideToken, ThemeColorOverride>
> &
  ThemeValueOverrides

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
   * Exact values for named tokens: a color for each mode, or one value for both.
   * Applied before the contrast checks. Generated text is re-picked to stay
   * readable on a color set here; a color that is itself unreadable throws.
   * Colors must be in sRGB, and opaque except on `control.border`,
   * `material.glass.bg` and borders other than `border.focus`, which also sets
   * the focus ring.
   */
  overrides?: ThemeOverrides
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

/** One reason why {@link defineTheme} threw. */
export type DefineThemeFailure =
  | {
      kind: 'value'
      /**
       * The input that is wrong, such as `roundness`, `status` or `overrides`.
       * Empty when `defineTheme` did not get an object.
       */
      input: string
      /** The entry in it: `info`, or a token such as `type.size.md`. */
      key?: string
      /** For a color with `light` and `dark`. Each wrong one is a failure. */
      mode?: 'light' | 'dark'
      message: string
    }
  | {
      kind: 'contrast'
      token: string
      /** The token behind it, or next to it. */
      against: string
      mode: 'light' | 'dark'
      /** The two colors that were compared, as hex. */
      color: string
      background: string
      /** Contrast ratios. `measured` is not rounded. */
      measured: number
      needed: number
      message: string
    }

export class DefineThemeError extends Error {
  name: 'DefineThemeError'
  /**
   * Every wrong value or, once all values are valid, every pair of colors that
   * is too close. Empty for {@link checkPaletteSheet}. The wording of messages
   * can change in any release.
   */
  readonly failures: readonly DefineThemeFailure[]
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
