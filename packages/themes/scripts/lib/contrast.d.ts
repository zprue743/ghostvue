export const WCAG_AA_NORMAL_TEXT: number
export const WCAG_AA_GRAPHICS: number
/** Lowest contrast between two neighboring levels of the chart scale. */
export const CHART_LEVEL_STEP: number
export const TOKEN_MODES: readonly ['light', 'dark']

export interface ContrastPair {
  fg: string
  bg: string
  reason: string
  /** Lowest passing WCAG 2 ratio for this pair. */
  minimum: number
}

/** Status text and edge of a file upload item with a `data-tone`. */
export const UPLOAD_TONE_PAIRS: readonly ContrastPair[]
/** Text on recessed fills, which `defineTheme` checks when it has overrides. */
export const RECESSED_TEXT_PAIRS: readonly ContrastPair[]
/** The focus color on the page, which `defineTheme` checks with overrides. */
export const FOCUS_CONTRAST_PAIR: ContrastPair

export interface ContrastResult extends ContrastPair {
  mode: 'light' | 'dark'
  fgValue: string
  bgValue: string
  wcag: number
  apca: number
  passesWcagAa: boolean
}

export function isHexColor(value: unknown): value is string

export function extractGradientStopColors(gradientCss: string): string[]

export function contrastPairs(
  tokens: { name: string; tier: string; type: string }[],
): ContrastPair[]

export function evaluateContrast(
  tokens: {
    name: string
    tier: string
    type: string
    value: { light: string; dark: string }
  }[],
  pairs?: readonly ContrastPair[],
): ContrastResult[]

/** One message for each chart level whose shade breaks the order of the scale. */
export function chartScaleOrderFailures(
  tokens: { name: string; value: { light: string; dark: string } }[],
): string[]

/** Share of the action tone in soft Button and Badge text. */
export const SOFT_TEXT_TONE_SHARE: number

/** Contrast of composed soft Button and Badge text in every state. */
export function evaluateSoftContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
  toneShare?: number,
): ContrastResult[]

/** Share of the action tone in outline and ghost Button text outside rest. */
export const PLAIN_STATE_TEXT_TONE_SHARE: number

/** Contrast of outline and ghost Button text in every state. */
export function evaluatePlainContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
  toneShare?: number,
): ContrastResult[]

/** The surfaces of cards, menus and dialogs. */
export const RAISED_SURFACES: readonly string[]

/** The page and the raised surfaces. */
export const PLAIN_SURFACES: readonly string[]

/** Why a fill is also checked as a text color. */
export const BUTTON_TEXT_REASON: string

/** The color that takes the place of an exact button fill outside of buttons. */
export interface ButtonAccent {
  cssVar: string
  /** A hex color, or a reference to the fill in a mode that uses the fill. */
  value: Record<'light' | 'dark', string>
}

/**
 * Contrast of outline and ghost Button text at rest on the page and on raised
 * surfaces, by the tokens it comes from.
 */
export function evaluateButtonTextContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
  accents?: readonly ButtonAccent[],
): ContrastResult[]

/** The same on the surfaces of cards, menus and dialogs. */
export function evaluateRaisedPlainContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
): ContrastResult[]

/** Where the label of a solid Button starts and ends in the height of its fill. */
export const SOLID_LABEL_SPAN: readonly [start: number, end: number]

/** Contrast of the label of a solid Button in every state. */
export function evaluateSolidContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
): ContrastResult[]

/** Contrast of a danger menu item at rest, focused and hovered. */
export function evaluateMenuDangerContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
  textToken?: string,
): ContrastResult[]

/** Contrast of body text on `material.glass.bg` painted over the page. */
export function evaluateGlassContrast(
  tokens: { name: string; value: { light: unknown; dark: unknown } }[],
): ContrastResult[]

export function formatContrastReport(results: ContrastResult[]): string

/** `color-mix(in oklab, first share, second)` as a hex color. */
export function mixOklab(first: string, share: number, second: string): string

/** An opaque or translucent color as it is painted over `backdrop`, as hex. */
export function flattenColor(color: string, backdrop: string): string
