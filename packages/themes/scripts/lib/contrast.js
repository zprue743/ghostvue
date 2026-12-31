import {
  converter,
  formatHex,
  parse,
  wcagContrast,
  wcagLuminance,
} from 'culori'

import { apcaContrast } from './apca.js'

export const WCAG_AA_NORMAL_TEXT = 4.5
/** WCAG 2 AA minimum for graphics and for adjacent colors (1.4.11). */
export const WCAG_AA_GRAPHICS = 3
export const TOKEN_MODES = ['light', 'dark']

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export function isHexColor(value) {
  return typeof value === 'string' && HEX.test(value)
}

/** Lowest contrast between two neighboring levels of the chart scale. */
export const CHART_LEVEL_STEP = 1.7

/** The shades of the chart scale, from the lowest level to the highest. */
function scaleLevels(names) {
  return names
    .filter((name) => /^chart\.scale\.\d+$/.test(name))
    .sort((left, right) => left.localeCompare(right, 'en', { numeric: true }))
}

/**
 * Semantic text/background pairs that must meet WCAG 2 AA.
 * Includes `text.*` on the canvas and every `*.fg` with a matching `*.bg`
 * (plus hover/active backgrounds). Chart series colors are held to the text
 * minimum on the canvas, and to the graphics minimum on a muted surface and
 * against the next series, including the wrap from the last to the first.
 * The resting border of form controls is held to the graphics minimum.
 * The levels of the chart scale need readable text on each of them, and neighbors
 * that can be told apart side by side.
 *
 * @param {{ name: string, tier: string, type: string }[]} tokens
 */
export function contrastPairs(tokens) {
  const names = new Set(tokens.map((token) => token.name))
  const pairs = []
  const seen = new Set()

  const add = (fg, bg, reason, minimum = WCAG_AA_NORMAL_TEXT) => {
    const key = `${fg} on ${bg}`
    if (seen.has(key) || !names.has(fg) || !names.has(bg)) return
    seen.add(key)
    pairs.push({ fg, bg, reason, minimum })
  }

  add('surface.fg', 'surface.bg', 'surface')
  add('surface.inverse.fg', 'surface.inverse.bg', 'surface')
  // Start-side chat bubbles; end-side bubbles are action.primary.fg/bg below.
  add('surface.fg', 'surface.muted.bg', 'chat bubble')
  add('control.border', 'surface.bg', 'form control edge', WCAG_AA_GRAPHICS)

  for (const token of tokens) {
    if (token.tier === 'semantic' && token.type === 'gradient') {
      const match = token.name.match(/^gradient\.action\.([^.]+)$/)
      if (match) {
        add(`action.${match[1]}.fg`, token.name, 'fg/rendered gradient stop')
      }
      continue
    }
    if (token.tier !== 'semantic' || token.type !== 'color') continue
    const { name } = token

    if (name.startsWith('text.') && name !== 'text.inverse') {
      add(name, 'surface.bg', 'text on canvas')
    }
    if (name === 'text.inverse') {
      add(name, 'surface.inverse.bg', 'inverse text')
    }

    if (name.endsWith('.fg')) {
      const stem = name.slice(0, -3)
      add(name, `${stem}.bg`, 'fg/bg')
      add(name, `${stem}.bg.hover`, 'fg/bg')
      add(name, `${stem}.bg.active`, 'fg/bg')
    }

    if (name.endsWith('.gradient.from') || name.endsWith('.gradient.to')) {
      const stem = name.replace(/\.gradient\.(from|to)$/, '')
      add(`${stem}.fg`, name, 'fg/gradient stop')
    }

    if (/^elevation\.\d+\.bg$/.test(name)) {
      add('surface.fg', name, 'text on elevation')
      add('text.default', name, 'text on elevation')
      add('text.muted', name, 'text on elevation')
      add('text.subtle', name, 'text on elevation')
    }
  }

  add('surface.fg', 'material.glass.fallback.bg', 'text on glass fallback')
  add('text.default', 'material.glass.fallback.bg', 'text on glass fallback')
  add('text.muted', 'material.glass.fallback.bg', 'text on glass fallback')
  add('text.subtle', 'material.glass.fallback.bg', 'text on glass fallback')
  add('surface.fg', 'material.solid.bg', 'text on solid material')
  add('text.default', 'material.solid.bg', 'text on solid material')
  add('surface.fg', 'material.grain.bg', 'text on grain')
  add('text.default', 'material.grain.bg', 'text on grain')

  const series = [...names].filter((name) => /^chart\.series\.\d+$/.test(name))
  series.forEach((name, index) => {
    add(name, 'surface.bg', 'chart series on canvas')
    add(name, 'surface.muted.bg', 'chart series on muted', WCAG_AA_GRAPHICS)
    if (series.length > 1) {
      const next = series[(index + 1) % series.length]
      add(name, next, 'neighboring chart series', WCAG_AA_GRAPHICS)
    }
  })

  const levels = scaleLevels([...names])
  levels.forEach((name, index) => {
    add(`${name}.text`, name, 'text on a chart level')
    const next = levels[index + 1]
    if (next) add(next, name, 'neighboring chart levels', CHART_LEVEL_STEP)
  })

  return pairs.sort(
    (left, right) =>
      left.fg.localeCompare(right.fg) || left.bg.localeCompare(right.bg),
  )
}

/**
 * The colors of a file upload item with a `data-tone`: its status text and its
 * edge, both on the item's own fill. Not in `contrastPairs`, because that list
 * also decides which overrides `defineTheme` refuses. A function, so the bundle
 * of `defineTheme` leaves it out.
 */
export function uploadTonePairs() {
  return ['success', 'warning', 'danger'].flatMap((tone) => [
    {
      fg: `status.${tone}.fg`,
      bg: 'surface.bg',
      reason: 'upload status text',
      minimum: WCAG_AA_NORMAL_TEXT,
    },
    {
      fg: `border.${tone}`,
      bg: 'surface.bg',
      reason: 'upload item edge',
      minimum: WCAG_AA_GRAPHICS,
    },
  ])
}

/**
 * Text on recessed fills. Generated palettes keep these readable by
 * construction, but an override can move either side on its own, so the
 * generator checks them for a theme with overrides. `surface.fg` on
 * `surface.muted.bg` is in `contrastPairs` already.
 */
export const RECESSED_TEXT_PAIRS = [
  ['surface.fg', 'surface.subtle.bg'],
  ['text.default', 'surface.subtle.bg'],
  ['text.default', 'surface.muted.bg'],
  ['text.muted', 'surface.subtle.bg'],
  ['text.muted', 'surface.muted.bg'],
].map(([fg, bg]) => ({
  fg,
  bg,
  reason: 'text on recessed surface',
  minimum: WCAG_AA_NORMAL_TEXT,
}))

/** Nothing adjusts the focus color, so a new page color can hide it too. */
export const FOCUS_CONTRAST_PAIR = {
  fg: 'border.focus',
  bg: 'surface.bg',
  reason: 'focus indicator',
  minimum: WCAG_AA_GRAPHICS,
}

function toOpaqueHex(color) {
  if (isHexColor(color)) return color
  if (typeof color !== 'string') return null
  const parsed = parse(color)
  if (!parsed || (parsed.alpha !== undefined && parsed.alpha < 1)) return null
  return formatHex(parsed) ?? null
}

function splitTopLevelCommas(input) {
  const parts = []
  let depth = 0
  let start = 0
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]
    if (ch === '(') depth += 1
    else if (ch === ')') depth = Math.max(0, depth - 1)
    else if (ch === ',' && depth === 0) {
      parts.push(input.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(input.slice(start).trim())
  return parts.filter(Boolean)
}

function extractLeadingColor(stop) {
  const trimmed = stop.trim()
  if (!trimmed) return null
  const fnMatch = trimmed.match(/^[a-z-]+\(/i)
  if (fnMatch) {
    let depth = 0
    for (let i = fnMatch[0].length - 1; i < trimmed.length; i += 1) {
      if (trimmed[i] === '(') depth += 1
      else if (trimmed[i] === ')') {
        depth -= 1
        if (depth === 0) return trimmed.slice(0, i + 1)
      }
    }
    return null
  }
  const token = trimmed.split(/\s+/)[0]
  return token || null
}

/**
 * Extract opaque stop colors (as #hex) from a serialized CSS gradient string.
 *
 * @param {string} gradientCss
 * @returns {string[]}
 */
export function extractGradientStopColors(gradientCss) {
  if (typeof gradientCss !== 'string') return []
  const colors = []
  const fnPattern = /(?:linear|radial|conic)-gradient\(/gi
  let match
  while ((match = fnPattern.exec(gradientCss)) !== null) {
    const openIndex = match.index + match[0].length - 1
    let depth = 0
    let closeIndex = -1
    for (let i = openIndex; i < gradientCss.length; i += 1) {
      if (gradientCss[i] === '(') depth += 1
      else if (gradientCss[i] === ')') {
        depth -= 1
        if (depth === 0) {
          closeIndex = i
          break
        }
      }
    }
    if (closeIndex === -1) continue
    const inner = gradientCss.slice(openIndex + 1, closeIndex)
    const args = splitTopLevelCommas(inner)
    for (const arg of args) {
      const candidate = extractLeadingColor(arg)
      const hex = candidate ? toOpaqueHex(candidate) : null
      if (hex) {
        colors.push(hex)
      }
    }
  }
  return colors
}

/**
 * @param {{ name: string, tier: string, type: string, value: { light: string, dark: string } }[]} tokens
 * @param {ReturnType<typeof contrastPairs>} [pairs] Pairs to check. Defaults to the standard ones.
 */
export function evaluateContrast(tokens, pairs = contrastPairs(tokens)) {
  const byName = new Map(tokens.map((token) => [token.name, token]))
  const results = []

  for (const pair of pairs) {
    const fgToken = byName.get(pair.fg)
    const bgToken = byName.get(pair.bg)
    if (!fgToken || !bgToken) continue

    for (const mode of TOKEN_MODES) {
      const fgValue = fgToken.value[mode]
      const bgValue = bgToken.value[mode]
      if (!isHexColor(fgValue)) continue

      if (bgToken.type === 'gradient') {
        const stops = extractGradientStopColors(bgValue)
        for (let index = 0; index < stops.length; index += 1) {
          const stopHex = stops[index]
          const wcag = wcagContrast(fgValue, stopHex)
          const apca = apcaContrast(fgValue, stopHex)
          results.push({
            ...pair,
            bg: `${pair.bg} (stop ${index + 1})`,
            mode,
            fgValue,
            bgValue: stopHex,
            wcag,
            apca,
            passesWcagAa: wcag >= pair.minimum,
          })
        }
        continue
      }

      if (!isHexColor(bgValue)) continue
      const wcag = wcagContrast(fgValue, bgValue)
      const apca = apcaContrast(fgValue, bgValue)
      results.push({
        ...pair,
        mode,
        fgValue,
        bgValue,
        wcag,
        apca,
        passesWcagAa: wcag >= pair.minimum,
      })
    }
  }

  return results
}

/**
 * Where the shades of the chart scale turn around. They have to get darker or
 * lighter with every level, so that their order survives any color vision and a
 * grayscale print. Contrast between neighbors cannot see that.
 *
 * @param {{ name: string, value: { light: string, dark: string } }[]} tokens
 * @returns {string[]} One message for each level that breaks the order.
 */
export function chartScaleOrderFailures(tokens) {
  const byName = new Map(tokens.map((token) => [token.name, token]))
  const levels = scaleLevels([...byName.keys()])
  return TOKEN_MODES.flatMap((mode) => {
    const lightness = levels.map((name) => {
      const value = byName.get(name).value[mode]
      return isHexColor(value) ? wcagLuminance(value) : NaN
    })
    const direction = Math.sign(lightness[1] - lightness[0])
    return levels.flatMap((name, index) =>
      index > 0 &&
      Math.sign(lightness[index] - lightness[index - 1]) !== direction
        ? [
            `${name} (${mode}) must be ${direction > 0 ? 'lighter' : 'darker'} than ${levels[index - 1]}, as in the levels before it`,
          ]
        : [],
    )
  })
}

const toOklab = converter('oklab')
const toRgb = converter('rgb')

/** `color-mix(in oklab, first share, second)`, clipped to sRGB as painted. */
export function mixOklab(first, share, second) {
  const a = toOklab(first)
  const b = toOklab(second)
  const blend = (channel) => a[channel] * share + b[channel] * (1 - share)
  const mixed = { mode: 'oklab', l: blend('l'), a: blend('a'), b: blend('b') }
  return formatHex(toRgb(mixed))
}

/** `color` at `opacity` over `backdrop`, as the browser composites a layer. */
function layerOver(color, opacity, backdrop) {
  const top = toRgb(color)
  const below = toRgb(backdrop)
  const blend = (channel) =>
    top[channel] * opacity + below[channel] * (1 - opacity)
  return formatHex({
    mode: 'rgb',
    r: blend('r'),
    g: blend('g'),
    b: blend('b'),
  })
}

/** An opaque or translucent color as it is painted over `backdrop`. */
export function flattenColor(color, backdrop) {
  return layerOver(color, parse(color).alpha ?? 1, backdrop)
}

/**
 * Share of the action tone in soft Button and Badge text. The rest is
 * `surface.fg`. The two recipes repeat it, and token-contrast.test.ts keeps
 * them in step.
 */
export const SOFT_TEXT_TONE_SHARE = 0.75

/** Share of the tone in outline and ghost Button text on hover and press. */
export const PLAIN_STATE_TEXT_TONE_SHARE = 0.75

const BUTTON_TONES = ['primary', 'neutral', 'danger']
/** A Badge has only the rest state. */
const BUTTON_STATES = [
  { state: 'rest', layer: null },
  { state: 'hover', layer: 'state.layer.hover' },
  { state: 'selected', layer: 'state.layer.selected' },
  { state: 'pressed', layer: 'state.layer.press' },
  { state: 'dragged', layer: 'state.layer.dragged' },
]

function tokenReader(tokens) {
  const byName = new Map(tokens.map((token) => [token.name, token]))
  return (name, mode) => {
    const token = byName.get(name)
    if (!token) throw new Error(`Composed contrast needs the ${name} token.`)
    return token.value[mode]
  }
}

/** Measures one composed pair against the minimum for normal text. */
function textResult(pair) {
  const wcag = wcagContrast(pair.fgValue, pair.bgValue)
  return {
    ...pair,
    minimum: WCAG_AA_NORMAL_TEXT,
    wcag,
    apca: apcaContrast(pair.fgValue, pair.bgValue),
    passesWcagAa: wcag >= WCAG_AA_NORMAL_TEXT,
  }
}

/**
 * Rows for text and fills that a recipe composes from an action tone. The
 * state layer is painted in the text color, as the Button recipe does.
 */
function evaluateComposedContrast(tokens, { treatment, reason, fill, text }) {
  const read = tokenReader(tokens)

  return BUTTON_TONES.flatMap((tone) =>
    TOKEN_MODES.flatMap((mode) => {
      const context = {
        tone: read(`action.${tone}.bg`, mode),
        read: (name) => read(name, mode),
      }
      const fillValue = fill(context)
      return BUTTON_STATES.map(({ state, layer }) => {
        const fgValue = text({ ...context, state })
        const bgValue = layer
          ? layerOver(fgValue, Number(read(layer, mode)), fillValue)
          : fillValue
        return textResult({
          fg: `${treatment} ${tone} text`,
          bg: `${treatment} ${tone} fill (${state})`,
          reason,
          mode,
          fgValue,
          bgValue,
        })
      })
    }),
  )
}

/**
 * Contrast of soft Button and Badge text on the fill the recipe composes: a
 * tint of the tone, then a state layer painted in the text color. No token
 * holds these colors, so `evaluateContrast` cannot see them. `defineTheme`
 * does not run this check.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 * @param {number} [toneShare] Share of the tone in the text.
 */
export function evaluateSoftContrast(tokens, toneShare = SOFT_TEXT_TONE_SHARE) {
  return evaluateComposedContrast(tokens, {
    treatment: 'soft',
    reason: 'composed soft Button and Badge',
    fill: ({ tone, read }) =>
      mixOklab(tone, Number(read('state.mix.soft')), read('surface.bg')),
    text: ({ tone, read }) => mixOklab(tone, toneShare, read('surface.fg')),
  })
}

const PLAIN_TREATMENT = {
  treatment: 'outline and ghost',
  reason: 'composed outline and ghost Button',
}

/** At rest the text is the tone itself. */
function plainText(toneShare) {
  return ({ tone, read, state }) =>
    state === 'rest' ? tone : mixOklab(tone, toneShare, read('surface.fg'))
}

/**
 * Contrast of outline and ghost Button text on `surface.bg`. At rest the text
 * is the tone itself. The other states mix in the surface text color, because
 * the state layer is a tint of the text. `defineTheme` checks only the rest state,
 * with `evaluateButtonTextContrast`.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 * @param {number} [toneShare] Share of the tone in the text outside rest.
 */
export function evaluatePlainContrast(
  tokens,
  toneShare = PLAIN_STATE_TEXT_TONE_SHARE,
) {
  return evaluateComposedContrast(tokens, {
    ...PLAIN_TREATMENT,
    fill: ({ read }) => read('surface.bg'),
    text: plainText(toneShare),
  })
}

/**
 * Raised surfaces that components fill themselves with. Dialogs, drawers and the
 * command palette have the highest one. Nothing uses `elevation.5.bg`.
 */
export const RAISED_SURFACES = [1, 2, 3, 4].map(
  (level) => `elevation.${level}.bg`,
)

/** Where outline and ghost Buttons, links and lines are drawn without a fill. */
export const PLAIN_SURFACES = ['surface.bg', ...RAISED_SURFACES]

/**
 * The same as `evaluatePlainContrast` on raised surfaces. In dark mode these are
 * lighter than the page, so text that passes there can fail in a dialog. Leaves
 * out the dragged state: no component drags a Button.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 */
export function evaluateRaisedPlainContrast(tokens) {
  return RAISED_SURFACES.flatMap((surface) =>
    evaluateComposedContrast(tokens, {
      ...PLAIN_TREATMENT,
      fill: ({ read }) => read(surface),
      text: plainText(PLAIN_STATE_TEXT_TONE_SHARE),
    })
      .filter(({ bg }) => !bg.endsWith('(dragged)'))
      .map((row) => ({ ...row, bg: `${row.bg} over ${surface}` })),
  )
}

/** Why a fill is also checked as a text color. */
export const BUTTON_TEXT_REASON = 'outline and ghost button text'

/**
 * Contrast of outline and ghost Button text at rest on the page and on raised
 * surfaces, by the tokens it comes from: the text is the fill of the solid
 * Button, or the private accent color that stands in for it. `defineTheme` runs
 * this for every theme.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 * @param {{ cssVar: string, value: { light: string, dark: string } }[]} [accents]
 */
export function evaluateButtonTextContrast(tokens, accents = []) {
  const read = tokenReader(tokens)
  return BUTTON_TONES.flatMap((tone) => {
    const accent = accents.find(({ cssVar }) => cssVar.endsWith(`-${tone}`))
    return TOKEN_MODES.flatMap((mode) => {
      const own = accent?.value[mode]
      return PLAIN_SURFACES.map((surface) =>
        textResult({
          fg: `action.${tone}.bg`,
          bg: surface,
          reason: BUTTON_TEXT_REASON,
          mode,
          // An accent that points to the fill is not a color of its own.
          fgValue: isHexColor(own) ? own : read(`action.${tone}.bg`, mode),
          bgValue: read(surface, mode),
        }),
      )
    })
  })
}

/**
 * How far into the fill of a solid Button its label starts and ends. The fill is
 * a gradient from top to bottom, and a label of one line is in the middle half
 * of it at every size. A label that wraps comes closer to the ends.
 */
export const SOLID_LABEL_SPAN = [0.25, 0.75]

/**
 * Contrast of the label of a solid Button on its fill, under a state layer in
 * the label's color. Each row has the end of the label that is harder to read.
 * `defineTheme` checks the label only at rest, so a theme that it accepts can
 * fail here. Leaves out the dragged state: no component drags a solid Button.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 */
export function evaluateSolidContrast(tokens) {
  const read = tokenReader(tokens)
  return BUTTON_TONES.flatMap((tone) =>
    TOKEN_MODES.flatMap((mode) => {
      const label = read(`action.${tone}.fg`, mode)
      const stops = extractGradientStopColors(
        read(`gradient.action.${tone}`, mode),
      )
      if (stops.length === 0) throw new Error(`No fill for action "${tone}"`)
      return BUTTON_STATES.filter(({ state }) => state !== 'dragged').map(
        ({ state, layer }) => {
          const opacity = layer ? Number(read(layer, mode)) : 0
          const [start, end] = SOLID_LABEL_SPAN.map((share) =>
            textResult({
              fg: `solid ${tone} label`,
              bg: `solid ${tone} fill (${state})`,
              reason: 'composed solid Button',
              mode,
              fgValue: label,
              bgValue: layerOver(
                label,
                opacity,
                mixOklab(stops[0], 1 - share, stops.at(-1)),
              ),
            }),
          )
          return start.wcag < end.wcag ? start : end
        },
      )
    }),
  )
}

/**
 * Contrast of a danger menu item on the menu surface, at rest and under the
 * hover tint, which is painted in the surface text color. Focus only adds a
 * ring, so its pair is the one at rest. `defineTheme` does not run this check.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 * @param {string} [textToken] Token of the text color.
 */
export function evaluateMenuDangerContrast(
  tokens,
  textToken = 'status.danger.fg',
) {
  const read = tokenReader(tokens)
  return TOKEN_MODES.flatMap((mode) => {
    const surface = read('elevation.3.bg', mode)
    const hover = Number(read('state.layer.hover', mode))
    const tint = layerOver(read('surface.fg', mode), hover, surface)
    return Object.entries({ 'rest and focus': surface, hover: tint }).map(
      ([state, bgValue]) =>
        textResult({
          fg: textToken,
          bg: `menu surface (${state})`,
          reason: 'danger menu item',
          mode,
          fgValue: read(textToken, mode),
          bgValue,
        }),
    )
  })
}

/**
 * Contrast of body text on `material.glass.bg` painted over the page. What an
 * app puts behind the glass is not known. `defineTheme` runs this when a theme
 * sets the glass color; the built-in themes hold their opaque fallback to the
 * same minimum instead.
 *
 * @param {{ name: string, value: { light: unknown, dark: unknown } }[]} tokens
 */
export function evaluateGlassContrast(tokens) {
  const read = tokenReader(tokens)
  return TOKEN_MODES.flatMap((mode) => {
    const bgValue = flattenColor(
      read('material.glass.bg', mode),
      read('surface.bg', mode),
    )
    return ['surface.fg', 'text.default'].map((fg) =>
      textResult({
        fg,
        bg: 'material.glass.bg',
        reason: 'text on glass',
        mode,
        fgValue: read(fg, mode),
        bgValue,
      }),
    )
  })
}

export function formatContrastReport(results) {
  const header =
    `Checked ${String(results.length)} contrast pairs ` +
    `(WCAG 2 AA ${String(WCAG_AA_NORMAL_TEXT)}:1 required, ` +
    `${String(WCAG_AA_GRAPHICS)}:1 for chart graphics; APCA Lc advisory).`
  const rows = results.map((row) => {
    const status = row.passesWcagAa ? 'pass' : 'FAIL'
    const wcag = row.wcag.toFixed(2).padStart(5)
    const lc = row.apca.toFixed(1).padStart(7)
    return `${status}  ${row.mode.padEnd(5)}  ${row.fg} on ${row.bg}  WCAG ${wcag}  Lc ${lc}`
  })
  return [header, '', ...rows].join('\n')
}
