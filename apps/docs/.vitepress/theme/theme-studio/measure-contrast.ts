import {
  contrastPairs,
  evaluateContrast,
  evaluateMenuDangerContrast,
  evaluatePlainContrast,
  evaluateRaisedPlainContrast,
  evaluateSoftContrast,
  evaluateSolidContrast,
  flattenColor,
  FOCUS_CONTRAST_PAIR,
  RECESSED_TEXT_PAIRS,
  WCAG_AA_GRAPHICS,
  type ContrastPair,
  type ContrastResult,
} from '../../../../../packages/themes/scripts/lib/contrast'
import type { DefinedTheme } from '../../../../../packages/themes/scripts/lib/define-theme'

type Tokens = DefinedTheme['tokens']

/** The contrast of two colors that the theme puts on or next to each other. */
export interface MeasuredPair {
  /**
   * What is looked at: a token such as `text.muted`, or a treatment and its
   * tone, such as `solid.primary`.
   */
  subject: string
  /**
   * The token behind or next to it, or the state, such as `pressed`. On a raised
   * surface that is `pressed over elevation.4.bg`.
   */
  part: string
  mode: 'light' | 'dark'
  color: string
  background: string
  ratio: number
  needed: number
  /** Lc, negative for light text. Extra information that decides nothing. */
  apca: number
}

/**
 * Measures everything in a theme that the report covers. The colors come from
 * the tokens and not from the preview, which shows one mode and few states.
 */
export function measureContrast({
  tokens,
  css,
}: Pick<DefinedTheme, 'tokens' | 'css'>): MeasuredPair[] {
  const readable = withAccents(tokens, css)
  return [
    ...evaluateContrast(flattenFieldEdge(tokens), pairsOf(tokens)).map((row) =>
      toPair(row, row.fg, row.bg),
    ),
    ...composed('solid', evaluateSolidContrast(tokens)),
    ...composed('soft', evaluateSoftContrast(readable)),
    ...composed('plain', evaluatePlainContrast(readable)),
    ...composed('plain', evaluateRaisedPlainContrast(readable)),
    ...evaluateMenuDangerContrast(tokens).map((row) =>
      toPair(row, 'menu.danger', stateOf(row)),
    ),
  ]
}

/**
 * The recipes draw soft, outline and ghost buttons in the fill of the solid one,
 * unless an exact fill is hard to read there. Then the stylesheet has another
 * color for them, for the mode or modes in which that is so.
 */
function withAccents(tokens: Tokens, css: string): Tokens {
  return tokens.map((token) => {
    const tone = /^action\.(\w+)\.bg$/.exec(token.name)?.[1]
    if (!tone) return token
    const accentIn = (mode: 'light' | 'dark'): string | undefined =>
      new RegExp(
        `--_ghost-accent-${tone}: [^;]*--_ghost-${mode}, (#[\\da-f]{6})\\)`,
      ).exec(css)?.[1]
    const { light, dark } = token.value
    return {
      ...token,
      value: {
        light: accentIn('light') ?? light,
        dark: accentIn('dark') ?? dark,
      },
    }
  })
}

function pairsOf(tokens: Tokens): ContrastPair[] {
  return [
    ...contrastPairs(tokens)
      // The solid buttons have these colors, as a gradient and with states.
      .filter(({ fg }) => !/^action\.(?:primary|neutral|danger)\./.test(fg))
      // The recipes put no label on these.
      .filter(({ bg }) => !/^action\..*\.(?:hover|active)$/.test(bg))
      // For the built-in palettes, series colors are held to the minimum of
      // text. Lines and bars need less, and chart text has the text color.
      .map((pair) =>
        pair.fg.startsWith('chart.series.')
          ? { ...pair, minimum: WCAG_AA_GRAPHICS }
          : pair,
      ),
    ...RECESSED_TEXT_PAIRS,
    FOCUS_CONTRAST_PAIR,
  ]
}

/** `evaluateContrast` skips translucent colors, which this edge can have. */
function flattenFieldEdge(tokens: Tokens): Tokens {
  const page = tokens.find(({ name }) => name === 'surface.bg')?.value
  if (!page) return tokens
  return tokens.map((token) =>
    token.name === 'control.border'
      ? {
          ...token,
          value: {
            light: flattenColor(token.value.light, page.light),
            dark: flattenColor(token.value.dark, page.dark),
          },
        }
      : token,
  )
}

/** Rows of a button treatment. Their text is named like `soft primary text`. */
function composed(
  treatment: 'solid' | 'soft' | 'plain',
  rows: readonly ContrastResult[],
): MeasuredPair[] {
  return rows.flatMap((row) => {
    const tone = /primary|neutral|danger/.exec(row.fg)?.[0] ?? ''
    const state = stateOf(row)
    // The recipe has a look for it, but no component drags a button.
    if (state === 'dragged') return []
    return [toPair(row, `${treatment}.${tone}`, state)]
  })
}

/**
 * The state is in parentheses, such as `soft primary fill (hover)`, and a raised
 * surface comes after it.
 */
function stateOf({ bg }: ContrastResult): string {
  const [, state = 'rest', over = ''] = /\((.+)\)( over .+)?$/.exec(bg) ?? []
  return state + over
}

function toPair(
  row: ContrastResult,
  subject: string,
  part: string,
): MeasuredPair {
  return {
    subject,
    part,
    mode: row.mode,
    color: row.fgValue,
    background: row.bgValue,
    ratio: row.wcag,
    needed: row.minimum,
    apca: row.apca,
  }
}
