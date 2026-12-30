/**
 * Compiles DTCG token documents into CSS custom properties and a JSON catalog.
 * It has no Node imports, because `@ghostvue/themes/define/browser` runs it in
 * the browser; reading and writing the package's files is in token-files.js.
 *
 * Primitive files contribute both modes. Semantic files set the default
 * (light, and any token that does not change by mode). `semantic.dark.json`
 * overlays dark `$value`s onto existing semantic tokens so mode switching
 * stays in data rather than a proprietary DTCG extension.
 *
 * Color ramps are generated from `seeds.json` at compile time and written
 * next to the other outputs. Duration tokens emit
 * `calc(<ms> * var(--ghost-motion-intensity, 1))`. Unset `data-ghost-mode` follows
 * prefers-color-scheme in CSS, so SSR does not need a flash-prevention script.
 * Print keeps unset hosts on the light palette and flattens shadow tokens; an
 * explicit `data-ghost-mode` still wins in print (see renderPrintCss).
 */
import { isCompositeValue, serializeComposite } from './composite-tokens.js'
import { sha256Hex } from './sha256.js'

export const TOKEN_SCHEMA_VERSION = '1.0.0'
export const TOKEN_PACKAGE_NAME = '@ghostvue/themes'
export const DEFAULT_THEME_NAME = 'default'
export const TOKEN_MODES = ['light', 'dark']
export const TOKEN_DENSITIES = ['compact', 'comfortable', 'spacious']
export const DEFAULT_DENSITY = 'comfortable'
export const CSS_PREFIX = '--ghost-'
export const THEME_ATTRIBUTE = 'data-ghost-theme'
export const MODE_ATTRIBUTE = 'data-ghost-mode'
export const DENSITY_ATTRIBUTE = 'data-ghost-density'
export const ROUNDNESS_TOKEN_NAME = 'roundness.amount'
export const ROUNDNESS_VAR = `${CSS_PREFIX}roundness`

const ALIAS = /^\{([a-z0-9]+(?:\.[a-z0-9_-]+)*)\}$/i
const TOKEN_NAME = /^[a-z][a-z0-9]*(?:\.[a-z0-9][a-z0-9_-]*)+$/
const STANDALONE_SEMANTIC_TOKENS = new Set(['scrim'])

/**
 * Token hosts. `.ghost-themed-scope` is a recipe scope only — putting it here
 * would pin themed wrappers to `default` inside a nested `data-ghost-theme`.
 * `.ghost-theme` without the attribute is `default`; named themes match the
 * attribute only, including on the same element as `.ghost-theme`.
 */
export function themeHostSelector(themeName = DEFAULT_THEME_NAME) {
  if (themeName === DEFAULT_THEME_NAME) {
    return `:where(.ghost-theme:not([${THEME_ATTRIBUTE}]), [${THEME_ATTRIBUTE}='default'])`
  }
  return `:where([${THEME_ATTRIBUTE}='${themeName}'])`
}

/*
 * Nearest-host ownership. Every element below a token host belongs to its
 * nearest host: the closest ancestor-or-self with `.ghost-theme` or
 * `data-ghost-theme`. A host's own rules match the host element and stay
 * unscoped. Rules that reach below it (nested `data-ghost-mode` and
 * `data-ghost-density` elements, and the `:where(*)` duration/radius
 * re-declarations) sit in `@scope (<host>) to (<any host>)`, so they stop at
 * the next host of any theme. Without that limit an ancestor theme's
 * descendant branch also matched a nested host of another theme, and with
 * every block at zero specificity the sheet emitted last won.
 *
 * Why @scope rather than :not(): a selector cannot say "nearest host".
 * `:not(<host> <other host> *)` also drops `X > Y > X > [data-ghost-mode]`,
 * whose nearest host is X.
 *
 * Cascade invariants:
 * - Every selector, `:scope` included, stays inside :where(), so the blocks
 *   keep zero specificity and unlayered consumer CSS still wins.
 * - A scoped rule beats an unscoped one by proximity. Scoped rules therefore
 *   match only descendants (a scope's root matches only through `:scope`, and
 *   nested hosts are the scope limit), while host rules stay unscoped. The two
 *   never share a subject, so source order still decides between blocks.
 * - Every descendant rule in a sheet is rooted at the subject's nearest host,
 *   so those rules keep their relative source order as well.
 */
const TOKEN_HOST_LIMIT = `.ghost-theme, [${THEME_ATTRIBUTE}]`

function wrapSelectorList(selectors) {
  return `:where(${selectors})`
}

/**
 * Host selector parts. `host` matches the host element (unscoped), `scopedHost`
 * is the same condition on `:scope`, and `descendant` (optional) matches
 * elements below the host inside its @scope.
 */
function hostSelectors(cssHost, condition = '', descendant = null) {
  return {
    host: wrapSelectorList(`${cssHost}${condition}`),
    scopedHost: wrapSelectorList(`:scope${condition}`),
    descendant,
  }
}

function systemHostSelectors(cssHost) {
  return hostSelectors(
    cssHost,
    `:not([${MODE_ATTRIBUTE}]):not(:where([${MODE_ATTRIBUTE}] *))`,
  )
}

function hostAndModeSelectors(cssHost) {
  // Theme hosts and nested mode elements: everywhere the mode-varying
  // declarations are emitted, so reduced-motion, forced-color, and print
  // overrides reach the same elements.
  return hostSelectors(cssHost, '', wrapSelectorList(`[${MODE_ATTRIBUTE}]`))
}

function unsetDensityHostSelectors(cssHost) {
  const condition = `:not([${DENSITY_ATTRIBUTE}]):not(:where([${DENSITY_ATTRIBUTE}] *))`
  return {
    ...hostSelectors(cssHost, condition),
    // Outside :where(), so a theme's unset-density default is (0,1,0) and wins
    // over every other host rule of the sheet, whatever their order.
    host: `${cssHost}${condition}`,
  }
}

function densityHostSelectors(cssHost, density) {
  return hostSelectors(
    cssHost,
    `:where([${DENSITY_ATTRIBUTE}='${density}'])`,
    wrapSelectorList(`[${DENSITY_ATTRIBUTE}='${density}']`),
  )
}

/** Prefix every non-empty line with `spaces` spaces. */
function indentCss(text, spaces) {
  const prefix = ' '.repeat(spaces)
  return text
    .split('\n')
    .map((line) => (line === '' ? line : `${prefix}${line}`))
    .join('\n')
}

function cssRule(selector, declarations) {
  return `${selector} {\n${indentCss(declarations, 2)}\n}`
}

function cssBlock(prelude, chunks) {
  const body = chunks.filter(Boolean).join('\n\n')
  return `${prelude} {\n${indentCss(body, 2)}\n}`
}

function scopeToNearestHost(cssHost, chunks) {
  return cssBlock(`@scope (${cssHost}) to (${TOKEN_HOST_LIMIT})`, chunks)
}

/** Declarations on the host and, when it has one, its descendant branch. */
function renderHostBlock(cssHost, selectors, declarations) {
  if (!declarations) return ''
  const chunks = [cssRule(selectors.host, declarations)]
  if (selectors.descendant) {
    chunks.push(
      scopeToNearestHost(cssHost, [
        cssRule(selectors.descendant, declarations),
      ]),
    )
  }
  return chunks.join('\n\n')
}

/**
 * Declarations on the host, its descendant branch, and every element below
 * either. Duration/radius calc() must be declared on descendants, not only
 * the host. Custom properties otherwise substitute --ghost-motion-intensity /
 * --ghost-roundness on the host and inherit a resolved value, so a nested
 * knob would do nothing.
 */
function renderHostAndDescendantsBlock(cssHost, selectors, declarations) {
  if (!declarations) return ''
  // An unconditional host owns every element in its scope.
  if (selectors.scopedHost === ':where(:scope)') {
    return [
      cssRule(selectors.host, declarations),
      scopeToNearestHost(cssHost, [cssRule(':where(*)', declarations)]),
    ].join('\n\n')
  }
  const below = [`${selectors.scopedHost} :where(*)`]
  if (selectors.descendant) {
    below.push(selectors.descendant, `${selectors.descendant} :where(*)`)
  }
  return [
    cssRule(selectors.host, declarations),
    scopeToNearestHost(cssHost, [cssRule(below.join(', '), declarations)]),
  ].join('\n\n')
}

export function cssVariableName(tokenName) {
  // Public knob name is --ghost-roundness (0 sharp → 1 designed / pill).
  if (tokenName === ROUNDNESS_TOKEN_NAME) return ROUNDNESS_VAR
  return `${CSS_PREFIX}${tokenName.replaceAll('.', '-').replaceAll('_', '-')}`
}

export function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTokenNode(value) {
  return isPlainObject(value) && Object.hasOwn(value, '$value')
}

function authoredValue(value, label) {
  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }
  if (isCompositeValue(value)) {
    return value
  }
  throw new Error(
    `${label} must be a string, number, shadow, gradient, cubicBezier, or spring $value`,
  )
}

function readExtensionString(node, key) {
  const extensions = node.$extensions
  if (!isPlainObject(extensions)) return undefined
  const ghost = extensions['ghostvue']
  if (!isPlainObject(ghost)) return undefined
  const value = ghost[key]
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined
  }
  return value.trim()
}

function readHighDpr(node) {
  return readExtensionString(node, 'highDpr')
}

function readReducedMotion(node) {
  return readExtensionString(node, 'reducedMotion')
}

function readTouchMin(node) {
  return readExtensionString(node, 'touchMin')
}

/** `false` for a token that is documented but left out of the stylesheets. */
function readCssDeclared(node) {
  return node.$extensions?.ghostvue?.cssDeclared !== false
}

function parseAlias(value) {
  const match = value.match(ALIAS)
  return match ? match[1] : null
}

function flattenTokens(node, path, file) {
  if (!isPlainObject(node)) {
    throw new Error(
      `${file}: expected an object at ${path.join('.') || '(root)'}`,
    )
  }

  const tokens = []
  if (isTokenNode(node)) {
    if (path.length === 0) {
      throw new Error(`${file}: the document root cannot be a token`)
    }
    const name = path.join('.')
    if (!STANDALONE_SEMANTIC_TOKENS.has(name) && !TOKEN_NAME.test(name)) {
      throw new Error(`${file}: token name "${name}" is not dotted role.part…`)
    }
    const type = node.$type
    if (typeof type !== 'string' || type.trim() === '') {
      throw new Error(`${file}: token "${name}" is missing $type`)
    }
    const description =
      typeof node.$description === 'string' ? node.$description : ''
    tokens.push({
      name,
      type: type.trim(),
      description,
      authored: authoredValue(node.$value, `${file} token "${name}"`),
      highDpr: readHighDpr(node),
      reducedMotion: readReducedMotion(node),
      touchMin: readTouchMin(node),
      cssDeclared: readCssDeclared(node),
    })
    // A rest-state token may nest interaction states (bg + bg.hover).
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$')) continue
      if (!isPlainObject(child)) {
        throw new Error(
          `${file}: "${[...path, key].join('.')}" must be a group or a token`,
        )
      }
      tokens.push(...flattenTokens(child, [...path, key], file))
    }
    return tokens
  }

  for (const [key, child] of Object.entries(node)) {
    if (key.startsWith('$')) continue
    if (!isPlainObject(child)) {
      throw new Error(
        `${file}: "${[...path, key].join('.')}" must be a group or a token`,
      )
    }
    tokens.push(...flattenTokens(child, [...path, key], file))
  }
  return tokens
}

function assertPrimitiveAlias(tokensByName, fromName, alias) {
  const token = tokensByName.get(fromName)
  if (!token || token.tier !== 'primitive') return
  const target = tokensByName.get(alias)
  if (target && target.tier !== 'primitive') {
    throw new Error(
      `Primitive token "${fromName}" may not alias semantic token "${alias}"`,
    )
  }
}

function resolveAuthored(tokensByName, name, mode, stack) {
  const token = tokensByName.get(name)
  if (!token) {
    throw new Error(`Unknown token "${name}"`)
  }
  const nextStack = [...stack, `${name}:${mode}`]
  if (stack.includes(`${name}:${mode}`)) {
    throw new Error(`Cyclic token alias: ${nextStack.join(' -> ')}`)
  }
  return resolveTokenValue(
    tokensByName,
    token.authored[mode],
    mode,
    nextStack,
    name,
  )
}

function interpolateEmbeddedAliases(
  tokensByName,
  value,
  mode,
  stack,
  fromName,
) {
  return value.replace(
    /\{([a-z0-9]+(?:\.[a-z0-9_-]+)*)\}/gi,
    (match, alias) => {
      if (!tokensByName.has(alias)) {
        throw new Error(`Unknown token "${alias}"`)
      }
      assertPrimitiveAlias(tokensByName, fromName, alias)
      const resolved = resolveAuthored(tokensByName, alias, mode, stack)
      if (typeof resolved === 'object') {
        throw new Error(
          `Token "${fromName}" cannot interpolate composite alias "${alias}"`,
        )
      }
      return String(resolved)
    },
  )
}

function resolveTokenValue(tokensByName, value, mode, stack, fromName) {
  if (typeof value === 'number' || typeof value === 'boolean') {
    return value
  }
  if (typeof value === 'string') {
    const alias = parseAlias(value)
    if (alias) {
      assertPrimitiveAlias(tokensByName, fromName, alias)
      return resolveAuthored(tokensByName, alias, mode, stack)
    }
    if (value.includes('{')) {
      return interpolateEmbeddedAliases(
        tokensByName,
        value,
        mode,
        stack,
        fromName,
      )
    }
    return value
  }
  if (Array.isArray(value)) {
    return value.map((item) =>
      resolveTokenValue(tokensByName, item, mode, stack, fromName),
    )
  }
  if (isPlainObject(value)) {
    const resolved = {}
    for (const [key, child] of Object.entries(value)) {
      resolved[key] = resolveTokenValue(
        tokensByName,
        child,
        mode,
        stack,
        fromName,
      )
    }
    return resolved
  }
  throw new Error(
    `Unsupported $value for token "${fromName}": ${JSON.stringify(value)}`,
  )
}

function aliasTarget(authored) {
  return typeof authored === 'string' ? parseAlias(authored) : null
}

export function compileTokenDocuments(documents, options = {}) {
  /** @type {Map<string, { name: string, type: string, description: string, tier: string, authored: { light: string, dark: string } }>} */
  const tokensByName = new Map()

  for (const document of documents) {
    const flattened = flattenTokens(document.tree, [], document.file)
    for (const entry of flattened) {
      if (document.overlayMode) {
        const existing = tokensByName.get(entry.name)
        if (!existing) {
          throw new Error(
            `${document.file}: overlay token "${entry.name}" has no base token`,
          )
        }
        if (existing.tier !== 'semantic' || document.tier !== 'semantic') {
          throw new Error(
            `${document.file}: only semantic tokens may have mode overlays`,
          )
        }
        existing.authored[document.overlayMode] = entry.authored
        if (entry.type !== existing.type) {
          throw new Error(
            `${document.file}: overlay token "${entry.name}" changes $type`,
          )
        }
        continue
      }

      if (document.overlayDensity) {
        const existing = tokensByName.get(entry.name)
        if (!existing) {
          throw new Error(
            `${document.file}: overlay token "${entry.name}" has no base token`,
          )
        }
        if (existing.tier !== 'semantic' || document.tier !== 'semantic') {
          throw new Error(
            `${document.file}: only semantic tokens may have density overlays`,
          )
        }
        if (entry.type !== existing.type) {
          throw new Error(
            `${document.file}: overlay token "${entry.name}" changes $type`,
          )
        }
        existing.densityAuthored = existing.densityAuthored ?? {}
        existing.densityAuthored[document.overlayDensity] = entry.authored
        continue
      }

      if (tokensByName.has(entry.name)) {
        throw new Error(`${document.file}: duplicate token "${entry.name}"`)
      }
      tokensByName.set(entry.name, {
        name: entry.name,
        type: entry.type,
        description: entry.description,
        tier: document.tier,
        authored: { light: entry.authored, dark: entry.authored },
        highDpr: entry.highDpr,
        reducedMotion: entry.reducedMotion,
        touchMin: entry.touchMin,
        cssDeclared: entry.cssDeclared,
        densityAuthored: undefined,
      })
    }
  }

  const tokens = [...tokensByName.values()]
    .map((token) => {
      const value = {
        light: serializeComposite(
          token.type,
          resolveAuthored(tokensByName, token.name, 'light', []),
        ),
        dark: serializeComposite(
          token.type,
          resolveAuthored(tokensByName, token.name, 'dark', []),
        ),
      }
      const aliases = {
        light: aliasTarget(token.authored.light),
        dark: aliasTarget(token.authored.dark),
      }
      const compiled = {
        name: token.name,
        type: token.type,
        tier: token.tier,
        description: token.description,
        value,
      }
      if (token.tier === 'semantic') {
        compiled.cssVar = cssVariableName(token.name)
      }
      if (!token.cssDeclared) {
        compiled.cssDeclared = false
      }
      if (token.highDpr) {
        compiled.highDpr = token.highDpr
      }
      if (token.reducedMotion) {
        compiled.reducedMotion = token.reducedMotion
      }
      if (token.touchMin) {
        compiled.touchMin = token.touchMin
      }
      if (token.densityAuthored) {
        const density = {}
        for (const [name, authored] of Object.entries(token.densityAuthored)) {
          density[name] = serializeComposite(
            token.type,
            resolveTokenValue(
              tokensByName,
              authored,
              'light',
              [`${token.name}:${name}`],
              token.name,
            ),
          )
        }
        compiled.density = density
      }
      if (aliases.light || aliases.dark) {
        compiled.aliases = {
          light: aliases.light,
          dark: aliases.dark,
        }
      }
      return compiled
    })
    .sort((left, right) => left.name.localeCompare(right.name))

  const themeName = options.themeName ?? DEFAULT_THEME_NAME
  const defaultDensity = options.defaultDensity ?? DEFAULT_DENSITY

  return {
    tokens,
    css: renderTokenCss(tokens, options),
    manifest: renderTokenManifest(tokens, { themeName, defaultDensity }),
  }
}

export function semanticTokens(tokens) {
  return tokens.filter((token) => token.tier === 'semantic')
}

function durationTokens(tokens) {
  return semanticTokens(tokens).filter((token) => token.type === 'duration')
}

export function usesRoundness(token) {
  if (token.tier !== 'semantic' || token.type !== 'dimension') return false
  if (token.name === ROUNDNESS_TOKEN_NAME) return false
  return (
    token.name.startsWith('radius.') ||
    token.name.endsWith('.radius') ||
    token.name.includes('.radius.')
  )
}

function roundnessTokens(tokens) {
  return semanticTokens(tokens).filter(usesRoundness)
}

function restSemanticTokens(tokens) {
  return semanticTokens(tokens).filter(
    (token) => token.type !== 'duration' && !usesRoundness(token),
  )
}

function densitySensitiveTokens(tokens) {
  return semanticTokens(tokens).filter((token) => token.density)
}

export function densityCssValue(token, density) {
  if (density === DEFAULT_DENSITY) return token.value.light
  return token.density?.[density] ?? token.value.light
}

const MOTION_INTENSITY_VAR = `${CSS_PREFIX}motion-intensity`

function cssRuntimeValue(token, value) {
  if (token.type === 'duration') {
    // Intensity is unitless 0–1 so consumers can scale every duration from any
    // subtree without rewriting each --ghost-motion-duration-* property.
    const scaled = `${value} * var(${MOTION_INTENSITY_VAR}, 1)`
    // A loop is never over, so a shorter one is more motion, not less: it
    // keeps its pace above 0 and stops at 0. Set here so a consumer's
    // replacement duration still wins verbatim.
    if (token.name === 'action.spinner.duration') {
      return `calc(${value} * min(1, var(${MOTION_INTENSITY_VAR}, 1) * 1e9))`
    }
    // The update of a progress value ends, so it scales, relative to the
    // theme's own intensity.
    if (token.name === 'motion.duration.fast') {
      return `calc(${scaled} / var(--_ghost-progress-update-baseline, 1))`
    }
    return `calc(${scaled})`
  }
  if (usesRoundness(token)) {
    // Roundness is unitless 0–1 so a nested --ghost-roundness re-evaluates every
    // radius without rewriting each property. 0 is sharp; 1 is the designed
    // radius (pill for radius.pill).
    return `calc(${value} * var(${ROUNDNESS_VAR}, 1))`
  }
  return value
}

export function dimensionToPx(value) {
  const match = String(value)
    .trim()
    .match(/^(-?[\d.]+)(px|rem)$/i)
  if (!match) return null
  const amount = Number(match[1])
  if (!Number.isFinite(amount)) return null
  return match[2].toLowerCase() === 'rem' ? amount * 16 : amount
}

export function maxCssDimension(value, floor) {
  const valuePx = dimensionToPx(value)
  const floorPx = dimensionToPx(floor)
  if (valuePx == null || floorPx == null) {
    return `max(${value}, ${floor})`
  }
  return valuePx >= floorPx ? value : floor
}

function renderCustomProperties(tokens, mode) {
  return tokens
    .map(
      (token) =>
        `${token.cssVar}: ${cssRuntimeValue(token, token.value[mode])};`,
    )
    .join('\n')
}

/*
 * Mode-invariant tokens (the same value in light and dark: type, spacing,
 * control sizes, radius, motion, opacity) are declared once per host, not on
 * nested `data-ghost-mode` elements. Such an element therefore keeps the
 * host's density, touch-floor and high-DPR overrides, and any app override
 * set on a wrapper above it, instead of resetting them. Invariance is judged
 * on the emitted value, so a defineTheme input that does vary one of these by
 * mode makes it mode-varying.
 *
 * Mode-varying tokens are declared once on the host and once on nested mode
 * elements, each time as one value that holds both modes:
 *
 *   --ghost-surface-bg: var(--_ghost-light, #ffffff)var(--_ghost-dark, #0b1120);
 *
 * Exactly one of the two switches is on. An "on" switch is `initial`, the
 * guaranteed-invalid value, so its var() takes the fallback (the token value).
 * An "off" switch is empty, so its var() contributes nothing. The computed
 * token is then exactly the active mode's value: no space separates the two
 * var() calls because it would end up in that value. Only the switches are
 * set per mode (renderModeSwitchCss), where each palette used to repeat every
 * color for the system preference, the host's own mode, a nested mode, and an
 * ancestor's mode, in both modes.
 *
 * `light-dark()` is not an alternative: it only takes colors (shadows and
 * gradients vary too), and a custom property keeps it unresolved, so a value
 * inherited into an element with another `color-scheme` would change.
 */
const LIGHT_SWITCH = '--_ghost-light'
const DARK_SWITCH = '--_ghost-dark'
const SWITCH_ON = 'initial'
/*
 * An empty value, spelled through a property nothing sets. A literal empty
 * declaration (`--x: ;`) means the same, but some CSS minifiers drop it.
 */
const SWITCH_OFF = 'var(--_ghost-off,)'

function modeSwitches(mode) {
  const light = mode === 'light'
  return [
    `${LIGHT_SWITCH}: ${light ? SWITCH_ON : SWITCH_OFF};`,
    `${DARK_SWITCH}: ${light ? SWITCH_OFF : SWITCH_ON};`,
  ].join('\n')
}

function modeSwitchedValue(light, dark) {
  return `var(${LIGHT_SWITCH}, ${light})var(${DARK_SWITCH}, ${dark})`
}

function renderModeVaryingProperties(tokens) {
  return tokens
    .map((token) => {
      const light = cssRuntimeValue(token, token.value.light)
      const dark = cssRuntimeValue(token, token.value.dark)
      return `${token.cssVar}: ${modeSwitchedValue(light, dark)};`
    })
    .join('\n')
}

/**
 * Sets the mode switches. An element with `data-ghost-mode` sets them for
 * itself and everything below it, inside or outside a theme host, so a host
 * under a forced-mode ancestor inherits that mode. A host with no mode on
 * itself or above it follows the system preference, on screen only: print
 * keeps the light palette (see renderPrintCss).
 */
function renderModeSwitchCss(systemHost) {
  return [
    ...TOKEN_MODES.map((mode) =>
      cssRule(
        wrapSelectorList(`[${MODE_ATTRIBUTE}='${mode}']`),
        modeSwitches(mode),
      ),
    ),
    cssRule(systemHost.host, modeSwitches('light')),
    cssBlock('@media screen and (prefers-color-scheme: dark)', [
      cssRule(systemHost.host, modeSwitches('dark')),
    ]),
  ].join('\n\n')
}

/** Whether a token has the same CSS value in light and dark mode. */
export function isModeInvariant(token) {
  return (
    cssRuntimeValue(token, token.value.light) ===
    cssRuntimeValue(token, token.value.dark)
  )
}

/**
 * Tokens named in `perModeTokens` count as mode-varying even when both modes
 * resolve to one value. Only defineTheme passes it.
 */
function splitByMode(tokens, perModeTokens) {
  const once = (token) =>
    isModeInvariant(token) && !perModeTokens?.has(token.name)
  return {
    invariant: tokens.filter(once),
    varying: tokens.filter((token) => !once(token)),
  }
}

export function forcedColorForToken(token) {
  if (token.tier !== 'semantic' || token.type !== 'color') return null
  const { name } = token
  // Preserve page visibility when forced colors would make a backdrop opaque.
  if (name === 'scrim') return 'transparent'
  if (name.startsWith('focus.ring')) {
    return name.endsWith('contrast') ? 'Canvas' : 'Highlight'
  }
  if (name.startsWith('action.')) {
    if (name.includes('.fg')) return 'ButtonText'
    if (name.includes('.border')) return 'ButtonText'
    if (name.includes('.bg')) return 'ButtonFace'
    return null
  }
  if (name === 'surface.inverse.bg') return 'CanvasText'
  if (name === 'surface.inverse.fg' || name === 'text.inverse') return 'Canvas'
  if (
    (name.startsWith('surface.') && name.includes('.bg')) ||
    (name.startsWith('status.') && name.includes('.bg')) ||
    (name.startsWith('elevation.') && name.includes('.bg')) ||
    (name.startsWith('material.') && name.includes('.bg'))
  ) {
    return 'Canvas'
  }
  // A shade alone never carries a number, so its text can take over.
  if (/^chart\.scale\.\d+$/.test(name)) return 'Canvas'
  if (name.startsWith('surface.fg') || name.startsWith('text.'))
    return 'CanvasText'
  if (
    name.startsWith('border.') ||
    name.startsWith('status.') ||
    (name.startsWith('elevation.') && name.includes('.border')) ||
    (name.startsWith('material.') && name.includes('.border'))
  ) {
    return 'CanvasText'
  }
  return 'CanvasText'
}

function renderForcedColors(tokens) {
  return semanticTokens(tokens)
    .map((token) => {
      const systemColor = forcedColorForToken(token)
      if (!systemColor || !token.cssVar) return null
      return `${token.cssVar}: ${systemColor};`
    })
    .filter((line) => line !== null)
    .join('\n')
}

/*
 * Radius and duration tokens are declared on every element below a host so a
 * nested --ghost-roundness or --ghost-motion-intensity rescales them (see
 * renderHostAndDescendantsBlock). On its own that would also discard a value
 * an app sets on a wrapper, such as `--ghost-radius-md: 12px`, because each
 * element inside declares the token again.
 *
 * Every element therefore also records the values the theme computes there
 * (`own`, one list per group). The tokens differ from that list exactly when
 * something outside this layer set one of them, or passed such a value down.
 * A style query compares the two on the parent and switches the group to
 * `inherit`, so the override travels like any other token until something
 * nearer sets a value.
 *
 * `scale` records the knob the inherited values were computed with. When a
 * nested element changes the knob, the elements below it see a different one,
 * stop inheriting, and compute their own values again. An element with
 * `data-ghost-density` starts from that density's radii for the same reason.
 * A query cannot see the element it styles, so a knob set directly on an
 * element that inherits an override takes effect below that element only.
 *
 * One query per group rather than per token: a query per token costs
 * measurable style time on every element of a large page. Engines without
 * style queries for custom properties skip the rule and keep the theme's
 * values below the wrapper.
 */
const RADIUS_OVERRIDES = {
  name: 'radius',
  knob: ROUNDNESS_VAR,
  target: `:where(:not([${DENSITY_ATTRIBUTE}]))`,
}
const DURATION_OVERRIDES = {
  name: 'duration',
  knob: MOTION_INTENSITY_VAR,
  target: ':where(*)',
}

function overrideVar(group, part) {
  return `--_ghost-${group.name}-${part}`
}

/** The theme's own value of every token in the group, as one declaration. */
function renderOwnValues(group, tokens, valueOf) {
  if (tokens.length === 0) return ''
  return `${overrideVar(group, 'own')}: ${tokens.map(valueOf).join(' ')};`
}

function modeCssValue(token, varying) {
  const light = cssRuntimeValue(token, token.value.light)
  if (!varying.includes(token)) return light
  return modeSwitchedValue(light, cssRuntimeValue(token, token.value.dark))
}

/** What the group's style query compares with, at the default density. */
function renderOverrideSignature(group, tokens, varying) {
  if (tokens.length === 0) return ''
  return joinDeclarations(
    `${overrideVar(group, 'scale')}: var(${group.knob}, 1);`,
    renderOwnValues(group, tokens, (token) => modeCssValue(token, varying)),
  )
}

/** Keeps an override of the group on the elements below it. */
function renderInheritedOverrides(cssHost, group, tokens) {
  if (tokens.length === 0) return ''
  const scale = overrideVar(group, 'scale')
  const own = overrideVar(group, 'own')
  const now = tokens.map((token) => `var(${token.cssVar})`).join(' ')
  const inherited = [...tokens.map((token) => token.cssVar), scale]
  return cssBlock(
    `@container style(${scale}: var(${group.knob}, 1)) and (not style(${own}: ${now}))`,
    [
      scopeToNearestHost(cssHost, [
        cssRule(
          group.target,
          inherited.map((name) => `${name}: inherit;`).join('\n'),
        ),
      ]),
    ],
  )
}

/**
 * Progress updates run at the palette's designed speed (see cssRuntimeValue),
 * which the indicator computes for itself. An override of another duration
 * must not replace that with its parent's value; one of this token still does.
 */
function renderProgressUpdateDuration(cssHost, tokens, varying) {
  const fast = tokens.find((token) => token.name === 'motion.duration.fast')
  if (!fast) return ''
  const themeValue = `${fast.cssVar}: ${modeCssValue(fast, varying)}`
  return cssBlock(`@container style(${themeValue})`, [
    scopeToNearestHost(cssHost, [
      cssRule(
        ":where(.ghost-progress > [data-part='indicator'])",
        `${themeValue};`,
      ),
    ]),
  ])
}

/*
 * The token set's own "no shadow" value (see action.shadow.press). A zero,
 * transparent shadow rather than `none` keeps comma-separated recipe values
 * such as `var(--ghost-elevation-3-shadow), var(--ghost-elevation-3-highlight)`
 * valid, so the rest of the declaration (for example a focus ring) survives.
 */
const PRINT_SHADOW = '0px 0px 0px 0px transparent'

function renderPrintShadows(tokens) {
  return semanticTokens(tokens)
    .filter((token) => token.type === 'shadow' && token.cssVar)
    .map((token) => `${token.cssVar}: ${PRINT_SHADOW};`)
    .join('\n')
}

/*
 * Print defaults (maintainer decision): paper is light, so a host with no
 * data-ghost-mode prints the light palette even when the system prefers dark.
 * The dark system switches are limited to `screen` for that, and `color-scheme`
 * drops to light so UA-painted canvas and form controls match. An explicit
 * data-ghost-mode is the documented opt-out and is left untouched; its mode
 * switches are not media-gated. A defineTheme `print: 'light'` sheet removes
 * that opt-out. Shadows are dropped wherever the sheet
 * declares them, mirroring the forced-colors block: on every theme host and
 * on nested mode elements.
 */
function renderPrintCss(tokens, cssHost, systemHost, hostAndModes, light) {
  const shadows = renderPrintShadows(tokens)
  // The switches select every color's mode, overrides included, and
  // color-scheme with them. Important, so that neither the order sheets load
  // in nor the layer of a difference sheet lets a mode rule win.
  const lightSwitches = light
    ? renderHostBlock(
        cssHost,
        hostAndModes,
        modeSwitches('light').replaceAll(';', ' !important;'),
      )
    : ''
  return cssBlock(
    '@media print',
    [
      cssRule(systemHost.host, 'color-scheme: light;'),
      renderHostBlock(cssHost, hostAndModes, shadows),
      lightSwitches,
    ].filter(Boolean),
  )
}

function renderHighDprProperties(tokens) {
  return semanticTokens(tokens)
    .filter((token) => token.highDpr && token.cssVar)
    .map((token) => `${token.cssVar}: ${token.highDpr};`)
    .join('\n')
}

function renderReducedMotionProperties(tokens) {
  return tokens
    .filter((token) => token.reducedMotion && token.cssVar)
    .map(
      (token) =>
        `${token.cssVar}: ${cssRuntimeValue(token, token.reducedMotion)};`,
    )
    .join('\n')
}

function renderDensityProperties(tokens, density) {
  return tokens
    .map((token) => {
      const value = densityCssValue(token, density)
      return `${token.cssVar}: ${cssRuntimeValue(token, value)};`
    })
    .join('\n')
}

function splitDensityTokens(tokens) {
  const sensitive = densitySensitiveTokens(tokens)
  return {
    rest: sensitive.filter((token) => !usesRoundness(token)),
    round: sensitive.filter(usesRoundness),
  }
}

/**
 * Density-sensitive radii, plus the radius signature at that density (see
 * the scaled-token override comment above).
 */
function renderDensityRadii(tokens, round, density) {
  if (round.length === 0) return ''
  return joinDeclarations(
    renderDensityProperties(round, density),
    renderOwnValues(RADIUS_OVERRIDES, roundnessTokens(tokens), (token) =>
      cssRuntimeValue(token, densityCssValue(token, density)),
    ),
  )
}

function renderDensityCss(tokens, cssHost) {
  const { rest, round } = splitDensityTokens(tokens)
  return TOKEN_DENSITIES.map((density) => {
    const selectors = densityHostSelectors(cssHost, density)
    return [
      renderHostBlock(
        cssHost,
        selectors,
        renderDensityProperties(rest, density),
      ),
      renderHostAndDescendantsBlock(
        cssHost,
        selectors,
        renderDensityRadii(tokens, round, density),
      ),
    ]
      .filter(Boolean)
      .join('\n\n')
  })
    .filter(Boolean)
    .join('\n\n')
}

function renderUnsetDensityCss(tokens, cssHost, defaultDensity) {
  if (defaultDensity === DEFAULT_DENSITY) return ''
  const { rest, round } = splitDensityTokens(tokens)
  const selectors = unsetDensityHostSelectors(cssHost)
  return [
    renderHostBlock(
      cssHost,
      selectors,
      renderDensityProperties(rest, defaultDensity),
    ),
    renderHostAndDescendantsBlock(
      cssHost,
      selectors,
      renderDensityRadii(tokens, round, defaultDensity),
    ),
  ]
    .filter(Boolean)
    .join('\n\n')
}

function touchFloorTokens(tokens) {
  return semanticTokens(tokens).filter(
    (token) => token.touchMin && token.cssVar,
  )
}

function renderTouchFloor(touchTokens, density) {
  return touchTokens
    .map((token) => {
      const value = densityCssValue(token, density)
      return `${token.cssVar}: ${maxCssDimension(value, token.touchMin)};`
    })
    .join('\n')
}

function renderCoarsePointerCss(tokens, cssHost, defaultDensity) {
  const touchTokens = touchFloorTokens(tokens)
  if (touchTokens.length === 0) return ''
  return cssBlock('@media (pointer: coarse)', [
    renderHostBlock(
      cssHost,
      unsetDensityHostSelectors(cssHost),
      renderTouchFloor(touchTokens, defaultDensity),
    ),
    ...TOKEN_DENSITIES.map((density) =>
      renderHostBlock(
        cssHost,
        densityHostSelectors(cssHost, density),
        renderTouchFloor(touchTokens, density),
      ),
    ),
  ])
}

function renderHighDprCss(tokens, cssHost) {
  const vars = renderHighDprProperties(tokens)
  if (!vars) return ''
  return cssBlock(
    '@media (min-resolution: 2dppx), (-webkit-min-device-pixel-ratio: 2)',
    [cssRule(cssHost, vars)],
  )
}

function joinDeclarations(...groups) {
  return groups.filter(Boolean).join('\n')
}

export function renderTokenCss(allTokens, options = {}) {
  const tokens = allTokens.filter((token) => token.cssDeclared !== false)
  const themeName = options.themeName ?? DEFAULT_THEME_NAME
  const defaultDensity = options.defaultDensity ?? DEFAULT_DENSITY
  const cssHost = themeHostSelector(themeName)
  const systemHost = systemHostSelectors(cssHost)
  const hostAndModes = hostAndModeSelectors(cssHost)
  const restTokens = restSemanticTokens(tokens)
  const durationTokenList = durationTokens(tokens)
  const radiusTokens = roundnessTokens(tokens)
  const rest = splitByMode(restTokens, options.perModeTokens)
  const durations = splitByMode(durationTokenList)
  const radii = splitByMode(radiusTokens)
  const invariantVars = renderCustomProperties(rest.invariant, 'light')
  const invariantDescendantVars = joinDeclarations(
    renderCustomProperties(durations.invariant, 'light'),
    renderCustomProperties(radii.invariant, 'light'),
    renderOverrideSignature(
      DURATION_OVERRIDES,
      durationTokenList,
      durations.varying,
    ),
    renderOverrideSignature(RADIUS_OVERRIDES, radiusTokens, radii.varying),
  )
  // Private properties beside the tokens. The recipes fall back to the token.
  const accents = options.accents ?? []
  const varyingVars = joinDeclarations(
    renderModeVaryingProperties(rest.varying),
    accents
      .map(
        ({ cssVar, value }) =>
          `${cssVar}: ${modeSwitchedValue(value.light, value.dark)};`,
      )
      .join('\n'),
  )
  const varyingDescendantVars = renderModeVaryingProperties([
    ...durations.varying,
    ...radii.varying,
  ])

  const reducedRest = renderReducedMotionProperties(restTokens)
  const reducedDescendant = joinDeclarations(
    renderReducedMotionProperties(durationTokenList),
    renderReducedMotionProperties(radiusTokens),
  )
  const reducedMotionBlock =
    reducedRest || reducedDescendant
      ? cssBlock('@media (prefers-reduced-motion: reduce)', [
          renderHostBlock(cssHost, hostAndModes, reducedRest),
          renderHostAndDescendantsBlock(
            cssHost,
            hostAndModes,
            reducedDescendant,
          ),
        ])
      : ''
  const forcedVars = joinDeclarations(
    renderForcedColors(tokens),
    accents.map(({ cssVar }) => `${cssVar}: initial;`).join('\n'),
  )
  const forcedColorsBlock = forcedVars
    ? cssBlock('@media (forced-colors: active)', [
        renderHostBlock(cssHost, hostAndModes, forcedVars),
      ])
    : ''

  const densityLabel =
    defaultDensity === DEFAULT_DENSITY
      ? 'comfortable'
      : `${defaultDensity} under this theme, comfortable globally for default`
  const body = [
    // Every host rule from here on is later in source, so density,
    // touch-floor, high-DPR and accessibility rules override these values.
    cssRule(
      cssHost,
      joinDeclarations(
        `--_ghost-progress-intensity-baseline: ${options.progressIntensityBaseline ?? 1};`,
        invariantVars,
        invariantDescendantVars,
      ),
    ),
    invariantDescendantVars
      ? scopeToNearestHost(cssHost, [
          cssRule(':where(*)', invariantDescendantVars),
        ])
      : '',
    renderModeSwitchCss(systemHost),
    renderHostBlock(
      cssHost,
      hostAndModes,
      joinDeclarations(
        `color-scheme: ${modeSwitchedValue('light', 'dark')};`,
        varyingVars,
      ),
    ),
    renderHostAndDescendantsBlock(cssHost, hostAndModes, varyingDescendantVars),
    cssRule(systemHost.host, 'color-scheme: light dark;'),
    renderUnsetDensityCss(tokens, cssHost, defaultDensity),
    renderDensityCss(tokens, cssHost),
    renderCoarsePointerCss(tokens, cssHost, defaultDensity),
    renderInheritedOverrides(cssHost, RADIUS_OVERRIDES, radiusTokens),
    // Under reduced motion every element keeps the theme's reduced durations.
    durationTokenList.length > 0
      ? cssBlock('@media (prefers-reduced-motion: no-preference)', [
          renderInheritedOverrides(
            cssHost,
            DURATION_OVERRIDES,
            durationTokenList,
          ),
          renderProgressUpdateDuration(
            cssHost,
            durationTokenList,
            durations.varying,
          ),
        ])
      : '',
    renderHighDprCss(tokens, cssHost),
    reducedMotionBlock,
    forcedColorsBlock,
    renderPrintCss(
      tokens,
      cssHost,
      systemHost,
      hostAndModes,
      options.printLight,
    ),
  ]
  return `/*
 * Generated from packages/themes/tokens. Do not edit.
 * Semantic custom properties use --ghost-<role>-<part>-<state>.
 * Theme host: ${themeName}. Unset data-ghost-mode follows prefers-color-scheme
 * on screen and prints light; data-ghost-mode overrides on any subtree,
 * including nested theme hosts, in every medium. Print drops shadow tokens.
 * Unset data-ghost-density is ${densityLabel}; data-ghost-density and
 * --ghost-roundness nest the same way. Rules below a host stop at the next
 * nested host, so each element follows its nearest theme host whatever order
 * the theme sheets load in. Token hosts exclude .ghost-themed-scope so nested
 * data-ghost-theme values inherit into themed wrappers.
 * No JavaScript is required to pick the initial mode, so SSR does not
 * flash the opposite palette.
 */
${cssBlock(`@layer ${THEME_LAYER}`, body)}
`
}

/*
 * Shared palette sheet (ADR 0008, "Amendment (approved): shared palette
 * sheet"). Full sheets repeat the declarations that every palette makes
 * identically (type, motion, focus, status, state, track, color-scheme...).
 * The opt-in multi-palette path emits those once in a shared sheet and ships
 * each palette as a sheet of differences. Full sheets stay byte-identical;
 * these helpers only read them.
 *
 * Split rule: a property is shared when every built-in palette declares it in
 * the same rules (same at-rule chain and selector with the theme host
 * normalized, same occurrence) with the same values. Every other property
 * keeps all of its declarations in each palette's difference sheet, so a
 * palette's declarations of one property always sit in one layer and their
 * source order and @scope proximity are unchanged. A finer per-rule split was
 * measured and rejected (larger gzipped, and it needs proximity reasoning).
 *
 * Layering: `ghostvue-theme.shared` precedes `ghostvue-theme.palette`, so a
 * palette that re-declares a shared property (for example defineTheme's
 * fontFamily) wins over the shared value whatever the load order. Every
 * sheet that uses either sublayer, and base.css, starts with the same order
 * statement, because whichever loads first fixes the order. Full sheets keep
 * their declarations directly in `ghostvue-theme`, which outranks both
 * sublayers, so full and difference sheets can be mixed on one page.
 */
export const THEME_LAYER = 'ghostvue-theme'
export const SHARED_PALETTE_LAYER = `${THEME_LAYER}.shared`
export const PALETTE_LAYER = `${THEME_LAYER}.palette`
export const PALETTE_LAYER_ORDER = `@layer ${SHARED_PALETTE_LAYER}, ${PALETTE_LAYER};`
/** Every token host, at zero specificity: the shared sheet applies to all palettes. */
export const SHARED_PALETTE_HOST = `:where(.ghost-theme, [${THEME_ATTRIBUTE}])`

/** Stands in for a palette's host selector while keys are compared. */
const HOST_PLACEHOLDER = '<theme-host>'
const KEY_SEPARATOR = '\u0000'

/**
 * Parses a sheet produced by renderTokenCss back into its rule tree. The
 * renderer's layout is fixed (one declaration per line, `prelude {` openers,
 * `}` closers, blank lines between rules), so this is a strict reader for
 * that layout, not a general CSS parser: anything else throws rather than
 * being split silently wrong.
 */
function parseTokenSheet(css, label) {
  const lines = css.split('\n')
  const opener = `@layer ${THEME_LAYER} {`
  const start = lines.indexOf(opener)
  if (start === -1 || lines.at(-1) !== '' || lines.at(-2) !== '}') {
    throw new Error(
      `${label}: expected a generated token sheet ending in one ${opener} block`,
    )
  }
  const root = { prelude: opener.slice(0, -2), children: [] }
  const stack = [root]
  for (const [offset, line] of lines.slice(start + 1, -2).entries()) {
    const text = line.trim()
    const parent = stack.at(-1)
    if (text === '') continue
    if (text === '}') {
      if (stack.length === 1) {
        throw new Error(`${label}: unbalanced } on line ${start + offset + 2}`)
      }
      stack.pop()
    } else if (text.endsWith(' {')) {
      const block = { prelude: text.slice(0, -2), children: [] }
      parent.children.push(block)
      stack.push(block)
    } else if (text.endsWith(';') && text.indexOf(': ') > 0) {
      const colon = text.indexOf(': ')
      parent.children.push({
        property: text.slice(0, colon),
        value: text.slice(colon + 2, -1),
      })
    } else {
      throw new Error(
        `${label}: unexpected line ${start + offset + 2} in a generated token sheet: ${text}`,
      )
    }
  }
  if (stack.length !== 1) {
    throw new Error(`${label}: unclosed block in a generated token sheet`)
  }
  return root
}

function isDeclaration(node) {
  return 'property' in node
}

/** Inverse of parseTokenSheet for one block: the cssRule/cssBlock layout. */
function serializeBlock(block, prelude = block.prelude) {
  const body = block.children.every(isDeclaration)
    ? block.children
        .map((node) => `${node.property}: ${node.value};`)
        .join('\n')
    : block.children.map((node) => serializeBlock(node)).join('\n\n')
  return `${prelude} {\n${indentCss(body, 2)}\n}`
}

/** Copy of a block keeping only declarations `keep` accepts; empty blocks drop. */
function filterBlock(block, keep, mapPrelude = (prelude) => prelude) {
  const children = []
  for (const node of block.children) {
    if (isDeclaration(node)) {
      if (keep(node.property)) children.push(node)
      continue
    }
    const filtered = filterBlock(node, keep, mapPrelude)
    if (filtered.children.length > 0) children.push(filtered)
  }
  return { prelude: mapPrelude(block.prelude), children }
}

/**
 * Declarations of one palette sheet, keyed per property by at-rule chain,
 * selector (host normalized), and occurrence, in source order.
 *
 * @returns {Map<string, Map<string, string>>}
 */
function declarationsByProperty(tree, host) {
  const byProperty = new Map()
  const occurrences = new Map()
  const visit = (block, chain) => {
    for (const node of block.children) {
      if (!isDeclaration(node)) {
        visit(
          node,
          `${chain}${KEY_SEPARATOR}${node.prelude.replaceAll(host, HOST_PLACEHOLDER)}`,
        )
        continue
      }
      const base = `${chain}${KEY_SEPARATOR}${node.property}`
      const occurrence = occurrences.get(base) ?? 0
      occurrences.set(base, occurrence + 1)
      const keyed = byProperty.get(node.property) ?? new Map()
      keyed.set(`${base}${KEY_SEPARATOR}${occurrence}`, node.value)
      byProperty.set(node.property, keyed)
    }
  }
  visit(tree, '')
  return byProperty
}

function sameDeclarations(left, right) {
  if (!left || !right || left.size !== right.size) return false
  for (const [key, value] of left) {
    if (right.get(key) !== value) return false
  }
  return true
}

/** Human-readable rule for a declaration key, for error messages. */
function describeKey(key) {
  return key
    .split(KEY_SEPARATOR)
    .slice(1, -2)
    .join(' > ')
    .replaceAll(HOST_PLACEHOLDER, '<host>')
}

function readPalette(palette) {
  const host = themeHostSelector(palette.name)
  const tree = parseTokenSheet(palette.css, `palette "${palette.name}"`)
  return {
    name: palette.name,
    host,
    tree,
    declarations: declarationsByProperty(tree, host),
  }
}

/**
 * Computes the shared sheet from full palette sheets (the built-in palettes
 * a package build knows) and returns it with the split model that
 * renderPaletteDifferenceSheet needs.
 *
 * @param {{ name: string, css: string }[]} palettes Full sheets from renderTokenCss.
 */
export function computeSharedPaletteSheet(palettes) {
  if (palettes.length === 0) {
    throw new Error('computeSharedPaletteSheet needs at least one palette')
  }
  const [reference, ...others] = palettes.map(readPalette)
  /** @type {Map<string, Map<string, string>>} */
  const shared = new Map()
  for (const [property, declarations] of reference.declarations) {
    if (
      others.every((palette) =>
        sameDeclarations(declarations, palette.declarations.get(property)),
      )
    ) {
      shared.set(property, declarations)
    }
  }
  const tree = filterBlock(
    reference.tree,
    (property) => shared.has(property),
    (prelude) => prelude.replaceAll(reference.host, SHARED_PALETTE_HOST),
  )
  const css = `${PALETTE_LAYER_ORDER}

/*
 * Generated from packages/themes/tokens. Do not edit.
 * Shared palette sheet: the token declarations that every built-in palette
 * (${palettes.map((palette) => palette.name).join(', ')}) makes identically, emitted once on every token host.
 * Load it once, with one difference sheet per palette
 * (@ghostvue/themes/palettes/<name>.css or defineTheme().paletteCss). A host
 * whose palette sheet has not loaded gets only these tokens.
 */
${serializeBlock(tree, `@layer ${SHARED_PALETTE_LAYER}`)}
`
  return { css, shared }
}

/**
 * Renders a palette's difference sheet: its full sheet without the shared
 * properties it declares exactly as the shared sheet does. A shared property
 * the palette declares differently stays, with every declaration, in the
 * higher `ghostvue-theme.palette` layer, which then wins wherever the shared
 * rule matches. Throws when the palette lacks a rule the shared sheet
 * declares, because the shared value would then leak into this palette.
 *
 * @param {{ shared: Map<string, Map<string, string>> }} model From computeSharedPaletteSheet.
 * @param {{ name: string, css: string }} palette A full sheet from renderTokenCss.
 */
export function renderPaletteDifferenceSheet(model, palette) {
  const { name, tree, declarations } = readPalette(palette)
  const omitted = new Set()
  for (const [property, sharedDeclarations] of model.shared) {
    const own = declarations.get(property)
    if (sameDeclarations(sharedDeclarations, own)) {
      omitted.add(property)
      continue
    }
    for (const key of sharedDeclarations.keys()) {
      if (!own?.has(key)) {
        throw new Error(
          `Palette "${name}" does not declare ${property} in ${describeKey(key)}, which the shared palette sheet does; its difference sheet would inherit the shared value there`,
        )
      }
    }
  }
  const filtered = filterBlock(tree, (property) => !omitted.has(property))
  return `${PALETTE_LAYER_ORDER}

/*
 * Generated from packages/themes/tokens. Do not edit.
 * Palette difference sheet for ${name}: the declarations of its full sheet
 * that the shared palette sheet does not make. Load it with
 * @ghostvue/themes/palettes/shared.css from the same release; the layer order
 * statement above keeps palette declarations ahead of shared ones in any load
 * order.
 */
${serializeBlock(filtered, `@layer ${PALETTE_LAYER}`)}
`
}

/** Length of the shared-sheet content hash in palette sheet stamps (hex digits). */
const SHARED_SHEET_HASH_LENGTH = 16
const PALETTE_STAMP =
  /^\/\* ghostvue-shared-sheet: ([0-9a-f]{16}) \(@ghostvue\/themes [^)\n]*\) \*\/\n/

/**
 * Content hash of a shared palette sheet: the first 16 hex digits of its
 * SHA-256. A hash rather than the package version, so a release that leaves
 * the shared sheet alone does not force apps to regenerate their sheets.
 */
export function sharedPaletteSheetHash(css) {
  return sha256Hex(css).slice(0, SHARED_SHEET_HASH_LENGTH)
}

/**
 * Prefixes a difference sheet with the stamp naming the shared sheet it was
 * computed against. The version is for people reading the file; checks
 * compare only the hash.
 */
export function stampPaletteSheet(css, hash, version) {
  return `/* ghostvue-shared-sheet: ${hash} (@ghostvue/themes ${version}) */\n${css}`
}

/** The shared-sheet hash a stamped palette sheet names, or null without a stamp. */
export function readPaletteSheetStamp(css) {
  return PALETTE_STAMP.exec(css.replace(/^\uFEFF/, ''))?.[1] ?? null
}

export function renderTokenManifest(tokens, options = {}) {
  return {
    schemaVersion: TOKEN_SCHEMA_VERSION,
    source: 'generated',
    package: TOKEN_PACKAGE_NAME,
    theme: options.themeName ?? DEFAULT_THEME_NAME,
    modes: [...TOKEN_MODES],
    densities: [...TOKEN_DENSITIES],
    defaultDensity: options.defaultDensity ?? DEFAULT_DENSITY,
    attributes: {
      theme: THEME_ATTRIBUTE,
      mode: MODE_ATTRIBUTE,
      density: DENSITY_ATTRIBUTE,
    },
    cssPrefix: CSS_PREFIX,
    tokens,
  }
}
