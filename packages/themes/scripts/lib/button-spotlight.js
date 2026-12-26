/**
 * Spotlight glow colors for solid buttons (ADR 0009, "Amendment: glow on solid
 * buttons"). The default glow has the color of the primary fill, so on a solid
 * button it cannot be seen. Each solid tone gets a color that stands out from
 * its own fill and leaves the label readable.
 */
import { formatHex, parse, wcagContrast } from 'culori'

import {
  extractGradientStopColors,
  TOKEN_MODES,
  WCAG_AA_NORMAL_TEXT,
} from './contrast.js'

/** Tones of the solid `GhostButton`. */
export const BUTTON_SPOTLIGHT_TONES = ['primary', 'neutral', 'danger']

/** The token that holds the glow color of each tone. */
export const BUTTON_SPOTLIGHT_TOKENS = BUTTON_SPOTLIGHT_TONES.map(
  (tone) => `action.${tone}.spotlight`,
)

/** Lowest contrast between the fill with and without the glow's peak. */
export const SPOTLIGHT_MIN_CONTRAST = 1.1

const BLACK = '#000000'
const WHITE = '#ffffff'

/** Paints `color` over `base` the way the browser does, in sRGB. */
function paint(base, color, opacity) {
  const from = parse(base)
  const to = parse(color)
  const mix = (channel) => from[channel] * (1 - opacity) + to[channel] * opacity
  return { mode: 'rgb', r: mix('r'), g: mix('g'), b: mix('b') }
}

function tokenReader(tokens, mode) {
  const byName = new Map(tokens.map((token) => [token.name, token]))
  return (name) => {
    const token = byName.get(name)
    if (!token) throw new Error(`Missing token "${name}"`)
    return token.value[mode]
  }
}

/**
 * Contrast of a glow color at its peak on a hovered solid button: the label on
 * the fill, and the fill against the same fill without the glow. Both are the
 * lowest over the stops of the tone's fill. The hover layer has the label's
 * color and is painted over the glow.
 */
export function measureButtonSpotlight(tokens, tone, mode, color) {
  const read = tokenReader(tokens, mode)
  const label = read(`action.${tone}.fg`)
  const stops = extractGradientStopColors(read(`gradient.action.${tone}`))
  if (stops.length === 0) throw new Error(`No fill for action "${tone}"`)
  const peak =
    Number(read('interactive.spotlight.opacity')) *
    Number(read('motion.intensity'))
  const layer = Number(read('state.layer.hover'))
  const ratios = stops.map((stop) => {
    const plain = paint(stop, label, layer)
    const glowing = paint(formatHex(paint(stop, color, peak)), label, layer)
    return {
      label: wcagContrast(label, glowing),
      fill: wcagContrast(plain, glowing),
    }
  })
  return {
    label: Math.min(...ratios.map((ratio) => ratio.label)),
    fill: Math.min(...ratios.map((ratio) => ratio.fill)),
  }
}

/**
 * The glow color for one tone and mode. Tries the color that moves the fill
 * away from the label first, then the label's side in full and in weaker
 * grays, and takes the first that meets both limits. When none does, as with
 * a very low spotlight opacity, the label comes first: the most visible color
 * that keeps it readable, or the one away from the label.
 */
export function pickButtonSpotlight(tokens, tone, mode) {
  const label = tokenReader(tokens, mode)(`action.${tone}.fg`)
  const lightLabel = wcagContrast(label, BLACK) >= wcagContrast(label, WHITE)
  const [away, toward] = lightLabel ? [BLACK, WHITE] : [WHITE, BLACK]
  const candidates = [
    away,
    ...[1, 0.8, 0.6, 0.4, 0.2].map((strength) =>
      formatHex(paint(away, toward, strength)),
    ),
  ].map((color) => ({
    color,
    ...measureButtonSpotlight(tokens, tone, mode, color),
  }))
  const readable = candidates.filter(
    (candidate) => candidate.label >= WCAG_AA_NORMAL_TEXT,
  )
  const best =
    readable.find((candidate) => candidate.fill >= SPOTLIGHT_MIN_CONTRAST) ??
    readable.sort((left, right) => right.fill - left.fill)[0]
  return best?.color ?? away
}

/** Sets every `action.<tone>.spotlight` token to the picked color. */
export function applyButtonSpotlights(tokens) {
  for (const tone of BUTTON_SPOTLIGHT_TONES) {
    const token = tokens.find(
      (entry) => entry.name === `action.${tone}.spotlight`,
    )
    if (!token) continue
    for (const mode of TOKEN_MODES) {
      token.value[mode] = pickButtonSpotlight(tokens, tone, mode)
    }
  }
  return tokens
}
