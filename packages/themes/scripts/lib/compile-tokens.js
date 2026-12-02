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

function systemHostSelector(cssHost) {
  return wrapSelectorList(
    `${cssHost}:not([${MODE_ATTRIBUTE}]):not(:where([${MODE_ATTRIBUTE}] *))`,
  )
}

function wrapSelectorList(selectors) {
  return `:where(${selectors})`
}

function modeHostSelector(cssHost, mode) {
  // One :where() so withDescendants can append ` :where(*)` to the whole list.
  return wrapSelectorList(
    `${cssHost}:where([${MODE_ATTRIBUTE}='${mode}']), ${cssHost} :where([${MODE_ATTRIBUTE}='${mode}'])`,
  )
}

function accessibilityHostSelector(cssHost) {
  // Match theme hosts and nested mode hosts so reduced-motion and forced-color
  // overrides apply wherever ordinary mode declarations are emitted.
  return wrapSelectorList(`${cssHost}, ${cssHost} :where([${MODE_ATTRIBUTE}])`)
}

function inheritedModeHostSelector(cssHost) {
  return wrapSelectorList(`${cssHost}:not([${MODE_ATTRIBUTE}])`)
}

function renderInheritedModeBlock(cssHost, mode, vars, descendantVars) {
  const host = inheritedModeHostSelector(cssHost)
  const descendantBlock = descendantVars
    ? `

    ${withDescendants(host)} {
${descendantVars}
    }`
    : ''
  return `
  @scope ([${MODE_ATTRIBUTE}='${mode}']) to ([${MODE_ATTRIBUTE}]) {
    ${host} {
      color-scheme: ${mode};
${vars}
    }${descendantBlock}
  }
`
}

function unsetDensityHost(cssHost) {
  return `${cssHost}:not([${DENSITY_ATTRIBUTE}]):not(:where([${DENSITY_ATTRIBUTE}] *))`
}

function densityHostSelector(cssHost, density) {
  return wrapSelectorList(
    `${cssHost}:where([${DENSITY_ATTRIBUTE}='${density}']), ${cssHost} :where([${DENSITY_ATTRIBUTE}='${density}'])`,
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

function renderCustomProperties(tokens, mode, indent = '    ') {
  return tokens
    .map(
      (token) =>
        `${indent}${token.cssVar}: ${cssRuntimeValue(token, token.value[mode])};`,
    )
    .join('\n')
}

function splitTopLevelSelectors(selector) {
  const parts = []
  let current = ''
  let depth = 0
  for (const char of selector) {
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
      continue
    }
    current += char
  }
  if (current.trim() !== '') parts.push(current.trim())
  return parts
}

function withDescendants(selector) {
  // Duration/radius calc() must be declared on descendants, not only the host.
  // Custom properties otherwise substitute --ghost-motion-intensity / --ghost-roundness
  // on the host and inherit a resolved value, so a nested knob would do nothing.
  // Split only on top-level commas so `:where(a, b)` stays one selector.
  return splitTopLevelSelectors(selector)
    .map((part) => `${part}, ${part} :where(*)`)
    .join(', ')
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

function renderForcedColors(tokens, indent = '    ') {
  return semanticTokens(tokens)
    .map((token) => {
      const systemColor = forcedColorForToken(token)
      if (!systemColor || !token.cssVar) return null
      return `${indent}${token.cssVar}: ${systemColor};`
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

function renderPrintShadows(tokens, indent = '    ') {
  return semanticTokens(tokens)
    .filter((token) => token.type === 'shadow' && token.cssVar)
    .map((token) => `${indent}${token.cssVar}: ${PRINT_SHADOW};`)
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
function renderPrintCss(tokens, systemHost, accessibilityHost, inheritedHost) {
  const shadows = renderPrintShadows(tokens, '      ')
  const inheritedShadows = renderPrintShadows(tokens, '        ')
  const shadowBlock = shadows
    ? `

    ${accessibilityHost} {
${shadows}
    }

    @scope ([${MODE_ATTRIBUTE}]) to ([${MODE_ATTRIBUTE}]) {
      ${inheritedHost} {
${inheritedShadows}
      }
    }`
    : ''
  return `
  @media print {
    ${systemHost} {
      color-scheme: light;
    }${shadowBlock}
  }
`
}

function renderHighDprProperties(tokens, indent = '    ') {
  return semanticTokens(tokens)
    .filter((token) => token.highDpr && token.cssVar)
    .map((token) => `${indent}${token.cssVar}: ${token.highDpr};`)
    .join('\n')
}

function renderReducedMotionProperties(tokens, indent = '    ') {
  return tokens
    .filter((token) => token.reducedMotion && token.cssVar)
    .map(
      (token) =>
        `${indent}${token.cssVar}: ${cssRuntimeValue(token, token.reducedMotion)};`,
    )
    .join('\n')
}

function renderDensityProperties(tokens, density, indent = '    ') {
  return tokens
    .map((token) => {
      const value = densityCssValue(token, density)
      return `${indent}${token.cssVar}: ${cssRuntimeValue(token, value)};`
    })
    .join('\n')
}

function renderDensityCss(tokens, cssHost) {
  const sensitive = densitySensitiveTokens(tokens)
  if (sensitive.length === 0) return ''
  const rest = sensitive.filter((token) => !usesRoundness(token))
  const round = sensitive.filter(usesRoundness)
  return TOKEN_DENSITIES.map((density) => {
    const selector = densityHostSelector(cssHost, density)
    const restVars = renderDensityProperties(rest, density)
    const roundVars = renderDensityProperties(round, density)
    const restBlock = restVars
      ? `
  ${selector} {
${restVars}
  }
`
      : ''
    const roundBlock = roundVars
      ? `
  ${withDescendants(selector)} {
${roundVars}
  }
`
      : ''
    return `${restBlock}${roundBlock}`
  }).join('')
}

function renderUnsetDensityCss(tokens, cssHost, defaultDensity) {
  if (defaultDensity === DEFAULT_DENSITY) return ''
  const sensitive = densitySensitiveTokens(tokens)
  if (sensitive.length === 0) return ''
  const rest = sensitive.filter((token) => !usesRoundness(token))
  const round = sensitive.filter(usesRoundness)
  const selector = unsetDensityHost(cssHost)
  const restVars = renderDensityProperties(rest, defaultDensity)
  const roundVars = renderDensityProperties(round, defaultDensity)
  const restBlock = restVars
    ? `
  ${selector} {
${restVars}
  }
`
    : ''
  const roundBlock = roundVars
    ? `
  ${withDescendants(selector)} {
${roundVars}
  }
`
    : ''
  return `${restBlock}${roundBlock}`
}

function renderCoarsePointerCss(tokens, cssHost, defaultDensity) {
  const touchTokens = semanticTokens(tokens).filter(
    (token) => token.touchMin && token.cssVar,
  )
  if (touchTokens.length === 0) return ''

  const unsetHost = unsetDensityHost(cssHost)

  function floorBlock(density, indent = '    ') {
    return touchTokens
      .map((token) => {
        const value = densityCssValue(token, density)
        const floored = maxCssDimension(value, token.touchMin)
        return `${indent}${token.cssVar}: ${floored};`
      })
      .join('\n')
  }

  const unsetVars = floorBlock(defaultDensity, '      ')
  const densityBlocks = TOKEN_DENSITIES.map((density) => {
    const selector = densityHostSelector(cssHost, density)
    return `
    ${selector} {
${floorBlock(density, '      ')}
    }
`
  }).join('')

  return `
  @media (pointer: coarse) {
    ${unsetHost} {
${unsetVars}
    }
${densityBlocks}  }
`
}

export function renderTokenCss(tokens, options = {}) {
  const themeName = options.themeName ?? DEFAULT_THEME_NAME
  const defaultDensity = options.defaultDensity ?? DEFAULT_DENSITY
  const cssHost = themeHostSelector(themeName)
  const systemHost = systemHostSelector(cssHost)
  const lightModeHost = modeHostSelector(cssHost, 'light')
  const darkModeHost = modeHostSelector(cssHost, 'dark')
  const rest = restSemanticTokens(tokens)
  const durations = durationTokens(tokens)
  const radii = roundnessTokens(tokens)
  const lightVars = renderCustomProperties(rest, 'light')
  const nestedLightVars = renderCustomProperties(rest, 'light', '      ')
  const darkVars = renderCustomProperties(rest, 'dark')
  const nestedDarkVars = renderCustomProperties(rest, 'dark', '      ')
  const lightDurations = renderCustomProperties(durations, 'light')
  const nestedLightDurations = renderCustomProperties(
    durations,
    'light',
    '      ',
  )
  const darkDurations = renderCustomProperties(durations, 'dark')
  const nestedDarkDurations = renderCustomProperties(
    durations,
    'dark',
    '      ',
  )
  const lightRadii = renderCustomProperties(radii, 'light')
  const nestedLightRadii = renderCustomProperties(radii, 'light', '      ')
  const darkRadii = renderCustomProperties(radii, 'dark')
  const nestedDarkRadii = renderCustomProperties(radii, 'dark', '      ')
  const densityBlock = `${renderUnsetDensityCss(tokens, cssHost, defaultDensity)}${renderDensityCss(tokens, cssHost)}`
  const coarseBlock = renderCoarsePointerCss(tokens, cssHost, defaultDensity)
  const forcedVars = renderForcedColors(tokens)
  const highDprVars = renderHighDprProperties(tokens, '      ')
  const highDprBlock = highDprVars
    ? `
  @media (min-resolution: 2dppx), (-webkit-min-device-pixel-ratio: 2) {
    ${cssHost} {
${highDprVars}
    }
  }
`
    : ''
  const descendantLight = [lightDurations, lightRadii]
    .filter(Boolean)
    .join('\n')
  const nestedDescendantLight = [nestedLightDurations, nestedLightRadii]
    .filter(Boolean)
    .join('\n')
  const descendantDark = [darkDurations, darkRadii].filter(Boolean).join('\n')
  const nestedDescendantDark = [nestedDarkDurations, nestedDarkRadii]
    .filter(Boolean)
    .join('\n')
  const inheritedLightBlock = renderInheritedModeBlock(
    cssHost,
    'light',
    nestedLightVars,
    nestedDescendantLight,
  )
  const inheritedDarkBlock = renderInheritedModeBlock(
    cssHost,
    'dark',
    nestedDarkVars,
    nestedDescendantDark,
  )
  const accessibilityHost = accessibilityHostSelector(cssHost)
  const inheritedHost = inheritedModeHostSelector(cssHost)
  const reducedRest = renderReducedMotionProperties(rest, '      ')
  const reducedDurations = renderReducedMotionProperties(durations, '      ')
  const reducedRadii = renderReducedMotionProperties(radii, '      ')
  const reducedRestBlock = reducedRest
    ? `
    ${accessibilityHost} {
${reducedRest}
    }
`
    : ''
  const reducedDescendant = [reducedDurations, reducedRadii]
    .filter(Boolean)
    .join('\n')
  const reducedDurationBlock = reducedDescendant
    ? `
    ${withDescendants(accessibilityHost)} {
${reducedDescendant}
    }
`
    : ''
  const reducedInheritedRest = renderReducedMotionProperties(rest, '        ')
  const reducedInheritedDurations = renderReducedMotionProperties(
    durations,
    '        ',
  )
  const reducedInheritedRadii = renderReducedMotionProperties(radii, '        ')
  const reducedInheritedDescendant = [
    reducedInheritedDurations,
    reducedInheritedRadii,
  ]
    .filter(Boolean)
    .join('\n')
  const reducedInheritedBlock =
    reducedInheritedRest || reducedInheritedDescendant
      ? `
    @scope ([${MODE_ATTRIBUTE}]) to ([${MODE_ATTRIBUTE}]) {
${
  reducedInheritedRest
    ? `      ${inheritedHost} {
${reducedInheritedRest}
      }
`
    : ''
}${
          reducedInheritedDescendant
            ? `      ${withDescendants(inheritedHost)} {
${reducedInheritedDescendant}
      }
`
            : ''
        }    }
`
      : ''
  const reducedMotionBlock =
    reducedRest || reducedDescendant
      ? `
  @media (prefers-reduced-motion: reduce) {${reducedRestBlock}${reducedDurationBlock}${reducedInheritedBlock}  }
`
      : ''
  const inheritedForcedVars = renderForcedColors(tokens, '        ')
  const forcedColorsBlock = forcedVars
    ? `
  @media (forced-colors: active) {
    ${accessibilityHost} {
${forcedVars}
    }

    @scope ([${MODE_ATTRIBUTE}]) to ([${MODE_ATTRIBUTE}]) {
      ${inheritedHost} {
${inheritedForcedVars}
      }
    }
  }
`
    : ''
  const printBlock = renderPrintCss(
    tokens,
    systemHost,
    accessibilityHost,
    inheritedHost,
  )
  const densityLabel =
    defaultDensity === DEFAULT_DENSITY
      ? 'comfortable'
      : `${defaultDensity} under this theme, comfortable globally for default`
  return `/*
 * Generated from packages/themes/tokens. Do not edit.
 * Semantic custom properties use --ghost-<role>-<part>-<state>.
 * Theme host: ${themeName}. Unset data-ghost-mode follows prefers-color-scheme
 * on screen and prints light; data-ghost-mode overrides on any subtree,
 * including nested theme hosts, in every medium. Print drops shadow tokens.
 * Unset data-ghost-density is ${densityLabel}; data-ghost-density and
 * --ghost-roundness nest the same way. Token hosts exclude .ghost-themed-scope
 * so nested data-ghost-theme values inherit into themed wrappers.
 * No JavaScript is required to pick the initial mode, so SSR does not
 * flash the opposite palette.
 */
@layer ghostvue-theme {
  ${cssHost} {
    --_ghost-progress-intensity-baseline: ${options.progressIntensityBaseline ?? 1};
  }

  ${systemHost} {
${lightVars}
  }

  ${withDescendants(systemHost)} {
${descendantLight}
  }

  @media screen and (prefers-color-scheme: dark) {
    ${systemHost} {
${nestedDarkVars}
    }

    ${withDescendants(systemHost)} {
${nestedDescendantDark}
    }
  }

  ${lightModeHost} {
    color-scheme: light;
${lightVars}
  }

  ${withDescendants(lightModeHost)} {
${descendantLight}
  }

  ${darkModeHost} {
    color-scheme: dark;
${darkVars}
  }

  ${withDescendants(darkModeHost)} {
${descendantDark}
  }
${inheritedLightBlock}${inheritedDarkBlock}
  ${systemHost} {
    color-scheme: light dark;
  }
${densityBlock}${coarseBlock}${highDprBlock}${reducedMotionBlock}${forcedColorsBlock}${printBlock}}
`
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
