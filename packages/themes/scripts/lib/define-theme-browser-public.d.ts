/**
 * `defineTheme` for browsers: the same input, output and errors as
 * `@ghostvue/themes/define`, for live previews. Production pages should still
 * ship generated CSS that is present before first paint.
 */
export { defineTheme, DefineThemeError } from './define.js'
export type {
  ColorSeed,
  DefinedTheme,
  DefinedThemeToken,
  DefineThemeInput,
  ElevationFlavor,
  GradientFlavor,
  InkFlavor,
  InteractivityFlavor,
  PrintMode,
  ThemeColorOverride,
  ThemeDensity,
  ThemeOverrideToken,
} from './define.js'
