/**
 * Compiles DTCG JSON in packages/themes/tokens into CSS custom properties,
 * typed TypeScript constants, a JSON catalog, and the docs token page.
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
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { isCompositeValue, serializeComposite } from './composite-tokens.js'
import {
  RAMP_HUES,
  RAMP_STEPS,
  generateRampDocument,
  rampTokenName,
} from './generate-ramps.js'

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
 * whose nearest host is X. The sheet already relies on @scope for nested
 * hosts that inherit a mode (renderInheritedModeBlock).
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

function modeHostSelectors(cssHost, mode) {
  return hostSelectors(
    cssHost,
    `:where([${MODE_ATTRIBUTE}='${mode}'])`,
    wrapSelectorList(`[${MODE_ATTRIBUTE}='${mode}']`),
  )
}

function accessibilityHostSelectors(cssHost) {
  // Match theme hosts and nested mode hosts so reduced-motion and forced-color
  // overrides apply wherever ordinary mode declarations are emitted.
  return hostSelectors(cssHost, '', wrapSelectorList(`[${MODE_ATTRIBUTE}]`))
}

function inheritedModeHostSelector(cssHost) {
  return wrapSelectorList(`${cssHost}:not([${MODE_ATTRIBUTE}])`)
}

function unsetDensityHostSelectors(cssHost) {
  const condition = `:not([${DENSITY_ATTRIBUTE}]):not(:where([${DENSITY_ATTRIBUTE}] *))`
  return {
    ...hostSelectors(cssHost, condition),
    // Kept outside :where() as before: its (0,1,0) specificity is what lets a
    // theme's unset-density default win over the scoped inherited-mode block
    // on a nested host under a forced mode.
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

function renderInheritedModeBlock(cssHost, mode, vars, descendantVars) {
  const host = inheritedModeHostSelector(cssHost)
  return cssBlock(
    `@scope ([${MODE_ATTRIBUTE}='${mode}']) to ([${MODE_ATTRIBUTE}])`,
    [
      cssRule(host, joinDeclarations(`color-scheme: ${mode};`, vars)),
      descendantVars
        ? cssRule(`${host}, ${host} :where(*)`, descendantVars)
        : '',
    ],
  )
}

export const TOKEN_SOURCES = [
  { file: 'primitives.json', tier: 'primitive' },
  { file: 'semantic.json', tier: 'semantic' },
  { file: 'semantic.dark.json', tier: 'semantic', overlayMode: 'dark' },
  {
    file: 'semantic.compact.json',
    tier: 'semantic',
    overlayDensity: 'compact',
  },
  {
    file: 'semantic.spacious.json',
    tier: 'semantic',
    overlayDensity: 'spacious',
  },
]

export function cssVariableName(tokenName) {
  // Public knob name is --ghost-roundness (0 sharp → 1 designed / pill).
  if (tokenName === ROUNDNESS_TOKEN_NAME) return ROUNDNESS_VAR
  return `${CSS_PREFIX}${tokenName.replaceAll('.', '-').replaceAll('_', '-')}`
}

function isPlainObject(value) {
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
    typescript: renderTokenTypescript(tokens),
    manifest: renderTokenManifest(tokens, { themeName, defaultDensity }),
    docsMarkdown: renderTokenDocs(tokens),
  }
}

function semanticTokens(tokens) {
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
    // Normalize built-in progress timing here so a consumer's replacement
    // duration still wins verbatim. Other fast transitions keep the preset scale.
    if (token.name === 'action.spinner.duration') {
      return `calc(${scaled} / var(--_ghost-progress-intensity-baseline, 1))`
    }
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
 * control sizes, radius, motion, opacity) are declared once per host rather
 * than in every mode rule. Mode rules then hold only what changes between
 * light and dark. Besides roughly halving the sheet, this keeps a nested
 * `data-ghost-mode` element from re-declaring those tokens: before, it reset
 * them to their light comfortable values, dropping the host's density,
 * touch-floor and high-DPR overrides and any app override set on a wrapper
 * above it. Invariance is judged on the emitted value, so a defineTheme
 * input that does vary one of these by mode keeps it in the mode rules.
 */
function isModeInvariant(token) {
  return (
    cssRuntimeValue(token, token.value.light) ===
    cssRuntimeValue(token, token.value.dark)
  )
}

/**
 * Tokens named in `perModeTokens` stay in the mode rules even when both modes
 * resolve to one value. Only defineTheme overrides pass it.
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
  if (name === 'text.muted' || name === 'text.subtle') return 'GrayText'
  if (
    (name.startsWith('surface.') && name.includes('.bg')) ||
    (name.startsWith('status.') && name.includes('.bg')) ||
    (name.startsWith('elevation.') && name.includes('.bg')) ||
    (name.startsWith('material.') && name.includes('.bg'))
  ) {
    return 'Canvas'
  }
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
 * The dark system block is limited to `screen` for that, and `color-scheme`
 * drops to light so UA-painted canvas and form controls match. An explicit
 * data-ghost-mode is the documented opt-out and is left untouched; its mode
 * rules are not media-gated. Shadows are dropped on every host the mode rules
 * reach, mirroring the forced-colors block: the theme host, nested mode
 * hosts, and (through @scope, which wins on proximity over the unscoped host
 * rule) nested theme hosts that inherit a mode.
 */
function renderPrintCss(tokens, cssHost, systemHost, accessibilityHost) {
  const shadows = renderPrintShadows(tokens)
  return cssBlock('@media print', [
    cssRule(systemHost.host, 'color-scheme: light;'),
    renderHostBlock(cssHost, accessibilityHost, shadows),
    shadows ? renderInheritedHostRule(cssHost, shadows) : '',
  ])
}

/** Restates a host rule for nested theme hosts that inherit a forced mode. */
function renderInheritedHostRule(cssHost, declarations) {
  return cssBlock(`@scope ([${MODE_ATTRIBUTE}]) to ([${MODE_ATTRIBUTE}])`, [
    cssRule(inheritedModeHostSelector(cssHost), declarations),
  ])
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
        renderDensityProperties(round, density),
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
      renderDensityProperties(round, defaultDensity),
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

/*
 * The inherited-mode blocks are scoped, so on a nested theme host under a
 * forced mode they beat that host's unscoped density, touch-floor, and
 * high-DPR rules by proximity, and its own data-ghost-density was ignored.
 * These rules restate the host rules in the same scope (same root, later in
 * source), which restores the order a host without a forced-mode ancestor
 * gets. Elements below the host need no restatement: their density rules are
 * rooted at the nearer theme host, so proximity already favors them. The
 * unset-density defaults keep their (0,1,0) specificity and win on their own.
 * Only mode-varying tokens appear in the inherited-mode blocks, so only those
 * need restating; with the built-in token set that is none.
 */
function renderInheritedHostOverrides(allTokens, cssHost) {
  const tokens = allTokens.filter((token) => !isModeInvariant(token))
  const host = inheritedModeHostSelector(cssHost)
  const { rest, round } = splitDensityTokens(tokens)
  const densitySensitive = [...rest, ...round]
  const touchTokens = touchFloorTokens(tokens)
  const highDprVars = renderHighDprProperties(tokens)
  const densityRules = densitySensitive.length
    ? TOKEN_DENSITIES.map((density) =>
        cssRule(
          wrapSelectorList(
            `${cssHost}:not([${MODE_ATTRIBUTE}]):where([${DENSITY_ATTRIBUTE}='${density}'])`,
          ),
          renderDensityProperties(densitySensitive, density),
        ),
      )
    : []
  const coarseRules = touchTokens.length
    ? cssBlock(
        '@media (pointer: coarse)',
        TOKEN_DENSITIES.map((density) =>
          cssRule(
            wrapSelectorList(
              `${cssHost}:not([${MODE_ATTRIBUTE}]):where([${DENSITY_ATTRIBUTE}='${density}'])`,
            ),
            renderTouchFloor(touchTokens, density),
          ),
        ),
      )
    : ''
  const highDprRules = highDprVars
    ? cssBlock(
        '@media (min-resolution: 2dppx), (-webkit-min-device-pixel-ratio: 2)',
        [cssRule(host, highDprVars)],
      )
    : ''
  if (!densityRules.length && !coarseRules && !highDprRules) return ''
  return cssBlock(`@scope ([${MODE_ATTRIBUTE}]) to ([${MODE_ATTRIBUTE}])`, [
    ...densityRules,
    coarseRules,
    highDprRules,
  ])
}

function joinDeclarations(...groups) {
  return groups.filter(Boolean).join('\n')
}

export function renderTokenCss(tokens, options = {}) {
  const themeName = options.themeName ?? DEFAULT_THEME_NAME
  const defaultDensity = options.defaultDensity ?? DEFAULT_DENSITY
  const cssHost = themeHostSelector(themeName)
  const systemHost = systemHostSelectors(cssHost)
  const lightModeHost = modeHostSelectors(cssHost, 'light')
  const darkModeHost = modeHostSelectors(cssHost, 'dark')
  const accessibilityHost = accessibilityHostSelectors(cssHost)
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
  )
  const lightVars = renderCustomProperties(rest.varying, 'light')
  const darkVars = renderCustomProperties(rest.varying, 'dark')
  const descendantLight = joinDeclarations(
    renderCustomProperties(durations.varying, 'light'),
    renderCustomProperties(radii.varying, 'light'),
  )
  const descendantDark = joinDeclarations(
    renderCustomProperties(durations.varying, 'dark'),
    renderCustomProperties(radii.varying, 'dark'),
  )

  const reducedRest = renderReducedMotionProperties(restTokens)
  const reducedDescendant = joinDeclarations(
    renderReducedMotionProperties(durationTokenList),
    renderReducedMotionProperties(radiusTokens),
  )
  const reducedMotionBlock =
    reducedRest || reducedDescendant
      ? cssBlock('@media (prefers-reduced-motion: reduce)', [
          renderHostBlock(cssHost, accessibilityHost, reducedRest),
          renderHostAndDescendantsBlock(
            cssHost,
            accessibilityHost,
            reducedDescendant,
          ),
          cssBlock(`@scope ([${MODE_ATTRIBUTE}]) to ([${MODE_ATTRIBUTE}])`, [
            reducedRest
              ? cssRule(inheritedModeHostSelector(cssHost), reducedRest)
              : '',
            reducedDescendant
              ? cssRule(
                  `${inheritedModeHostSelector(cssHost)}, ${inheritedModeHostSelector(cssHost)} :where(*)`,
                  reducedDescendant,
                )
              : '',
          ]),
        ])
      : ''
  const forcedVars = renderForcedColors(tokens)
  const forcedColorsBlock = forcedVars
    ? cssBlock('@media (forced-colors: active)', [
        renderHostBlock(cssHost, accessibilityHost, forcedVars),
        renderInheritedHostRule(cssHost, forcedVars),
      ])
    : ''

  const densityLabel =
    defaultDensity === DEFAULT_DENSITY
      ? 'comfortable'
      : `${defaultDensity} under this theme, comfortable globally for default`
  const body = [
    // Every host rule from here on is later in source, so mode, density,
    // touch-floor and high-DPR rules override these invariant values.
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
    renderHostBlock(cssHost, systemHost, lightVars),
    renderHostAndDescendantsBlock(cssHost, systemHost, descendantLight),
    cssBlock('@media screen and (prefers-color-scheme: dark)', [
      renderHostBlock(cssHost, systemHost, darkVars),
      renderHostAndDescendantsBlock(cssHost, systemHost, descendantDark),
    ]),
    renderHostBlock(
      cssHost,
      lightModeHost,
      joinDeclarations('color-scheme: light;', lightVars),
    ),
    renderHostAndDescendantsBlock(cssHost, lightModeHost, descendantLight),
    renderHostBlock(
      cssHost,
      darkModeHost,
      joinDeclarations('color-scheme: dark;', darkVars),
    ),
    renderHostAndDescendantsBlock(cssHost, darkModeHost, descendantDark),
    renderInheritedModeBlock(cssHost, 'light', lightVars, descendantLight),
    renderInheritedModeBlock(cssHost, 'dark', darkVars, descendantDark),
    cssRule(systemHost.host, 'color-scheme: light dark;'),
    renderUnsetDensityCss(tokens, cssHost, defaultDensity),
    renderDensityCss(tokens, cssHost),
    renderCoarsePointerCss(tokens, cssHost, defaultDensity),
    renderHighDprCss(tokens, cssHost),
    renderInheritedHostOverrides(tokens, cssHost),
    reducedMotionBlock,
    forcedColorsBlock,
    renderPrintCss(tokens, cssHost, systemHost, accessibilityHost),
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
  return createHash('sha256')
    .update(css)
    .digest('hex')
    .slice(0, SHARED_SHEET_HASH_LENGTH)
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

function renderTokenObject(token) {
  const lines = [
    `    name: ${JSON.stringify(token.name)},`,
    token.cssVar ? `    cssVar: ${JSON.stringify(token.cssVar)},` : null,
    token.highDpr ? `    highDpr: ${JSON.stringify(token.highDpr)},` : null,
    token.reducedMotion
      ? `    reducedMotion: ${JSON.stringify(token.reducedMotion)},`
      : null,
    token.touchMin ? `    touchMin: ${JSON.stringify(token.touchMin)},` : null,
    token.density
      ? `    density: {\n${Object.entries(token.density)
          .map(([name, value]) => `      ${name}: ${JSON.stringify(value)},`)
          .join('\n')}\n    },`
      : null,
    `    type: ${JSON.stringify(token.type)},`,
    `    tier: ${JSON.stringify(token.tier)},`,
    `    description: ${JSON.stringify(token.description)},`,
    '    value: {',
    `      light: ${JSON.stringify(token.value.light)},`,
    `      dark: ${JSON.stringify(token.value.dark)},`,
    '    },',
  ].filter((line) => line !== null)
  return `  ${JSON.stringify(token.name)}: {\n${lines.join('\n')}\n  }`
}

export function renderTokenTypescript(tokens) {
  return `/**
 * Compiled design tokens from DTCG JSON. Do not edit.
 * Semantic entries include \`cssVar\`; primitives are catalog-only.
 */

export const tokenModes = ['light', 'dark'] as const

export type TokenMode = (typeof tokenModes)[number]

export const tokens = {
${tokens.map(renderTokenObject).join(',\n')},
} as const

export type TokenName = keyof typeof tokens

export type DesignToken = (typeof tokens)[TokenName]

/**
 * The semantic entries of \`tokens\`, keyed the same way and sharing the same
 * objects. Every entry has a \`cssVar\`, so
 * \`Object.values(semanticTokens).map((token) => token.cssVar)\` type-checks
 * without narrowing out primitives.
 */
export const semanticTokens = {
${tokens
  .filter((token) => token.tier === 'semantic')
  .map(
    (token) =>
      `  ${JSON.stringify(token.name)}: tokens[${JSON.stringify(token.name)}]`,
  )
  .join(',\n')},
} as const

export type SemanticTokenName = keyof typeof semanticTokens

export type SemanticToken = (typeof semanticTokens)[SemanticTokenName]
`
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

function markdownTable(headers, rows) {
  const header = `| ${headers.join(' | ')} |`
  const divider = `| ${headers.map(() => '---').join(' | ')} |`
  const body = rows.map((row) => `| ${row.join(' | ')} |`)
  return [header, divider, ...body].join('\n')
}

/*
 * The catalog is one page so search and the outline cover every token, but
 * fully expanded tables made it tens of thousands of pixels tall. Each group
 * keeps its heading outside a collapsed VitePress `details` container, so the
 * outline still links to every group and the table opens in place.
 */
function collapsedSection(summary, body) {
  return [`::: details ${summary}`, '', body, '', ':::', '']
}

function tokenCountLabel(count, group) {
  return `Show ${count} ${group} ${count === 1 ? 'token' : 'tokens'}`
}

function escapeMarkdownCell(value) {
  return value.replaceAll('|', '\\|')
}

function groupByRole(tokens) {
  const groups = new Map()
  for (const token of tokens) {
    const role = token.name.split('.')[0]
    const list = groups.get(role) ?? []
    list.push(token)
    groups.set(role, list)
  }
  return [...groups.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  )
}

function rampSwatchRow(tokensByName, hue, mode) {
  const spans = []
  for (const step of RAMP_STEPS) {
    const token = tokensByName.get(rampTokenName(hue, mode, step))
    if (!token) continue
    const hex = token.value.light
    spans.push(
      `<span title="${token.name} ${hex}" style="flex:1;background:${hex};border-radius:0.2rem"></span>`,
    )
  }
  if (spans.length === 0) return []
  const label = `${hue} (${mode}-tuned)`
  return [
    `### ${label}`,
    '',
    `<div role="img" aria-label="${label} ramp" style="display:flex;height:2.25rem;gap:0.15rem;margin:0.35rem 0 0.85rem;">${spans.join('')}</div>`,
    '',
  ]
}

export function renderTokenDocs(tokens) {
  const tokensByName = new Map(tokens.map((token) => [token.name, token]))
  const lines = [
    // List each `###` token group in the page outline; the tables are
    // collapsed, so the outline is how readers jump to a group.
    '---',
    'outline: [2, 3]',
    '---',
    '',
    '<!-- Generated from packages/themes/tokens. Do not edit by hand. -->',
    '',
    '# Design token catalog',
    '',
    'Compiled from DTCG JSON in `@ghostvue/themes`. Semantic tokens are the',
    'public CSS custom properties (`--ghost-<role>-<part>-<state>`). Primitive',
    'tokens are aliases for those values and are not published as CSS.',
    'Override a semantic custom property on any subtree; `data-ghost-theme`,',
    '`data-ghost-mode`, and `data-ghost-density` nest. Unset `data-ghost-mode` follows',
    '`prefers-color-scheme` on screen and prints light. Unset `data-ghost-density`',
    'is `comfortable`.',
    '`--ghost-roundness` (0–1) scales every radius token from sharp to its',
    'designed value (pill for `radius.pill`).',
    '',
    'Default theme: `default`. Modes: `light`, `dark`. Densities: `compact`,',
    '`comfortable` (default), `spacious`.',
    '',
    'See [design tokens](../architecture/tokens.md) and',
    '[ADR 0007](../adr/0007-token-pipeline.md).',
    '',
    '## Color ramps',
    '',
    'Twelve-step OKLCH palettes generated from brand seeds. Light-tuned and',
    'dark-tuned ramps are independent; dark is not an inversion of light.',
    'These primitives are not CSS variables — components consume semantic',
    'tokens that alias them.',
    '',
  ]

  for (const hue of RAMP_HUES) {
    lines.push(...rampSwatchRow(tokensByName, hue, 'light'))
    lines.push(...rampSwatchRow(tokensByName, hue, 'dark'))
  }

  lines.push('## Semantic tokens', '')

  for (const [role, roleTokens] of groupByRole(semanticTokens(tokens))) {
    lines.push(`### ${role}`, '')
    lines.push(
      ...collapsedSection(
        tokenCountLabel(roleTokens.length, role),
        markdownTable(
          ['Token', 'CSS', 'Type', 'Light', 'Dark', 'Description'],
          roleTokens.map((token) => [
            `\`${token.name}\``,
            `\`${token.cssVar}\``,
            token.type,
            `\`${token.value.light}\``,
            `\`${token.value.dark}\``,
            escapeMarkdownCell(token.description),
          ]),
        ),
      ),
    )
  }

  lines.push(
    '## Primitive tokens',
    '',
    'Primitives are not CSS variables. Color ramps live here so semantic',
    'tokens can alias a stable OKLCH scale.',
    '',
  )

  const primitives = tokens.filter((token) => token.tier === 'primitive')
  lines.push(
    ...collapsedSection(
      tokenCountLabel(primitives.length, 'primitive'),
      markdownTable(
        ['Token', 'Type', 'Value', 'Description'],
        primitives.map((token) => [
          `\`${token.name}\``,
          token.type,
          `\`${token.value.light}\``,
          escapeMarkdownCell(token.description),
        ]),
      ),
    ),
  )

  return `${lines.join('\n')}\n`
}

export function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

export async function loadTokenDocuments(tokensDir, sources = TOKEN_SOURCES) {
  const documents = []
  for (const source of sources) {
    const filePath = join(tokensDir, source.file)
    const tree = JSON.parse(await readFile(filePath, 'utf8'))
    if (!isPlainObject(tree)) {
      throw new Error(`${source.file} must contain a JSON object`)
    }
    documents.push({
      file: source.file,
      tier: source.tier,
      overlayMode: source.overlayMode,
      overlayDensity: source.overlayDensity,
      tree,
    })
  }
  return documents
}

async function loadRampDocument(tokensDir) {
  const seedsPath = join(tokensDir, 'seeds.json')
  try {
    const seeds = JSON.parse(await readFile(seedsPath, 'utf8'))
    return {
      file: 'generated/ramps.json',
      tier: 'primitive',
      tree: generateRampDocument(seeds),
    }
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return null
    }
    throw error
  }
}

export async function compileThemeTokens(tokensDir) {
  const rampDocument = await loadRampDocument(tokensDir)
  const documents = [
    ...(rampDocument ? [rampDocument] : []),
    ...(await loadTokenDocuments(tokensDir)),
  ]
  const compiled = compileTokenDocuments(documents)
  return {
    ...compiled,
    rampsJson: rampDocument ? serializeJson(rampDocument.tree) : null,
    manifestJson: serializeJson(compiled.manifest),
  }
}

export function themeTokenOutputPaths(packageRoot, docsPath) {
  return {
    ramps: join(packageRoot, 'tokens/generated/ramps.json'),
    css: join(packageRoot, 'src/generated/tokens.css'),
    typescript: join(packageRoot, 'src/generated/tokens.ts'),
    manifest: join(packageRoot, 'src/generated/tokens.json'),
    docs: docsPath,
  }
}

export async function writeThemeTokenOutputs({ packageRoot, docsPath }) {
  const tokensDir = join(packageRoot, 'tokens')
  const compiled = await compileThemeTokens(tokensDir)
  const paths = themeTokenOutputPaths(packageRoot, docsPath)
  await mkdir(dirname(paths.css), { recursive: true })
  await mkdir(dirname(paths.ramps), { recursive: true })
  await mkdir(dirname(paths.docs), { recursive: true })
  if (compiled.rampsJson) {
    await writeFile(paths.ramps, compiled.rampsJson)
  }
  await writeFile(paths.css, compiled.css)
  await writeFile(paths.typescript, compiled.typescript)
  await writeFile(paths.manifest, compiled.manifestJson)
  await writeFile(paths.docs, compiled.docsMarkdown)
  return { compiled, paths }
}
