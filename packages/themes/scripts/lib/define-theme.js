/**
 * Brand theme generator (ADR 0008). Builds a complete token sheet from a small
 * input, reusing the DTCG compile pipeline. It is published for Node and, as
 * its own entry, for browsers (define-bundles.js), so nothing it imports may
 * use Node APIs; theme-sources.js is the one module the browser build replaces
 * for that. The main `@ghostvue/themes` entry never imports it.
 */
import {
  clampChroma,
  converter,
  formatHex,
  formatHex8,
  parse,
  wcagContrast,
  wcagLuminance,
} from 'culori'

import {
  applyButtonSpotlights,
  BUTTON_SPOTLIGHT_TOKENS,
  BUTTON_SPOTLIGHT_TONES,
} from './button-spotlight.js'
import {
  compileTokenDocuments,
  computeSharedPaletteSheet,
  cssVariableName,
  DEFAULT_DENSITY,
  DEFAULT_THEME_NAME,
  isModeInvariant,
  readPaletteSheetStamp,
  renderPaletteDifferenceSheet,
  sharedPaletteSheetHash,
  stampPaletteSheet,
  TOKEN_DENSITIES,
} from './compile-tokens.js'
import {
  BUTTON_TEXT_REASON,
  contrastPairs,
  evaluateButtonTextContrast,
  evaluateContrast,
  evaluateGlassContrast,
  FOCUS_CONTRAST_PAIR,
  isHexColor,
  PLAIN_SURFACES,
  RECESSED_TEXT_PAIRS,
  TOKEN_MODES,
  WCAG_AA_GRAPHICS,
  WCAG_AA_NORMAL_TEXT,
} from './contrast.js'
import { valueRule } from './define-theme-values.js'
import {
  generateRampDocument,
  RAMP_HUES,
  RAMP_STEPS,
} from './generate-ramps.js'
import {
  packageVersion,
  primitivesTemplate,
  seedsTemplate,
  semanticCompactTemplate,
  semanticDarkTemplate,
  semanticSpaciousTemplate,
  semanticTemplate,
} from './theme-sources.js'

const BLACK = '#000000'
const toOklch = converter('oklch')
const toRgb = converter('rgb')

const NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/
const MAX_NAME_LENGTH = 64
const ELEVATION_FLAVORS = ['subtle', 'standard', 'dramatic']
const GRADIENT_FLAVORS = ['none', 'subtle', 'aurora']
const INTERACTIVITY_FLAVORS = ['none', 'subtle', 'expressive']
const INK_FLAVORS = ['fixed', 'tinted']
const PRINT_MODES = ['mode', 'light']
/** Levels of the heatmap shades, `chart.scale.0` to `chart.scale.4`. */
const CHART_SCALE_LEVELS = [0, 1, 2, 3, 4]
/** Below this OKLCH chroma a color looks gray, and its hue is only rounding. */
const MIN_HUE_CHROMA = 0.02
/**
 * Tokens `overrides` may give a color for each mode (ADR 0008). The ones with
 * one value for both modes are in define-theme-values.js. Raised surfaces are
 * listed because cards, menus and dialogs fill with `elevation.*.bg`, and in
 * dark mode those do not follow `surface.bg`. Status colors are left out: they
 * take seeds.
 */
const COLOR_TOKENS = [
  'surface.bg',
  'surface.fg',
  'surface.subtle.bg',
  'surface.muted.bg',
  'surface.inverse.bg',
  'surface.inverse.fg',
  'elevation.1.bg',
  'elevation.2.bg',
  'elevation.3.bg',
  'elevation.4.bg',
  'elevation.5.bg',
  'text.default',
  'text.muted',
  'text.subtle',
  'text.inverse',
  'text.primary',
  'border.default',
  'border.muted',
  'border.strong',
  'border.hairline',
  'border.primary',
  'border.focus',
  'control.border',
  'chart.series.0',
  'chart.series.1',
  'chart.series.2',
  'chart.series.3',
  'material.glass.bg',
  'action.primary.bg',
  'action.primary.fg',
  'action.neutral.bg',
  'action.neutral.fg',
  'action.danger.bg',
  'action.danger.fg',
]
/** How far OKLCH lightness moves from an exact fill to its hover color. */
const FILL_HOVER_STEP = 0.06
const TRACK_SIZES = ['sm', 'md', 'lg']
/** Rounding slack for colors converted from OKLCH that sit on the sRGB edge. */
const SRGB_TOLERANCE = 0.002
const RELATIVE_COLOR = /\bfrom\b/i
const MISSING_ALPHA = /\/\s*none\s*\)/i
const MAX_FONT_FAMILY_LENGTH = 512
/**
 * One `font-family` entry: a quoted family name, or unquoted identifiers
 * separated by single spaces (generic families such as `monospace` included).
 * Each unquoted word must start like a CSS identifier (a letter, `_`, `-`
 * followed by a letter or `_`, or `--`), so `123` or `-1` are rejected instead
 * of producing a declaration the browser drops at computed-value time.
 * Allow-listed rather than escaped because the value is written verbatim into
 * a custom property declaration: `;`, braces, `<`, backslashes, newlines,
 * comments, parentheses, and unbalanced quotes could end the declaration or
 * the rule, swallow the rest of the sheet, or close an inline `<style>`.
 */
const FONT_FAMILY_ENTRY =
  /^(?:"[^"\\;{}<>\r\n\f]*"|'[^'\\;{}<>\r\n\f]*'|(?:-?[\p{L}_]|--)[\p{L}\p{N}_-]*(?: (?:-?[\p{L}_]|--)[\p{L}\p{N}_-]*)*)$/u
const CSS_WIDE_KEYWORDS = new Set([
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
])
/**
 * Semantic tokens that recipes read for typeface. Buttons, badges, checkboxes
 * and other action surfaces read `action.label.family`, not the body family,
 * so a theme font must set both or action labels keep the system stack.
 */
const FONT_FAMILY_TOKENS = ['type.family.sans', 'action.label.family']
/**
 * The code face that prose inline code, bare `pre`, `kbd`, and the code block
 * read. Kept apart from `FONT_FAMILY_TOKENS` so a theme can change its text
 * face without changing its code face, and the reverse.
 */
const MONO_FAMILY_TOKEN = 'type.family.mono'
const KEYWORD_COLORS = new Set([
  'currentcolor',
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
  'transparent',
])

export const flagshipThemes = ['calm', 'vibrant', 'mono']

/** Signed-off flagship knobs from ADR 0008. */
export const FLAGSHIP_THEME_INPUTS = [
  {
    name: 'calm',
    primary: 215,
    neutralTint: 215,
    roundness: 0.5,
    density: 'compact',
    motionIntensity: 0.6,
    elevation: 'subtle',
    gradient: 'none',
    interactivity: 'subtle',
  },
  {
    name: 'vibrant',
    primary: 292,
    neutralTint: 280,
    roundness: 1,
    density: 'comfortable',
    motionIntensity: 1,
    elevation: 'dramatic',
    gradient: 'aurora',
    interactivity: 'expressive',
  },
  {
    name: 'mono',
    primary: '#171717',
    neutralTint: 'none',
    roundness: 0,
    density: 'comfortable',
    motionIntensity: 0.45,
    elevation: 'subtle',
    gradient: 'none',
    interactivity: 'subtle',
  },
]

export class DefineThemeError extends Error {
  constructor(message, failures = []) {
    super(message)
    this.name = 'DefineThemeError'
    this.failures = failures
  }
}

/**
 * Collects everything that is wrong with an input, so that a theme editor can
 * mark each control at once. `check` records what `run` throws under the input
 * it belongs to, and `finish` throws them together.
 */
function createChecks() {
  const failures = []
  return {
    check(where, run) {
      try {
        return run()
      } catch (error) {
        if (!(error instanceof DefineThemeError)) throw error
        failures.push({ kind: 'value', ...where, message: error.message })
        return undefined
      }
    },
    finish() {
      if (failures.length === 0) return
      throw new DefineThemeError(
        failures.map(({ message }) => message).join('; '),
        failures,
      )
    },
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeHue(value) {
  return value === 360 ? 0 : value
}

function assertFiniteRange(name, value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new DefineThemeError(`${name} must be a finite number`)
  }
  if (value < min || value > max) {
    throw new DefineThemeError(`${name} must be between ${min} and ${max}`)
  }
}

function parseAbsoluteColor(raw, label) {
  const trimmed = raw.trim()
  if (trimmed === '') {
    throw new DefineThemeError(`${label} must be a non-empty CSS color`)
  }
  if (
    KEYWORD_COLORS.has(trimmed.toLowerCase()) ||
    RELATIVE_COLOR.test(trimmed)
  ) {
    throw new DefineThemeError(
      `${label} must be an absolute color (hex, rgb, hsl, or oklch), not "${raw}"`,
    )
  }
  const parsed = parse(trimmed)
  if (!parsed) {
    throw new DefineThemeError(
      `${label} is not a parseable CSS color: "${raw}"`,
    )
  }
  const hex = formatHex(parsed)
  if (!hex) {
    throw new DefineThemeError(`${label} cannot be serialized to sRGB`)
  }
  return hex
}

/**
 * One mode of an `overrides` entry, as sRGB hex. Unlike a seed, the caller
 * asked for this exact color, so a value that hex would change is rejected:
 * colors outside sRGB, and alpha on a surface or text color, whose contrast
 * could not be checked. Borders and glass may be translucent, as they are by
 * default.
 */
function resolveOverrideColor(token, mode, raw) {
  const label = `overrides["${token}"].${mode}`
  if (typeof raw !== 'string') {
    throw new DefineThemeError(`${label} must be a CSS color string`)
  }
  const hex = parseAbsoluteColor(raw, label)
  const parsed = parse(raw.trim())
  const { r, g, b } = toRgb(parsed)
  if (
    [r, g, b].some(
      (channel) => channel < -SRGB_TOLERANCE || channel > 1 + SRGB_TOLERANCE,
    )
  ) {
    throw new DefineThemeError(`${label} is outside the sRGB gamut: "${raw}"`)
  }
  // The parser drops an alpha of `none`, which CSS paints as 0.
  const alpha = MISSING_ALPHA.test(raw) ? 0 : parsed.alpha
  if (alpha === undefined || alpha >= 1) return hex
  if (
    !/^(?:border|control|material)\./.test(token) ||
    token === 'border.focus'
  ) {
    throw new DefineThemeError(
      `${label} must be opaque so its contrast can be checked: "${raw}"`,
    )
  }
  return formatHex8({ ...parsed, alpha })
}

/**
 * One color entry of `overrides`, resolved. Both modes are required: one value
 * could not say whether the other mode should be generated or copied.
 */
function resolveColorOverride(token, value, check) {
  if (!isPlainObject(value)) {
    throw new DefineThemeError(
      `overrides["${token}"] must be an object with light and dark colors`,
    )
  }
  for (const key of Object.keys(value)) {
    if (key === 'light' || key === 'dark') continue
    check({ input: 'overrides', key: token }, () => {
      throw new DefineThemeError(
        `overrides["${token}"] has an unknown key "${key}"; it takes light and dark`,
      )
    })
  }
  const color = (mode) =>
    check({ input: 'overrides', key: token, mode }, () => {
      if (value[mode] === undefined) {
        throw new DefineThemeError(
          `overrides["${token}"] is missing its ${mode} color; set both light and dark`,
        )
      }
      return resolveOverrideColor(token, mode, value[mode])
    })
  return { light: color('light'), dark: color('dark') }
}

/**
 * Validates `overrides` and splits it into `colors`, with one color for each
 * mode, and `values`, with one value for both.
 */
function resolveOverrides(overrides, check) {
  const colors = new Map()
  const values = new Map()
  if (overrides === undefined) return { colors, values }
  if (!isPlainObject(overrides)) {
    throw new DefineThemeError(
      'overrides must be an object of token names to their values',
    )
  }
  for (const [token, value] of Object.entries(overrides)) {
    check({ input: 'overrides', key: token }, () => {
      if (COLOR_TOKENS.includes(token)) {
        colors.set(token, resolveColorOverride(token, value, check))
        return
      }
      const rule = valueRule(token)
      if (!rule) {
        throw new DefineThemeError(
          `overrides cannot set "${token}"; the defineTheme guide lists the tokens it takes`,
        )
      }
      const resolved = rule.read(value)
      if (resolved === undefined) {
        throw new DefineThemeError(
          `overrides["${token}"] must be ${rule.accepts}`,
        )
      }
      values.set(token, resolved)
    })
  }
  checkThumbs(overrides, values, check)
  return { colors, values }
}

/**
 * A slider thumb must cover its track, whichever of the two the theme sets. The
 * other one then has its default size.
 */
function checkThumbs(overrides, values, check) {
  for (const size of TRACK_SIZES) {
    const thumb = `track.thumb.${size}`
    const thickness = `track.thickness.${size}`
    const set = [thumb, thickness].filter((token) =>
      Object.hasOwn(overrides, token),
    )
    // A refused value has a failure of its own, and no size to compare.
    if (!set.every((token) => values.has(token))) continue
    const defaults = primitivesTemplate.size.track
    const thumbSize = values.get(thumb) ?? defaults.thumb[size].$value
    const trackSize = values.get(thickness) ?? defaults.thickness[size].$value
    if (Number.parseFloat(thumbSize) >= Number.parseFloat(trackSize)) continue
    for (const token of set) {
      check({ input: 'overrides', key: token }, () => {
        throw new DefineThemeError(
          token === thumb
            ? `overrides["${thumb}"] must be at least ${thickness}, which is ${trackSize}`
            : `overrides["${thickness}"] must be at most ${thumb}, which is ${thumbSize}`,
        )
      })
    }
  }
}

/**
 * Splits a `font-family` list on commas outside quotes, so a quoted name such
 * as `"Foo, Inc."` stays one entry. Unbalanced quotes leave the remainder in
 * the last entry, which then fails the entry pattern.
 */
function splitFontFamilyList(raw) {
  const entries = []
  let current = ''
  let quote = null
  for (const char of raw) {
    if (quote) {
      if (char === quote) quote = null
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === ',') {
      entries.push(current)
      current = ''
      continue
    }
    current += char
  }
  entries.push(current)
  return entries
}

/**
 * Validates a `font-family` list input (`fontFamily` or `monoFamily`, named by
 * `label` in errors) and returns it with whitespace around entries normalized.
 * Throws on anything that is not a plain comma-separated list. Both inputs
 * share this one allow-list because both are written verbatim into a custom
 * property declaration.
 */
function normalizeFontFamily(raw, label = 'fontFamily') {
  if (typeof raw !== 'string') {
    throw new DefineThemeError(`${label} must be a string`)
  }
  if (raw.length > MAX_FONT_FAMILY_LENGTH) {
    throw new DefineThemeError(
      `${label} must be at most ${MAX_FONT_FAMILY_LENGTH} characters`,
    )
  }
  if (/[\r\n\f]/.test(raw)) {
    throw new DefineThemeError(`${label} must be a single line`)
  }
  const entries = splitFontFamilyList(raw).map((entry) => entry.trim())
  if (entries.some((entry) => entry === '')) {
    throw new DefineThemeError(
      `${label} must be a non-empty, comma-separated list of family names`,
    )
  }
  for (const entry of entries) {
    if (CSS_WIDE_KEYWORDS.has(entry.toLowerCase())) {
      throw new DefineThemeError(
        `${label} must name font families, not the CSS-wide keyword "${entry}"`,
      )
    }
    if (!FONT_FAMILY_ENTRY.test(entry.replace(/\s+/g, ' '))) {
      throw new DefineThemeError(
        `${label} entry ${JSON.stringify(entry)} must be a quoted family name or unquoted identifiers, without ; { } < > \\ or parentheses`,
      )
    }
  }
  return entries
    .map((entry) =>
      entry.startsWith('"') || entry.startsWith("'")
        ? entry
        : entry.replace(/\s+/g, ' '),
    )
    .join(', ')
}

function oklchOfHex(hex) {
  const color = toOklch(hex)
  if (!color || typeof color.l !== 'number') {
    throw new DefineThemeError(`Cannot read OKLCH from "${hex}"`)
  }
  return { l: color.l, c: color.c ?? 0, h: color.h ?? 0 }
}

function hexFromOklch(l, c, h) {
  const fitted = clampChroma(
    { mode: 'oklch', l, c: Math.max(0, c), h },
    'oklch',
  )
  const hex = formatHex(fitted)
  if (!hex) {
    throw new DefineThemeError('Cannot serialize OKLCH seed')
  }
  return hex
}

function templateSeed(mode, hue) {
  const spec = seedsTemplate.modes[mode]?.[hue]
  if (!isPlainObject(spec) || typeof spec.hex !== 'string') {
    throw new DefineThemeError(`Missing default seed for ${mode}.${hue}`)
  }
  return spec
}

/**
 * Hue-only seeds keep the library's role lightness/chroma so a number is a
 * brand hue, not a washed-out default. Color strings become the light seed
 * and donate hue/chroma to the independently-tuned dark template lightness.
 */
function resolveSeedHex(seed, hue, mode) {
  const template = oklchOfHex(templateSeed(mode, hue).hex)
  if (seed === 'none') {
    return hexFromOklch(template.l, 0, 0)
  }
  if (typeof seed === 'number') {
    return hexFromOklch(template.l, template.c, normalizeHue(seed))
  }
  const hex = parseAbsoluteColor(seed, `${hue} seed`)
  if (mode === 'light') return hex
  const parsed = oklchOfHex(hex)
  return hexFromOklch(template.l, parsed.c, parsed.h)
}

function resolveColorSeed(seed, label) {
  if (typeof seed === 'number') {
    assertFiniteRange(label, seed, 0, 360)
    return { kind: 'hue', hue: normalizeHue(seed) }
  }
  if (typeof seed === 'string') {
    parseAbsoluteColor(seed, label)
    return { kind: 'color', color: seed }
  }
  throw new DefineThemeError(
    `${label} must be a hue number or CSS color string`,
  )
}

/**
 * The hue of the heatmap shades, as a number. A color gives only its hue, read
 * as written: fitting a color to sRGB first, as seeds are, would move the hue.
 */
function resolveChartScaleHue(seed) {
  const resolved = resolveColorSeed(seed, 'chartScaleHue')
  if (resolved.kind === 'hue') return resolved.hue
  const { c = 0, h = 0 } = toOklch(parse(resolved.color.trim()))
  if (c < MIN_HUE_CHROMA) {
    throw new DefineThemeError(
      `chartScaleHue needs a color with a hue, and "${seed}" is nearly gray`,
    )
  }
  return h
}

/**
 * The color with this chroma and hue that has the luminance of `hex`. Contrast
 * depends on luminance alone, so the result can take the place of `hex` in every
 * contrast pair. Keeping the OKLCH lightness instead would not do: at one
 * lightness, a blue and a green differ in luminance.
 */
function withHue(hex, hue) {
  const { c } = oklchOfHex(hex)
  const target = wcagLuminance(hex)
  let low = 0
  let high = 1
  // 20 halvings are finer than one step of an 8-bit channel.
  for (let step = 0; step < 20; step += 1) {
    const middle = (low + high) / 2
    if (wcagLuminance(hexFromOklch(middle, c, hue)) < target) low = middle
    else high = middle
  }
  return hexFromOklch(high, c, hue)
}

/** Moves the heatmap shades of one mode to `hue`. Their text colors stay. */
function applyChartScaleHue(tree, hue) {
  for (const level of CHART_SCALE_LEVELS) {
    const token = tree.chart.scale[level]
    token.$value = withHue(token.$value, hue)
  }
}

/** Throws with every wrong value, or returns the resolved `overrides`. */
function validateInput(input) {
  const { check, finish } = createChecks()
  if (!isPlainObject(input)) {
    check({ input: '' }, () => {
      throw new DefineThemeError('defineTheme input must be an object')
    })
    finish()
  }
  /** Checks an optional input when it is set. */
  const optional = (name, run) => {
    if (input[name] === undefined) return
    check({ input: name }, () => run(input[name]))
  }
  const oneOf = (name, allowed) => {
    optional(name, (value) => {
      if (!allowed.includes(value)) {
        throw new DefineThemeError(
          `${name} must be one of ${allowed.join(', ')}`,
        )
      }
    })
  }

  check({ input: 'name' }, () => {
    const { name } = input
    if (
      typeof name !== 'string' ||
      !NAME_PATTERN.test(name) ||
      name.length > MAX_NAME_LENGTH
    ) {
      throw new DefineThemeError(
        `name must be kebab-case, length 1–${MAX_NAME_LENGTH}`,
      )
    }
    if (name === DEFAULT_THEME_NAME) {
      throw new DefineThemeError(
        `name "${DEFAULT_THEME_NAME}" is reserved for authored DTCG`,
      )
    }
  })
  check({ input: 'primary' }, () => {
    if (input.primary === undefined) {
      throw new DefineThemeError('primary is required')
    }
    resolveColorSeed(input.primary, 'primary')
  })
  optional('neutralTint', (tint) => {
    if (tint !== 'none') resolveColorSeed(tint, 'neutralTint')
  })
  optional('status', (status) => {
    if (!isPlainObject(status)) {
      throw new DefineThemeError('status must be an object')
    }
    for (const key of ['success', 'warning', 'danger', 'info']) {
      if (status[key] === undefined) continue
      check({ input: 'status', key }, () =>
        resolveColorSeed(status[key], `status.${key}`),
      )
    }
  })
  for (const name of ['roundness', 'motionIntensity']) {
    optional(name, (value) => {
      assertFiniteRange(name, value, 0, 1)
    })
  }
  oneOf('density', TOKEN_DENSITIES)
  oneOf('elevation', ELEVATION_FLAVORS)
  oneOf('gradient', GRADIENT_FLAVORS)
  oneOf('interactivity', INTERACTIVITY_FLAVORS)
  oneOf('ink', INK_FLAVORS)
  oneOf('print', PRINT_MODES)
  optional('chartScaleHue', resolveChartScaleHue)
  const overrides = check({ input: 'overrides' }, () =>
    resolveOverrides(input.overrides, check),
  )
  for (const name of ['fontFamily', 'monoFamily']) {
    optional(name, (value) => normalizeFontFamily(value, name))
  }
  finish()
  return overrides
}

function seedValue(resolved, hueName, mode) {
  if (resolved === undefined) {
    return templateSeed(mode, hueName).hex
  }
  if (resolved === 'none') {
    return resolveSeedHex('none', hueName, mode)
  }
  if (resolved.kind === 'hue') {
    return resolveSeedHex(resolved.hue, hueName, mode)
  }
  return resolveSeedHex(resolved.color, hueName, mode)
}

function buildSeeds(input) {
  const primary = resolveColorSeed(input.primary, 'primary')
  const primaryHue =
    primary.kind === 'hue'
      ? primary.hue
      : oklchOfHex(parseAbsoluteColor(input.primary, 'primary')).h
  const neutral =
    input.neutralTint === undefined
      ? { kind: 'hue', hue: primaryHue }
      : input.neutralTint === 'none'
        ? 'none'
        : resolveColorSeed(input.neutralTint, 'neutralTint')

  const status = input.status ?? {}
  const seeds = clone(seedsTemplate)
  for (const mode of ['light', 'dark']) {
    seeds.modes[mode].primary = {
      hex: seedValue(primary, 'primary', mode),
      anchor: templateSeed(mode, 'primary').anchor,
    }
    seeds.modes[mode].neutral = {
      hex: seedValue(neutral, 'neutral', mode),
      anchor: templateSeed(mode, 'neutral').anchor,
    }
    for (const hue of ['success', 'warning', 'danger', 'info']) {
      const override =
        status[hue] === undefined
          ? undefined
          : resolveColorSeed(status[hue], `status.${hue}`)
      seeds.modes[mode][hue] = {
        hex: seedValue(override, hue, mode),
        anchor: templateSeed(mode, hue).anchor,
      }
    }
  }
  return seeds
}

function setTokenValue(tree, path, value) {
  const parts = path.split('.')
  let node = tree
  for (const part of parts) {
    if (!isPlainObject(node[part])) {
      return false
    }
    node = node[part]
  }
  if (!Object.hasOwn(node, '$value')) {
    return false
  }
  node.$value = value
  return true
}

function setTokenDescription(tree, path, description) {
  let node = tree
  for (const part of path.split('.')) {
    node = isPlainObject(node) ? node[part] : undefined
  }
  if (isPlainObject(node) && Object.hasOwn(node, '$value')) {
    node.$description = description
  }
}

function scaleCssDimension(value, factor) {
  if (typeof value !== 'string') return value
  const match = value.trim().match(/^(-?[\d.]+)(px|rem)$/i)
  if (!match) return value
  const next = Number(match[1]) * factor
  if (!Number.isFinite(next)) return value
  const rounded = Math.round(next * 1000) / 1000
  return `${rounded}${match[2]}`
}

function scaleShadowValue(value, factor) {
  // Alias strings stay aliases; scaling a wrapped string would fail compile.
  if (typeof value === 'string') return value
  const layers = Array.isArray(value) ? value : [value]
  return layers.map((layer) => {
    if (!isPlainObject(layer)) return layer
    return {
      ...layer,
      offsetY: scaleCssDimension(layer.offsetY, factor),
      blur: scaleCssDimension(layer.blur, factor),
      spread:
        layer.spread == null || layer.spread === ''
          ? layer.spread
          : scaleCssDimension(layer.spread, factor),
    }
  })
}

function walkTokens(node, visit) {
  if (!isPlainObject(node)) return
  if (Object.hasOwn(node, '$value')) {
    visit(node)
  }
  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) continue
    walkTokens(child, visit)
  }
}

function retintOklchString(value, hue, chromaScale = 1) {
  if (typeof value !== 'string') return value
  return value.replace(
    /oklch\(\s*([\d.]+)\s+([\d.]+)\s+[\d.]+\s*(\/[\s\d.]+)?\)/g,
    (_all, l, c, alpha) =>
      `oklch(${l} ${chromaScale === 0 ? '0' : c} ${hue}${alpha ?? ''})`,
  )
}

function applyInteractivityFlavor(tree, flavor) {
  // Authored semantic.json is the subtle recipe; skip a rewrite.
  if (flavor === 'subtle') return
  if (flavor === 'none') {
    setTokenValue(tree, 'interactive.spotlight.size', '0px')
    setTokenValue(tree, 'interactive.spotlight.opacity', 0)
    return
  }
  setTokenValue(tree, 'interactive.spotlight.size', '20rem')
  // Expressive is stronger through its size. A higher opacity takes muted text
  // below 4.5:1 on the lightest dark surface (elevation 5) of some palettes.
  setTokenValue(tree, 'interactive.spotlight.opacity', 0.32)
}

function applyElevationFlavor(tree, flavor) {
  const factor = flavor === 'subtle' ? 0.5 : flavor === 'dramatic' ? 1.65 : 1
  if (factor === 1) return
  walkTokens(tree, (node) => {
    if (node.$type === 'shadow') {
      node.$value = scaleShadowValue(node.$value, factor)
    }
  })
}

function solidGradient(colorRef) {
  return {
    style: 'linear',
    interpolation: 'oklch',
    angle: '135deg',
    stops: [
      { color: colorRef, position: 0 },
      { color: colorRef, position: 1 },
    ],
  }
}

function applyGradientFlavor(tree, flavor, mode = 'light') {
  if (flavor === 'subtle') return
  const primaryRef =
    mode === 'dark' ? '{color.primary.dark.400}' : '{color.primary.700}'
  const primarySoft =
    mode === 'dark' ? '{color.primary.dark.600}' : '{color.primary.300}'
  const infoSoft =
    mode === 'dark' ? '{color.info.dark.600}' : '{color.info.300}'
  const dangerSoft =
    mode === 'dark' ? '{color.danger.dark.700}' : '{color.danger.200}'
  const primaryMid =
    mode === 'dark' ? '{color.primary.dark.400}' : '{color.primary.500}'

  if (flavor === 'none') {
    setTokenValue(tree, 'gradient.accent', solidGradient(primaryRef))
    setTokenValue(tree, 'gradient.aurora', solidGradient('{surface.bg}'))
    setTokenValue(tree, 'gradient.border', '{gradient.accent}')
    setTokenValue(
      tree,
      'gradient.action.primary',
      solidGradient('{action.primary.bg}'),
    )
    setTokenValue(
      tree,
      'gradient.action.neutral',
      solidGradient('{action.neutral.bg}'),
    )
    setTokenValue(
      tree,
      'gradient.action.danger',
      solidGradient('{action.danger.bg}'),
    )
    return
  }

  const primaryHot =
    mode === 'dark' ? '{color.primary.dark.300}' : '{color.primary.400}'
  const infoHot = mode === 'dark' ? '{color.info.dark.300}' : '{color.info.400}'
  const dangerHot =
    mode === 'dark' ? '{color.danger.dark.300}' : '{color.danger.400}'

  setTokenValue(tree, 'gradient.accent', {
    style: 'linear',
    interpolation: 'oklch',
    angle: '118deg',
    stops: [
      { color: primaryHot, position: 0 },
      { color: infoHot, position: 0.42 },
      { color: dangerHot, position: 1 },
    ],
  })
  // Four overlapping wells so aurora reads as light in space, not a pastel wash.
  setTokenValue(tree, 'gradient.aurora', [
    {
      style: 'radial',
      interpolation: 'oklch',
      at: '8% 12%',
      stops: [
        { color: primaryHot, position: 0 },
        { color: primarySoft, position: 0.28 },
        { color: 'transparent', position: 0.72 },
      ],
    },
    {
      style: 'radial',
      interpolation: 'oklch',
      at: '92% 6%',
      stops: [
        { color: infoHot, position: 0 },
        { color: infoSoft, position: 0.32 },
        { color: 'transparent', position: 0.68 },
      ],
    },
    {
      style: 'radial',
      interpolation: 'oklch',
      at: '78% 88%',
      stops: [
        { color: dangerHot, position: 0 },
        { color: dangerSoft, position: 0.3 },
        { color: 'transparent', position: 0.7 },
      ],
    },
    {
      style: 'radial',
      interpolation: 'oklch',
      at: '42% 48%',
      stops: [
        { color: primaryMid, position: 0 },
        { color: 'transparent', position: 0.62 },
      ],
    },
  ])
}

function pinActionGradientStops(tree, mode = 'light') {
  // Keep action gradient ends in-hue so a single on-color can meet AA against
  // every paired stop. Decorative gradient.accent may still shift hues.
  const suffix = mode === 'dark' ? '.dark' : ''
  const fromStep = mode === 'dark' ? '400' : '700'
  const toStep = mode === 'dark' ? '300' : '800'
  for (const hue of ['primary', 'neutral', 'danger']) {
    setTokenValue(
      tree,
      `action.${hue}.gradient.from`,
      `{color.${hue}${suffix}.${fromStep}}`,
    )
    setTokenValue(
      tree,
      `action.${hue}.gradient.to`,
      `{color.${hue}${suffix}.${toStep}}`,
    )
  }
}

function applyPrimitiveTint(primitives, seeds, ink) {
  // Round the hue: the raw value's last digits differ between V8 releases
  // (Node 22 vs 24), which would make generated CSS depend on the Node version.
  const lightNeutral = oklchOfHex(seeds.modes.light.neutral.hex)
  const lightHue = Math.round(lightNeutral.h * 1e6) / 1e6
  const chromaScale = lightNeutral.c === 0 ? 0 : 1
  walkTokens(primitives, (node) => {
    if (node.$type === 'color' && typeof node.$value === 'string') {
      node.$value = retintOklchString(node.$value, lightHue, chromaScale)
    }
  })
  // Retint the dark surface/elevation slate progression onto the theme's
  // neutral hue (or chroma 0 for monochrome themes), and the light edge of form
  // controls with it, while keeping hex literals
  // for static WCAG AA evaluation.
  for (const path of [
    'color.surface.dark.canvas',
    'color.surface.dark.subtle',
    'color.surface.dark.muted',
    'color.raised.1',
    'color.raised.2',
    'color.raised.3',
    'color.raised.4',
    'color.raised.5',
    'color.control.border',
    // Opt-in: every token that reads the ink, in either mode, follows.
    ...(ink === 'tinted' ? ['color.ink', 'color.mist'] : []),
  ]) {
    const parts = path.split('.')
    let node = primitives
    for (const part of parts) {
      node = node?.[part]
    }
    if (isPlainObject(node) && isHexColor(node.$value)) {
      const parsed = oklchOfHex(node.$value)
      node.$value = hexFromOklch(parsed.l, parsed.c * chromaScale, lightHue)
    }
  }
}

/**
 * Writes each color override into both modes. The focus ring and `border.focus`
 * are one indicator drawn two ways, so `border.focus` sets the ring color that
 * it aliases and the two cannot disagree.
 */
function applyColorOverrides(semantic, semanticDark, colors) {
  for (const [token, value] of colors) {
    // Fills and labels wait for the generated ones, see applyActionOverrides.
    if (token.startsWith('action.')) continue
    const path = token === 'border.focus' ? 'focus.ring.color' : token
    setTokenValue(semantic, path, value.light)
    setOverlayTokenValue(semanticDark, path, 'color', value.dark)
  }
}

/** Writes the overrides that have one value for both modes. */
function applyValueOverrides(semantic, values) {
  for (const [token, value] of values) {
    setTokenValue(semantic, token, value)
    // A spring takes the time it needs. Its duration is a token of its own, and
    // only a spring has one below it.
    setTokenValue(semantic, `${token}.duration`, value)
  }
  const hairline = values.get('border.hairline.width')
  if (hairline !== undefined) {
    // By default the line is thinner on high-density screens. An exact width
    // applies there too.
    semantic.border.hairline.width.$extensions.ghostvue.highDpr = hairline
  }
}

/**
 * Lines that have to be seen, with the ramp they come from and the surfaces they
 * are drawn on. The generated edge of form controls is under 3:1 only on a page
 * color that the caller set, and the others also for a light seed. Those mark
 * selected rows as well, whose tint is about as strong as `surface.muted.bg`, so
 * a replacement should also be seen there.
 */
const VISIBLE_LINES = [
  {
    token: 'control.border',
    hue: 'neutral',
    surfaces: ['surface.bg'],
    preferred: ['surface.bg'],
  },
  ...['primary', 'success', 'warning', 'danger', 'info'].map((hue) => ({
    token: `border.${hue}`,
    hue,
    surfaces: PLAIN_SURFACES,
    preferred: [...PLAIN_SURFACES, 'surface.muted.bg'],
  })),
]

/**
 * Replaces a generated line that is under 3:1 on one of its surfaces with the
 * quietest shade of its ramp that reaches it there. A line that the caller set is
 * left alone.
 */
function fitLines(tokens, semantic, semanticDark, names) {
  const tokensByName = new Map(tokens.map((token) => [token.name, token]))
  let changed = false
  for (const { token, hue, surfaces, preferred } of VISIBLE_LINES) {
    if (names.has(token)) continue
    for (const mode of TOKEN_MODES) {
      const on = (background) => tokensByName.get(background).value[mode]
      const contrastOf = (hex, backgrounds) =>
        Math.min(...backgrounds.map((name) => wcagContrast(hex, on(name))))
      if (contrastOf(on(token), surfaces) >= WCAG_AA_GRAPHICS) continue
      const ramp = TOKEN_MODES.flatMap((from) =>
        rampCandidates(tokensByName, hue, from),
      ).sort(
        (left, right) =>
          contrastOf(left, surfaces) - contrastOf(right, surfaces),
      )
      const quietest = (backgrounds) =>
        ramp.find((hex) => contrastOf(hex, backgrounds) >= WCAG_AA_GRAPHICS)
      const line = quietest(preferred) ?? quietest(surfaces)
      if (!line) continue
      if (mode === 'light') setTokenValue(semantic, token, line)
      else setOverlayTokenValue(semanticDark, token, 'color', line)
      changed = true
    }
  }
  return changed
}

/**
 * The pairs a theme with color overrides must meet. The built-in chart series
 * colors are one fixed set, so on a surface the caller set, or next to a series
 * the caller set, they are the caller's to check: a failure here would reject a
 * brand's color for one that it did not choose. A series that is set is held to
 * the minimum for graphics, because the recipes write chart text in the text
 * color.
 */
function overrideContrastPairs(tokens, names) {
  const pairs = contrastPairs(tokens).flatMap((pair) => {
    const { fg, bg } = pair
    // A theme may choose a quieter edge on purpose.
    if (fg === 'control.border' && names.has(fg)) return []
    if (!fg.startsWith('chart.series.')) return [pair]
    if (!names.has(fg)) return names.has(bg) ? [] : [pair]
    return bg.startsWith('surface.')
      ? [{ ...pair, minimum: WCAG_AA_GRAPHICS }]
      : []
  })
  if (names.has('border.focus') || names.has('surface.bg')) {
    pairs.push(FOCUS_CONTRAST_PAIR)
  }
  // Setting only a series, a button or the glass must not change other text.
  const setsTextOrSurface = [...names].some(
    (name) => !/^(?:action|chart|material)\./.test(name),
  )
  return setsTextOrSurface ? [...pairs, ...RECESSED_TEXT_PAIRS] : pairs
}

/**
 * Throws when colors of a theme are unreadable, with a failure for each pair of
 * colors. Tokens often share a color: a failure then names the token that the
 * caller set, or else the `surface.*` one.
 */
function assertContrast(tokens, pairs, names, accents) {
  const rows = evaluateContrast(tokens, pairs)
  if (accents) rows.push(...evaluateButtonTextContrast(tokens, accents))
  if (names.has('material.glass.bg'))
    rows.push(...evaluateGlassContrast(tokens))
  const rank = ({ fg, bg }) =>
    (names.has(fg) ? 0 : 3) +
    (names.has(bg) ? 0 : bg.startsWith('surface.') ? 1 : 2)
  // Button text has a shade of its own where an exact fill is hard to read.
  const subjectOf = ({ fg, fgValue, mode, reason }) => {
    if (reason !== BUTTON_TEXT_REASON) return `${fg} ${fgValue}`
    const fill = tokens.find(({ name }) => name === fg)?.value[mode]
    return fill === fgValue
      ? `${fg} ${fgValue} as button text`
      : `${fgValue}, the button text for ${fg} ${fill},`
  }
  const failures = rows
    .filter((row) => !row.passesWcagAa)
    .sort((left, right) => rank(left) - rank(right))
    .filter(
      (row, index, sorted) =>
        !sorted.slice(0, index).some(
          (other) =>
            other.mode === row.mode &&
            other.fgValue === row.fgValue &&
            other.bgValue === row.bgValue &&
            other.minimum === row.minimum &&
            // Two unreadable colors that the caller set are both reported.
            (other.fg === row.fg || !names.has(row.fg)),
        ),
    )
    .map((row) => ({
      kind: 'contrast',
      token: row.fg,
      against: row.bg.replace(/ \(stop \d+\)$/, ''),
      mode: row.mode,
      color: row.fgValue,
      background: row.bgValue,
      measured: row.wcag,
      needed: row.minimum,
      message: `${subjectOf(row)} on ${row.bg} ${row.bgValue} (${row.mode}) is ${row.wcag.toFixed(2)}:1, needs ${row.minimum}:1`,
    }))
  if (failures.length === 0) return
  throw new DefineThemeError(
    `${names.size > 0 ? 'overrides fail' : 'Theme fails'} WCAG AA contrast: ${failures.map(({ message }) => message).join('; ')}`,
    failures,
  )
}

function relatedHue(tokenName) {
  for (const hue of RAMP_HUES) {
    if (tokenName.includes(`.${hue}.`) || tokenName.endsWith(`.${hue}`)) {
      return hue
    }
  }
  return 'neutral'
}

function tokenHex(tokensByName, name) {
  const token = tokensByName.get(name)
  if (!token) return undefined
  const value = token.value.light
  return isHexColor(value) ? value : undefined
}

function rampCandidates(tokensByName, hue, mode) {
  const hexes = []
  for (const step of RAMP_STEPS) {
    const name =
      mode === 'dark' ? `color.${hue}.dark.${step}` : `color.${hue}.${step}`
    const hex = tokenHex(tokensByName, name)
    if (hex) hexes.push(hex)
  }
  return hexes
}

function candidateForegrounds(tokensByName, fgName, mode) {
  const ordered = []
  const seen = new Set()
  const add = (hex) => {
    if (!hex || seen.has(hex)) return
    seen.add(hex)
    ordered.push(hex)
  }
  add(tokenHex(tokensByName, 'color.white'))
  add(tokenHex(tokensByName, 'color.ink'))
  add(tokenHex(tokensByName, 'color.mist'))
  const hue = relatedHue(fgName)
  for (const hex of rampCandidates(tokensByName, hue, mode)) add(hex)
  if (hue !== 'neutral') {
    for (const hex of rampCandidates(tokensByName, 'neutral', mode)) add(hex)
  }
  return ordered
}

function rampStepsForHue(tokensByName, hue, mode) {
  const steps = []
  for (const step of RAMP_STEPS) {
    const name =
      mode === 'dark' ? `color.${hue}.dark.${step}` : `color.${hue}.${step}`
    const hex = tokenHex(tokensByName, name)
    if (hex) steps.push({ step, hex })
  }
  return steps
}

function setTokenModeValue(tokensByName, name, mode, hex) {
  const token = tokensByName.get(name)
  if (token && isHexColor(hex)) {
    token.value[mode] = hex
  }
}

/**
 * Prefer a white (light) or ink (dark) label by walking action fills toward
 * a ramp step that already meets AA, instead of inventing an on-color that
 * cannot contrast with both a light rest fill and a dark press fill.
 *
 * Outline and ghost buttons and links are written in the fill, so it also has to
 * be readable on the page and on raised surfaces, which are lighter than the page
 * in dark mode. On surfaces of the caller that can take a step from the other end
 * of the ramp. Where no step does, the label decides alone, and the contrast check
 * reports the text.
 */
export function ensureReadableActionFills(tokens) {
  const tokensByName = new Map(tokens.map((token) => [token.name, token]))
  const white = tokenHex(tokensByName, 'color.white')
  const ink = tokenHex(tokensByName, 'color.ink')
  const mist = tokenHex(tokensByName, 'color.mist')

  for (const hue of [
    'primary',
    'neutral',
    'success',
    'warning',
    'danger',
    'info',
  ]) {
    const stem = `action.${hue}`
    if (!tokensByName.has(`${stem}.bg`) || !tokensByName.has(`${stem}.fg`)) {
      continue
    }
    for (const mode of TOKEN_MODES) {
      const fgPreference = mode === 'light' ? [white, ink] : [ink, mist, white]
      const ramp = rampStepsForHue(tokensByName, hue, mode)
      if (ramp.length === 0) continue
      const surfaces = BUTTON_SPOTLIGHT_TONES.includes(hue)
        ? PLAIN_SURFACES.map((name) => ({
            value: tokensByName.get(name)?.value[mode],
          })).filter(({ value }) => isHexColor(value))
        : []
      const start = ramp.findIndex(
        (entry) => entry.step === (mode === 'light' ? 700 : 400),
      )
      const from = start === -1 ? Math.floor(ramp.length / 2) : start
      const away = mode === 'light' ? 1 : -1
      const at = (index) => ramp[Math.min(ramp.length - 1, Math.max(0, index))]

      /** The first step from the seed that carries a label, with that label. */
      const walk = (direction, fits = () => true) => {
        for (const fg of fgPreference) {
          if (!fg) continue
          for (let index = from; ramp[index]; index += direction) {
            const chosen = { fg, index, direction }
            if (
              isReadableOn(fg, [{ value: ramp[index].hex }]) &&
              fits(chosen)
            ) {
              return chosen
            }
          }
        }
        return undefined
      }
      // Hover and active move the same way, so the label has to fit them too.
      const readsAsText = ({ fg, index, direction }) =>
        isReadableOn(ramp[index].hex, surfaces) &&
        isReadableOn(
          fg,
          [1, 2].map((step) => ({ value: at(index + step * direction).hex })),
        )
      const chosen =
        walk(away, readsAsText) ?? walk(-away, readsAsText) ?? walk(away)
      if (!chosen) continue

      const { fg, index, direction } = chosen
      const rest = at(index).hex
      const hover = at(index + direction).hex
      const active = at(index + 2 * direction).hex
      for (const [part, hex] of [
        ['fg', fg],
        ['bg', rest],
        ['bg.hover', hover],
        ['bg.active', active],
        ['gradient.from', rest],
        ['gradient.to', hover],
        ['border', rest],
      ]) {
        setTokenModeValue(tokensByName, `${stem}.${part}`, mode, hex)
      }
    }
  }
}

/**
 * Sets the exact button fills and labels over the generated ones. A fill is
 * flat, and its label, edge, hover and active colors follow it.
 *
 * Recipes also draw the tone where it is not behind a label: links, outlines,
 * bars. A fill that is hard to read there would hide them. Returns a private
 * property for each such tone, with the color to use instead: the generated one
 * in a mode where the fill is not readable, and the fill in the other mode.
 */
function applyActionOverrides(tokens, colors) {
  const tokensByName = new Map(tokens.map((token) => [token.name, token]))
  const accents = []
  for (const tone of BUTTON_SPOTLIGHT_TONES) {
    const stem = `action.${tone}`
    const fill = colors.get(`${stem}.bg`)
    const label = colors.get(`${stem}.fg`)
    const accent = {}
    for (const mode of TOKEN_MODES) {
      const read = (name) => tokensByName.get(name).value[mode]
      const set = (name, hex) =>
        setTokenModeValue(tokensByName, name, mode, hex)
      if (label) set(`${stem}.fg`, label[mode])
      if (!fill) continue
      const exact = fill[mode]
      accent[mode] = isReadableOn(
        exact,
        PLAIN_SURFACES.map((name) => ({ value: read(name) })),
      )
        ? `var(${cssVariableName(`${stem}.bg`)})`
        : read(`${stem}.bg`)
      const text =
        label?.[mode] ??
        [read('color.white'), read('color.ink')].find((hex) =>
          isReadableOn(hex, [{ value: exact }]),
        ) ??
        BLACK
      const { l, c, h } = oklchOfHex(exact)
      const step = oklchOfHex(text).l > l ? -FILL_HOVER_STEP : FILL_HOVER_STEP
      const shifted = (steps) =>
        hexFromOklch(Math.min(1, Math.max(0, l + steps * step)), c, h)
      set(`${stem}.fg`, text)
      set(`${stem}.bg`, exact)
      set(`${stem}.bg.hover`, shifted(1))
      set(`${stem}.bg.active`, shifted(2))
      for (const part of ['border', 'gradient.from', 'gradient.to']) {
        set(`${stem}.${part}`, exact)
      }
    }
    if (fill && TOKEN_MODES.some((mode) => isHexColor(accent[mode]))) {
      accents.push({ cssVar: `--_ghost-accent-${tone}`, value: accent })
    }
  }
  return accents
}

function lowestContrast(color, backgrounds) {
  return Math.min(...backgrounds.map(({ value }) => wcagContrast(color, value)))
}

function isReadableOn(color, backgrounds) {
  return lowestContrast(color, backgrounds) >= WCAG_AA_NORMAL_TEXT
}

/** The candidate with the most contrast, if one is readable on every background. */
function mostReadable(candidates, backgrounds) {
  let best
  for (const candidate of candidates) {
    if (!isReadableOn(candidate, backgrounds)) continue
    if (
      best === undefined ||
      lowestContrast(candidate, backgrounds) > lowestContrast(best, backgrounds)
    ) {
      best = candidate
    }
  }
  return best
}

/**
 * Walks white/ink and related ramps to pick an on-color that meets WCAG AA
 * against every paired background in that mode. Does not mutate the caller's
 * primary seed, nor the colors named in `names`, which the caller set exactly.
 * Throws when a pair still fails. Checks the standard semantic pairs unless
 * given others, and the text of outline and ghost buttons when given `accents`,
 * the list from `applyActionOverrides`.
 */
export function applyContrastAdjustments(
  tokens,
  pairs,
  names = new Set(),
  accents,
) {
  const tokensByName = new Map(tokens.map((token) => [token.name, token]))
  const results = evaluateContrast(tokens, pairs)
  const failingKeys = new Set(
    results
      .filter((row) => !row.passesWcagAa)
      .map((row) => `${row.fg}:${row.mode}`),
  )
  const groups = new Map()
  for (const row of results) {
    const key = `${row.fg}:${row.mode}`
    if (!failingKeys.has(key)) continue
    // An exact color is the caller's. Series colors and heatmap shades are fixed
    // sets, so replacing one would break its separation from its neighbors, and
    // the focus color is one indicator in every theme. Report those instead.
    if (
      names.has(row.fg) ||
      row.fg.startsWith('chart.') ||
      row.fg === 'border.focus'
    ) {
      continue
    }
    const group = groups.get(key) ?? {
      fg: row.fg,
      mode: row.mode,
      backgrounds: [],
    }
    group.backgrounds.push({ name: row.bg, value: row.bgValue })
    groups.set(key, group)
  }

  for (const group of groups.values()) {
    const fgToken = tokensByName.get(group.fg)
    if (!fgToken) {
      throw new DefineThemeError(`Cannot adjust missing foreground ${group.fg}`)
    }
    const candidates = candidateForegrounds(tokensByName, group.fg, group.mode)
    const all = group.backgrounds.filter(({ value }) => isHexColor(value))
    // When nothing is readable on every background, fit the ones the caller did
    // not set. Only the pairs that the caller's colors break are then reported.
    const generated = all.filter(({ name }) => !names.has(name))
    const best =
      mostReadable(candidates, all) ??
      (isReadableOn(fgToken.value[group.mode], generated)
        ? undefined
        : mostReadable(candidates, generated))
    // Without a candidate the color stays, and its failing pairs are reported.
    if (best) fgToken.value[group.mode] = best
  }

  assertContrast(tokens, pairs, names, accents)
  return tokens
}

function setOverlayTokenValue(tree, path, type, value) {
  const parts = path.split('.')
  let node = tree
  for (let i = 0; i < parts.length - 1; i += 1) {
    const part = parts[i]
    if (!isPlainObject(node[part])) {
      node[part] = {}
    }
    node = node[part]
  }
  const leaf = parts[parts.length - 1]
  node[leaf] = {
    ...(isPlainObject(node[leaf]) ? node[leaf] : {}),
    $type: type,
    $value: value,
  }
}

function snapshotTokenValues(tokens) {
  return new Map(
    tokens.map((token) => [
      token.name,
      { light: token.value.light, dark: token.value.dark },
    ]),
  )
}

function syncChangedTokens(before, tokens, semantic, semanticDark) {
  let changed = false
  for (const token of tokens) {
    if (token.tier !== 'semantic') continue
    const prev = before.get(token.name)
    if (!prev) continue
    const lightChanged = token.value.light !== prev.light
    const darkChanged = token.value.dark !== prev.dark
    if (lightChanged) {
      setTokenValue(semantic, token.name, token.value.light)
      changed = true
    }
    if (lightChanged || darkChanged) {
      setOverlayTokenValue(
        semanticDark,
        token.name,
        token.type,
        token.value.dark,
      )
      changed = true
    }
  }
  return changed
}

/** The full sheet and catalogs for one input, without the difference sheet. */
function compileTheme(input) {
  const { colors, values } = validateInput(input)
  const names = new Set(colors.keys())
  const roundness = input.roundness ?? 1
  const density = input.density ?? DEFAULT_DENSITY
  const motionIntensity = input.motionIntensity ?? 1
  const elevation = input.elevation ?? 'standard'
  const gradient = input.gradient ?? 'subtle'
  const interactivity = input.interactivity ?? 'subtle'
  const ink = input.ink ?? 'fixed'

  const seeds = buildSeeds(input)
  const primitives = clone(primitivesTemplate)
  const semantic = clone(semanticTemplate)
  const semanticDark = clone(semanticDarkTemplate)
  applyPrimitiveTint(primitives, seeds, ink)
  setTokenValue(semantic, 'roundness.amount', roundness)
  setTokenValue(semantic, 'motion.intensity', motionIntensity)
  applyElevationFlavor(semantic, elevation)
  applyElevationFlavor(semanticDark, elevation)
  pinActionGradientStops(semantic, 'light')
  pinActionGradientStops(semanticDark, 'dark')
  applyGradientFlavor(semantic, gradient, 'light')
  applyGradientFlavor(semanticDark, gradient, 'dark')
  applyInteractivityFlavor(semantic, interactivity)
  applyInteractivityFlavor(semanticDark, interactivity)
  if (input.chartScaleHue !== undefined) {
    const hue = resolveChartScaleHue(input.chartScaleHue)
    applyChartScaleHue(semantic, hue)
    applyChartScaleHue(semanticDark, hue)
  }
  if (ink === 'tinted') {
    // The dark focus color is pure white, which has no hue to tint.
    setOverlayTokenValue(
      semanticDark,
      'focus.ring.color',
      'color',
      '{color.mist}',
    )
  }
  // Omitted fontFamily leaves the aliases to font.family.sans untouched, so
  // the generated CSS stays byte-identical to themes without the input.
  if (input.fontFamily !== undefined) {
    const fontFamily = normalizeFontFamily(input.fontFamily)
    for (const path of FONT_FAMILY_TOKENS) {
      setTokenValue(semantic, path, fontFamily)
      setTokenDescription(
        semantic,
        path,
        'Theme font family from defineTheme fontFamily.',
      )
    }
  }
  // Same contract for the code face: omitted monoFamily keeps the alias to
  // font.family.mono, so flagship sheets stay byte-identical.
  if (input.monoFamily !== undefined) {
    setTokenValue(
      semantic,
      MONO_FAMILY_TOKEN,
      normalizeFontFamily(input.monoFamily, 'monoFamily'),
    )
    setTokenDescription(
      semantic,
      MONO_FAMILY_TOKEN,
      'Theme code font family from defineTheme monoFamily.',
    )
  }

  applyValueOverrides(semantic, values)

  const documents = [
    {
      file: 'generated/ramps.json',
      tier: 'primitive',
      tree: generateRampDocument(seeds),
    },
    { file: 'primitives.json', tier: 'primitive', tree: primitives },
    { file: 'semantic.json', tier: 'semantic', tree: semantic },
    {
      file: 'semantic.dark.json',
      tier: 'semantic',
      overlayMode: 'dark',
      tree: semanticDark,
    },
    {
      file: 'semantic.compact.json',
      tier: 'semantic',
      overlayDensity: 'compact',
      tree: clone(semanticCompactTemplate),
    },
    {
      file: 'semantic.spacious.json',
      tier: 'semantic',
      overlayDensity: 'spacious',
      tree: clone(semanticSpaciousTemplate),
    },
  ]

  // A theme with less motion shortens its interaction feedback. The update of
  // a progress value scales relative to the theme's own intensity, so every
  // theme starts at the default pace. At 0 it already stops; 1 keeps the
  // division valid.
  const compileOptions = {
    themeName: input.name,
    defaultDensity: density,
    printLight: input.print === 'light',
    progressIntensityBaseline: motionIntensity || 1,
    // Both modes can end up with one color: a status color or an override may
    // lead to it, and a button glow may be picked. Keep these tokens in the
    // mode rules, where the shared palette sheet declares them too; moved to
    // the once-per-host rule, they would leave `paletteCss` inheriting the
    // shared value.
    perModeTokens: new Set(sharedModeTokens),
  }
  if (colors.size > 0) {
    // The same for every color that varies without overrides.
    for (const token of compileTokenDocuments(documents, compileOptions)
      .tokens) {
      if (token.type === 'color' && token.value.light !== token.value.dark) {
        compileOptions.perModeTokens.add(token.name)
      }
    }
    // An exact fill makes the gradient flat, which can be one color as well.
    for (const tone of BUTTON_SPOTLIGHT_TONES) {
      compileOptions.perModeTokens.add(`gradient.action.${tone}`)
    }
    applyColorOverrides(semantic, semanticDark, colors)
  }
  let compiled = compileTokenDocuments(documents, compileOptions)
  if (fitLines(compiled.tokens, semantic, semanticDark, names)) {
    compiled = compileTokenDocuments(documents, compileOptions)
  }

  const beforeFill = snapshotTokenValues(compiled.tokens)
  ensureReadableActionFills(compiled.tokens)
  compileOptions.accents = applyActionOverrides(compiled.tokens, colors)
  if (syncChangedTokens(beforeFill, compiled.tokens, semantic, semanticDark)) {
    compiled = compileTokenDocuments(documents, compileOptions)
  }

  const pairs =
    colors.size > 0 ? overrideContrastPairs(compiled.tokens, names) : undefined
  const beforeContrast = snapshotTokenValues(compiled.tokens)
  const { accents } = compileOptions
  applyContrastAdjustments(compiled.tokens, pairs, names, accents)
  applyButtonSpotlights(compiled.tokens)
  if (
    syncChangedTokens(beforeContrast, compiled.tokens, semantic, semanticDark)
  ) {
    compiled = compileTokenDocuments(documents, compileOptions)
    // Tokens that alias an adjusted one have changed with it.
    assertContrast(compiled.tokens, pairs, names, accents)
  }

  return {
    name: input.name,
    css: compiled.css,
    tokens: compiled.tokens,
    manifest: compiled.manifest,
  }
}

/**
 * Compile a complete theme from brand knobs. Returns CSS scoped to
 * `[data-ghost-theme='name']`, plus `paletteCss`, the same palette as a
 * difference sheet for the shared palette sheet, stamped with that sheet's
 * hash.
 *
 * @param {object} input
 */
export function defineTheme(input) {
  const theme = compileTheme(input)
  let difference
  try {
    difference = renderPaletteDifferenceSheet(builtInPalettes.model, theme)
  } catch (error) {
    // A palette that lacks a shared declaration would quietly inherit the
    // shared value from a difference sheet, so it fails instead (ADR 0008).
    throw new DefineThemeError(
      error instanceof Error ? error.message : String(error),
    )
  }
  return {
    name: theme.name,
    css: theme.css,
    paletteCss: stampPaletteSheet(difference, sharedSheetHash, packageVersion),
    tokens: theme.tokens,
    manifest: theme.manifest,
  }
}

/**
 * The `default` palette's full sheet, compiled from the same DTCG templates
 * as `tokens.css` (the package build writes that file from these sources).
 */
function compileDefaultTheme() {
  return compileTokenDocuments([
    {
      file: 'generated/ramps.json',
      tier: 'primitive',
      tree: generateRampDocument(seedsTemplate),
    },
    { file: 'primitives.json', tier: 'primitive', tree: primitivesTemplate },
    { file: 'semantic.json', tier: 'semantic', tree: semanticTemplate },
    {
      file: 'semantic.dark.json',
      tier: 'semantic',
      overlayMode: 'dark',
      tree: semanticDarkTemplate,
    },
    {
      file: 'semantic.compact.json',
      tier: 'semantic',
      overlayDensity: 'compact',
      tree: semanticCompactTemplate,
    },
    {
      file: 'semantic.spacious.json',
      tier: 'semantic',
      overlayDensity: 'spacious',
      tree: semanticSpaciousTemplate,
    },
  ])
}

const defaultTheme = compileDefaultTheme()

/** Tokens that the shared palette sheet declares for each mode. */
const sharedModeTokens = new Set(BUTTON_SPOTLIGHT_TOKENS)

/*
 * The shared sheet is computed here, from the built-in palettes, rather than
 * read from a shipped file, so the package build (which writes
 * palettes/shared.css from this same object), `sharedSheetHash`, and every
 * `paletteCss` come from one computation and cannot drift. It costs four
 * token compiles (a few hundred milliseconds) when the module loads.
 */
function computeBuiltInPalettes() {
  const full = [
    { name: DEFAULT_THEME_NAME, css: defaultTheme.css },
    ...FLAGSHIP_THEME_INPUTS.map((input) => {
      const theme = compileTheme(input)
      return { name: theme.name, css: theme.css }
    }),
  ]
  const model = computeSharedPaletteSheet(full)
  return {
    model,
    sharedCss: model.css,
    full: Object.fromEntries(
      full.map((palette) => [palette.name, palette.css]),
    ),
    differences: Object.fromEntries(
      full.map((palette) => [
        palette.name,
        renderPaletteDifferenceSheet(model, palette),
      ]),
    ),
  }
}

const builtInPalettes = computeBuiltInPalettes()

for (const token of defaultTheme.tokens) {
  if (
    !isModeInvariant(token) &&
    builtInPalettes.sharedCss.includes(`${cssVariableName(token.name)}:`)
  ) {
    sharedModeTokens.add(token.name)
  }
}

/**
 * Build-time view of the built-in palettes: their full sheets, the shared
 * sheet, and their (unstamped) difference sheets. Used by the package build
 * to write `palettes/*.css`; not part of the published define entry.
 */
export function builtInPaletteSheets() {
  return {
    shared: builtInPalettes.sharedCss,
    full: { ...builtInPalettes.full },
    differences: { ...builtInPalettes.differences },
  }
}

/** Hash of the shared palette sheet this version of the package ships. */
export const sharedSheetHash = sharedPaletteSheetHash(builtInPalettes.sharedCss)

/**
 * Throws {@link DefineThemeError} unless `css` is a `paletteCss` sheet stamped
 * for the shared palette sheet this package version ships. A difference sheet
 * computed against another shared sheet would quietly lose or leak tokens, so
 * apps that check generated sheets in run this in CI.
 *
 * @param {string} css
 */
export function checkPaletteSheet(css) {
  if (typeof css !== 'string') {
    throw new DefineThemeError(
      'checkPaletteSheet expects the text of a defineTheme paletteCss sheet',
    )
  }
  const stamped = readPaletteSheetStamp(css)
  if (stamped === sharedSheetHash) return
  throw new DefineThemeError(
    stamped === null
      ? `Palette sheet has no shared-sheet stamp (expected ${sharedSheetHash}); regenerate it with defineTheme().paletteCss. Full sheets (defineTheme().css) need no check.`
      : `Palette sheet was generated for shared sheet ${stamped}, but @ghostvue/themes ${packageVersion} ships shared sheet ${sharedSheetHash}; regenerate it with defineTheme().paletteCss.`,
  )
}
