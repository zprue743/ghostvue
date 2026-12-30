import { settingIds } from '../controls'
import type { ThemeSettings } from '../settings'

/*
 * How a theme leaves Theme Studio. Each format holds the settings, which are
 * exactly the input of `defineTheme`. `read-theme.ts` reads them again.
 */

export const STUDIO_URL = 'https://ghostvue.dev/themes/studio'

/** Comes before the settings, as JSON on one line, in an exported stylesheet. */
export const SETTINGS_MARK = 'ghostvue-theme-settings:'
/** Comes before the settings in the address of a shared link. */
export const LINK_MARK = '#theme='

/** What the Studio made, and the version of `@ghostvue/themes` it did it with. */
export interface ThemeToExport {
  settings: ThemeSettings
  css: string
  paletteCss: string
  version: string
}

function sortKeys(value: object, order: readonly string[]): object {
  const place = (key: string): number => {
    const index = order.indexOf(key)
    return index === -1 ? order.length : index
  }
  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => place(left) - place(right)),
  )
}

/**
 * The settings in the order of the drawer and not in that of the changes, so
 * that a file in a repository changes only where the theme does.
 */
export function sortSettings(settings: ThemeSettings): ThemeSettings {
  const inputs = settingIds.map((id) => id.split('.')[0] ?? id)
  const entriesOf = (input: string): string[] =>
    settingIds
      .filter((id) => id.startsWith(`${input}.`))
      .map((id) => id.slice(input.length + 1))
  const sorted: ThemeSettings = { ...settings }
  if (settings.status) {
    sorted.status = sortKeys(settings.status, entriesOf('status'))
  }
  if (settings.overrides) {
    sorted.overrides = sortKeys(settings.overrides, entriesOf('overrides'))
  }
  return sortKeys(sorted, inputs) as ThemeSettings
}

function settingsComment({ settings, version }: ThemeToExport): string {
  // A font name can contain the end of a comment. In JSON, `\/` is a slash.
  const json = JSON.stringify(sortSettings(settings)).replaceAll('*/', '*\\/')
  return `/*
 * Theme "${settings.name}", made with GhostVue Theme Studio (@ghostvue/themes ${version}).
 * Open this file in ${STUDIO_URL} to keep editing.
 * ${SETTINGS_MARK} ${json}
 */
`
}

/** The whole theme: what `defineTheme` returns as `css`, below the settings. */
export function toCssFile(theme: ThemeToExport): string {
  return settingsComment(theme) + theme.css
}

/** The difference sheet, for apps that load the shared palette sheet as well. */
export function toPaletteFile(theme: ThemeToExport): string {
  // `checkPaletteSheet` looks for the stamp in the first line.
  const stampEnd = theme.paletteCss.indexOf('\n') + 1
  return (
    theme.paletteCss.slice(0, stampEnd) +
    settingsComment(theme) +
    theme.paletteCss.slice(stampEnd)
  )
}

export function toJsonFile(settings: ThemeSettings): string {
  return `${JSON.stringify(sortSettings(settings), null, 2)}\n`
}

/** A script that makes the same stylesheet in a build, in `folder` of the app. */
export function toScript(settings: ThemeSettings, folder: string): string {
  return `// Run this with: node theme.mjs
import { writeFileSync } from 'node:fs'
import { defineTheme } from '@ghostvue/themes/define'

const theme = defineTheme(${toLiteral(sortSettings(settings))})
writeFileSync('${folder}/${settings.name}.css', theme.css)
`
}

function toLiteral(value: unknown, indent = ''): string {
  if (typeof value === 'string') {
    // Single quotes, because most font lists contain double ones.
    const text = JSON.stringify(value).slice(1, -1)
    return `'${text.replaceAll('\\"', '"').replaceAll("'", "\\'")}'`
  }
  if (typeof value !== 'object' || value === null) return JSON.stringify(value)
  const inner = `${indent}  `
  if (Array.isArray(value)) {
    return `[${value.map((item) => toLiteral(item, inner)).join(', ')}]`
  }
  const lines = Object.entries(value).map(([key, entry]) => {
    const name = /^[a-z_$][\w$]*$/i.test(key) ? key : toLiteral(key)
    return `${inner}${name}: ${toLiteral(entry, inner)},\n`
  })
  return `{\n${lines.join('')}${indent}}`
}

/**
 * A link that opens the theme on `page`. Browsers keep what is after `#` to
 * themselves, so the settings never reach a server.
 */
export function toLink(settings: ThemeSettings, page: string): string {
  const bytes = new TextEncoder().encode(JSON.stringify(sortSettings(settings)))
  // Letters, digits, `-` and `_` only: chat apps end a link at other signs.
  const code = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
  return `${page.split('#')[0] ?? page}${LINK_MARK}${code}`
}

/** The text that `toLink` put into a link. Throws when it is damaged. */
export function decodeLink(code: string): string {
  const bytes = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  return new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(bytes, (byte) => byte.charCodeAt(0)),
  )
}
