import { findControl, fitsControl, settingIds } from './controls'
import {
  readSetting,
  startingPoints,
  writeSetting,
  type SettingId,
  type StartId,
  type StudioState,
  type ThemeSettings,
} from './settings'

const STORAGE_KEY = 'ghost-theme-studio'

export interface SavedWork {
  state: StudioState
  /** The settings of the last good theme, when the current ones make none. */
  shown?: ThemeSettings
  /** What opened themes took the place of. A reload keeps no other steps. */
  replaced?: readonly StudioState[]
}

export function loadWork(): SavedWork | undefined {
  try {
    return parseWork(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    // The browser blocks storage. The Studio works, but forgets.
    return undefined
  }
}

export function saveWork(work: SavedWork): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(work))
  } catch {
    // Blocked or full, as above.
  }
}

/**
 * Reads saved work. It can be from another version of the Studio or changed by
 * hand, so only values that a control can show are taken over. Whether they
 * make a theme is for `defineTheme` to say.
 */
export function parseWork(text: string | null): SavedWork | undefined {
  if (text === null) return undefined
  let work: unknown
  try {
    work = JSON.parse(text)
  } catch {
    return undefined
  }
  if (!isRecord(work)) return undefined
  const state = readState(work['state'])
  if (!state) return undefined
  const shown = readSettings(work['shown'])
  const replaced = Array.isArray(work['replaced'])
    ? work['replaced'].flatMap((entry) => readState(entry) ?? [])
    : []
  return {
    state,
    ...(shown && { shown }),
    ...(replaced.length > 0 && { replaced }),
  }
}

function readState(value: unknown): StudioState | undefined {
  if (!isRecord(value)) return undefined
  const { start } = value
  if (typeof start !== 'string' || !Object.hasOwn(startingPoints, start)) {
    return undefined
  }
  const settings = readSettings(value['settings'])
  return settings && { start: start as StartId, settings }
}

function readSettings(value: unknown): ThemeSettings | undefined {
  if (!isRecord(value)) return undefined
  const source = value as unknown as ThemeSettings
  const { name, primary } = startingPoints.default.settings
  const fits = (id: SettingId): boolean => {
    const control = findControl(id)
    return (
      control !== undefined && fitsControl(control, readSetting(source, id))
    )
  }
  // `defineTheme` has no theme without these two.
  if (!fits('name') || !fits('primary')) return undefined
  return settingIds.reduce<ThemeSettings>(
    (settings, id) =>
      fits(id) && Object.hasOwn(value, id.split('.')[0] ?? id)
        ? writeSetting(settings, id, readSetting(source, id))
        : settings,
    { name, primary },
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
