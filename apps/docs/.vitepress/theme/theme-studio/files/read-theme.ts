import { findControl, fitsControl } from '../controls'
import type { ThemeAnswer } from '../generate-theme'
import {
  startingPoints,
  writeSetting,
  type SettingId,
  type SettingValue,
  type ThemeSettings,
} from '../settings'
import { decodeLink, LINK_MARK, SETTINGS_MARK } from './theme-file'

/*
 * Reads a theme that someone opens: an exported stylesheet, settings as JSON, or
 * a shared link. All of it comes from outside. It is only ever parsed as JSON,
 * and what `defineTheme` refuses does not get into the settings.
 */

/** A stylesheet with settings has about 80 kB. */
export const LARGEST_THEME = 1_000_000

export interface ReadTheme {
  settings: ThemeSettings
  /** Names of settings that are unknown here, or that have a wrong value. */
  leftOut: readonly string[]
  /** Version of `@ghostvue/themes` in the file. JSON and links have none. */
  version?: string
}

export interface UnreadableTheme {
  /** Why nothing was opened, for people. */
  problem: string
}

export async function readTheme(
  text: string,
  generate: (settings: ThemeSettings) => Promise<ThemeAnswer>,
): Promise<ReadTheme | UnreadableTheme> {
  const source = findSettings(text.trim())
  if ('problem' in source) return source
  let value: unknown
  try {
    value = JSON.parse(source.json())
  } catch {
    return {
      problem: `The settings in this ${source.kind} are damaged or cut off.`,
    }
  }
  const taken = takeSettings(value)
  if (!taken) {
    return {
      problem: `This ${source.kind} is not a theme. It has no primary color.`,
    }
  }
  const checked = await dropWrongValues(taken, generate)
  if ('problem' in checked) return checked
  return { ...checked, ...(source.version && { version: source.version }) }
}

interface Source {
  kind: 'file' | 'link' | 'text'
  json: () => string
  version?: string | undefined
}

function findSettings(text: string): Source | UnreadableTheme {
  if (text === '') return { problem: 'There is nothing to open yet.' }
  if (text.length > LARGEST_THEME) {
    return { problem: 'This is too large for a theme.' }
  }
  const link = text.indexOf(LINK_MARK)
  if (/^(?:https?:\/\/|#)\S*$/.test(text)) {
    if (link === -1) return { problem: 'This link has no theme in it.' }
    const code = text.slice(link + LINK_MARK.length)
    return { kind: 'link', json: () => decodeLink(code) }
  }
  if (text.startsWith('{')) return { kind: 'text', json: () => text }
  const mark = text.indexOf(SETTINGS_MARK)
  if (mark === -1) {
    return {
      problem:
        'This has no theme settings. You can open CSS files, JSON and links that Theme Studio made.',
    }
  }
  const [line = ''] = text.slice(mark + SETTINGS_MARK.length).split(/\r?\n/, 1)
  // Some tools put a comment on one line, and then its end is in this one.
  const json = line.replace(/\*\/.*$/, '')
  return {
    kind: 'file',
    json: () => json,
    version:
      /\(@ghostvue\/themes (\d+\.\d+\.\d+(?:-[\w.]+)?(?: with unreleased changes)?)\)/.exec(
        text.slice(0, mark),
      )?.[1],
  }
}

/** Takes over what a control can show, as `loadWork` does with saved work. */
function takeSettings(value: unknown): ReadTheme | undefined {
  // Every theme has its own primary color, and few other files have one.
  if (!isRecord(value) || !Object.hasOwn(value, 'primary')) return undefined
  const { name, primary } = startingPoints.default.settings
  let settings: ThemeSettings = { name, primary }
  const leftOut: string[] = []
  const entries = Object.entries(value).flatMap(([input, entry]) =>
    (input === 'status' || input === 'overrides') && isRecord(entry)
      ? Object.entries(entry).map(([key, own]) => [`${input}.${key}`, own])
      : [[input, entry]],
  ) as [string, unknown][]
  for (const [id, entry] of entries) {
    const control = findControl(id)
    if (control && fitsControl(control, entry)) {
      settings = writeSetting(settings, control.id, entry as SettingValue)
    } else {
      leftOut.push(control?.label ?? id)
    }
  }
  if (!Object.hasOwn(value, 'name')) leftOut.unshift(labelOf('name'))
  return { settings, leftOut }
}

/**
 * Takes out every value that `defineTheme` refuses. Colors that are too close to
 * each other stay: each is right by itself, and the Studio leads to them.
 */
async function dropWrongValues(
  { settings, leftOut }: ReadTheme,
  generate: (settings: ThemeSettings) => Promise<ThemeAnswer>,
): Promise<ReadTheme | UnreadableTheme> {
  const answer = await generate(settings)
  const wrong =
    'failures' in answer
      ? answer.failures.filter((failure) => failure.kind === 'value')
      : []
  const [first] = wrong
  if (!first) return { settings, leftOut }
  const ids = [
    ...new Set(
      wrong.flatMap(({ input, key }) => {
        const id = key === undefined ? input : `${input}.${key}`
        return findControl(id)?.id ?? []
      }),
    ),
  ]
  const next = ids.reduce(without, settings)
  // Without a change, the same failure would come back forever.
  if (JSON.stringify(next) === JSON.stringify(settings)) {
    return { problem: first.message }
  }
  return dropWrongValues(
    { settings: next, leftOut: [...leftOut, ...ids.map(labelOf)] },
    generate,
  )
}

function without(settings: ThemeSettings, id: SettingId): ThemeSettings {
  const { name, primary } = startingPoints.default.settings
  // `defineTheme` has no theme without these two.
  const needed = { name, primary }
  return writeSetting(
    settings,
    id,
    id === 'name' || id === 'primary' ? needed[id] : undefined,
  )
}

function labelOf(id: SettingId): string {
  return findControl(id)?.label ?? id
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
