import type {
  DefinedTheme,
  DefineThemeError,
  DefineThemeInput,
  ThemeColorOverride,
} from '../../../../../packages/themes/scripts/lib/define-theme'
import { measureContrast, type MeasuredPair } from './measure-contrast'

/** Hex colors of the generated theme by token, such as `action.primary.bg`. */
export type ThemeColors = Readonly<
  Partial<Record<string, Readonly<ThemeColorOverride>>>
>

export type ThemeFailure = DefineThemeError['failures'][number]

/** What the settings make: a theme, or the reasons why they make none. */
export type ThemeAnswer =
  | {
      css: string
      paletteCss: string
      colors: ThemeColors
      contrast: readonly MeasuredPair[]
    }
  | { failures: readonly ThemeFailure[] }

/**
 * Generates a theme and keeps what the Studio shows. The worker passes the
 * browser build of `defineTheme`. Everything returned can go through a message.
 */
export function generateTheme(
  defineTheme: (input: DefineThemeInput) => DefinedTheme,
  settings: DefineThemeInput,
): ThemeAnswer {
  try {
    const theme = defineTheme(settings)
    const { css, paletteCss, tokens } = theme
    return {
      css,
      paletteCss,
      colors: Object.fromEntries(
        tokens
          .filter(({ type, tier }) => type === 'color' && tier === 'semantic')
          .flatMap(({ name, value }) => {
            const light = toHexColor(value.light)
            const dark = toHexColor(value.dark)
            return light && dark ? [[name, { light, dark }]] : []
          }),
      ),
      contrast: measureContrast(theme),
    }
  } catch (error) {
    if (isDefineThemeError(error) && error.failures.length > 0) {
      return { failures: error.failures }
    }
    // Settings are saved, so an error that stopped the Studio would come back
    // with each reload. As a message, it can be undone.
    const reason = error instanceof Error ? error.message : String(error)
    const message = `Undo your last change to go on. The reason: ${reason}`
    return { failures: [{ kind: 'value', input: '', message }] }
  }
}

function isDefineThemeError(error: unknown): error is DefineThemeError {
  return error instanceof Error && error.name === 'DefineThemeError'
}

const OKLCH =
  /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)\s*)?\)$/

/**
 * The color picker takes only hex, and a few generated colors, such as the thin
 * edge of a panel, are `oklch()` with an opacity. Any other notation gives
 * `undefined`.
 */
export function toHexColor(color: string): string | undefined {
  if (/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(color)) return color.toLowerCase()
  const match = OKLCH.exec(color)
  if (!match) return undefined
  const [lightness = 0, chroma = 0, hue = 0, alpha = 1] = match
    .slice(1)
    .map((part: string | undefined) => (part === undefined ? 1 : Number(part)))

  // The matrices of the CSS Color 4 specification for OKLab to linear sRGB.
  const angle = (hue * Math.PI) / 180
  const a = chroma * Math.cos(angle)
  const b = chroma * Math.sin(angle)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const channels = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((linear) =>
    linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055,
  )
  if (alpha < 1) channels.push(alpha)
  return `#${channels
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, channel)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}
