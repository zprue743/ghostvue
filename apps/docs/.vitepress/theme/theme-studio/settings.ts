import type {
  DefineThemeInput,
  ThemeColorOverride,
  ThemeEasing,
  ThemeSpring,
} from '../../../../../packages/themes/scripts/lib/define-theme'

/**
 * What someone has set in Theme Studio. It is exactly the input of
 * `defineTheme`, so there is no second format to keep in step.
 */
export type ThemeSettings = DefineThemeInput

type Entries<Input extends 'status' | 'overrides'> = keyof NonNullable<
  ThemeSettings[Input]
> &
  string

/**
 * One setting: an input of `defineTheme`, or an entry of an input that is an
 * object, such as `status.info` and `overrides.text.muted`.
 */
export type SettingId =
  | Exclude<keyof ThemeSettings, 'status' | 'overrides'>
  | `status.${Entries<'status'>}`
  | `overrides.${Entries<'overrides'>}`

/** `undefined` leaves the setting to `defineTheme`. */
export type SettingValue =
  | string
  | number
  | ThemeColorOverride
  | ThemeEasing
  | ThemeSpring
  | Readonly<Record<string, number>>
  | undefined

export type StartId = 'default' | 'calm' | 'vibrant' | 'mono'

/** Everything that undo and redo go through, and that a reload restores. */
export interface StudioState {
  /** The starting point that settings are compared with and reset to. */
  start: StartId
  settings: ThemeSettings
}

const NEW_THEME_NAME = 'my-theme'

/**
 * The built-in themes as settings. `calm`, `vibrant` and `mono` are the inputs
 * they are generated from; a test compares them. `default` is written by hand,
 * so its entry is only the nearest theme that `defineTheme` makes.
 */
export const startingPoints: Readonly<
  Record<StartId, { label: string; settings: ThemeSettings }>
> = {
  default: {
    label: 'Close to Default',
    settings: {
      name: NEW_THEME_NAME,
      primary: '#1d4ed8',
      neutralTint: '#334155',
    },
  },
  calm: {
    label: 'Calm',
    settings: {
      name: NEW_THEME_NAME,
      primary: 215,
      neutralTint: 215,
      roundness: 0.5,
      density: 'compact',
      motionIntensity: 0.6,
      elevation: 'subtle',
      gradient: 'none',
      interactivity: 'subtle',
    },
  },
  vibrant: {
    label: 'Vibrant',
    settings: {
      name: NEW_THEME_NAME,
      primary: 292,
      neutralTint: 280,
      roundness: 1,
      density: 'comfortable',
      motionIntensity: 1,
      elevation: 'dramatic',
      gradient: 'aurora',
      interactivity: 'expressive',
    },
  },
  mono: {
    label: 'Mono',
    settings: {
      name: NEW_THEME_NAME,
      primary: '#171717',
      neutralTint: 'none',
      roundness: 0,
      density: 'comfortable',
      motionIntensity: 0.45,
      elevation: 'subtle',
      gradient: 'none',
      interactivity: 'subtle',
    },
  },
}

/** What `defineTheme` uses for a setting that is left out. A test compares them. */
const defaults: Partial<Record<SettingId, SettingValue>> = {
  roundness: 1,
  density: 'comfortable',
  motionIntensity: 1,
  elevation: 'standard',
  gradient: 'subtle',
  interactivity: 'subtle',
  ink: 'fixed',
  print: 'mode',
  'overrides.action.label.weight': 500,
  'overrides.action.label.letter': '0em',
  'overrides.action.label.line': 1.2,
  'overrides.action.icon.size': '1.1em',
  'overrides.action.disabled.opacity': 0.55,
  'overrides.action.spinner.size': '1.1em',
  'overrides.action.spinner.width': '2px',
  'overrides.action.spinner.opacity': 0.35,
  'overrides.type.size.xs': '0.75rem',
  'overrides.type.size.sm': '0.8125rem',
  'overrides.type.size.md': '0.875rem',
  'overrides.type.size.lg': '0.9375rem',
  'overrides.type.weight.regular': 400,
  'overrides.type.weight.medium': 500,
  'overrides.type.weight.semibold': 600,
  'overrides.type.weight.bold': 700,
  'overrides.type.line.tight': 1.2,
  'overrides.type.line.snug': 1.375,
  'overrides.type.line.normal': 1.5,
  'overrides.type.letter.tight': '-0.02em',
  'overrides.type.letter.normal': '0em',
  'overrides.type.letter.wide': '0.04em',
  'overrides.type.feature.default': { kern: 1, liga: 1, calt: 1 },
  'overrides.material.glass.blur': '1.25rem',
  'overrides.material.glass.saturate': 1.45,
  'overrides.material.glass.noise.opacity': 0.04,
  'overrides.material.grain.noise.opacity': 0.08,
  'overrides.motion.easing.standard': [0.2, 0, 0, 1],
  'overrides.motion.easing.decelerate': [0, 0, 0, 1],
  'overrides.motion.easing.accelerate': [0.3, 0, 1, 1],
  'overrides.motion.spring.gentle': { stiffness: 280, damping: 33.47, mass: 1 },
  'overrides.motion.spring.snappy': { stiffness: 520, damping: 28, mass: 1 },
  'overrides.motion.spring.bouncy': { stiffness: 260, damping: 12, mass: 1 },
  'overrides.interactive.leave.spring': {
    stiffness: 520,
    damping: 28,
    mass: 1,
  },
  'overrides.motion.translate': '0.5rem',
  'overrides.motion.scale': 0.96,
  'overrides.motion.press.scale': 0.98,
  'overrides.state.layer.hover': 0.08,
  'overrides.state.layer.press': 0.12,
  'overrides.state.layer.selected': 0.1,
  'overrides.state.layer.dragged': 0.16,
  'overrides.state.mix.soft': 0.12,
  'overrides.state.mix.border': 0.4,
  'overrides.interactive.tilt.max': 5,
  'overrides.interactive.magnetic.distance': '4px',
  'overrides.interactive.lens.size': '5rem',
  'overrides.track.thickness.sm': '0.25rem',
  'overrides.track.thickness.md': '0.375rem',
  'overrides.track.thickness.lg': '0.5rem',
  'overrides.track.thumb.sm': '0.75rem',
  'overrides.track.thumb.md': '1rem',
  'overrides.track.thumb.lg': '1.25rem',
  'overrides.focus.ring.width': '2px',
  'overrides.focus.ring.offset': '2px',
  'overrides.space.inset.2xs': '0.25rem',
}

/** Settings that take the value of another one while they are left out. */
const followed: Partial<Record<SettingId, SettingId>> = {
  'overrides.motion.enter.easing': 'overrides.motion.easing.decelerate',
  'overrides.motion.exit.easing': 'overrides.motion.easing.accelerate',
}

/** `overrides.text.muted` is the entry `text.muted` of `overrides`. */
function locate(id: SettingId): [input: string, entry?: string] {
  const dot = id.indexOf('.')
  return dot === -1 ? [id] : [id.slice(0, dot), id.slice(dot + 1)]
}

/** The value that is set, if one is. */
export function storedValue(
  settings: ThemeSettings,
  id: SettingId,
): SettingValue {
  const [input, entry] = locate(id)
  const value: unknown = settings[input as keyof ThemeSettings]
  return (
    entry === undefined
      ? value
      : (value as Record<string, unknown> | undefined)?.[entry]
  ) as SettingValue
}

/** The value that applies: the one that is set, or the default. */
export function readSetting(
  settings: ThemeSettings,
  id: SettingId,
): SettingValue {
  const other = followed[id]
  return (
    storedValue(settings, id) ??
    (other ? readSetting(settings, other) : defaults[id])
  )
}

/** Returns new settings. An input whose last entry is removed goes too. */
export function writeSetting(
  settings: ThemeSettings,
  id: SettingId,
  value: SettingValue,
): ThemeSettings {
  const [input, entry] = locate(id)
  const current: Record<string, unknown> = { ...settings }
  if (entry === undefined) {
    current[input] = value
  } else {
    const entries: Record<string, unknown> = {
      ...(current[input] as object | undefined),
      [entry]: value,
    }
    if (value === undefined) Reflect.deleteProperty(entries, entry)
    current[input] = Object.keys(entries).length > 0 ? entries : undefined
  }
  if (current[input] === undefined) Reflect.deleteProperty(current, input)
  return current as unknown as ThemeSettings
}

export function sameValue(left: SettingValue, right: SettingValue): boolean {
  if (typeof left !== 'object' || typeof right !== 'object') {
    return left === right
  }
  const parts = Object.entries(left)
  const others = new Map<string, unknown>(Object.entries(right))
  return (
    parts.length === others.size &&
    parts.every(([key, part]) => others.has(key) && others.get(key) === part)
  )
}

/** The settings, of the ones asked about, that differ between two themes. */
export function differingSettings(
  ids: readonly SettingId[],
  left: ThemeSettings,
  right: ThemeSettings,
): SettingId[] {
  // One that only follows another setting has not been changed itself.
  const own = (settings: ThemeSettings, id: SettingId) =>
    storedValue(settings, id) ?? defaults[id]
  return ids.filter((id) => !sameValue(own(left, id), own(right, id)))
}

export function resetSetting(state: StudioState, id: SettingId): StudioState {
  // What the starting point leaves out is left out again, not set to the default.
  const value = storedValue(startingPoints[state.start].settings, id)
  return { ...state, settings: writeSetting(state.settings, id, value) }
}

/**
 * Goes on from another starting point. Settings that were changed stay, so a
 * brand color can be tried on each of them.
 */
export function changeStart(
  ids: readonly SettingId[],
  state: StudioState,
  start: StartId,
): StudioState {
  const changed = differingSettings(
    ids,
    state.settings,
    startingPoints[state.start].settings,
  )
  return {
    start,
    settings: changed.reduce(
      (settings, id) =>
        writeSetting(settings, id, readSetting(state.settings, id)),
      startingPoints[start].settings,
    ),
  }
}

/**
 * The starting point that settings differ least from. A file does not say which
 * one it was made from, because `defineTheme` does not know them.
 */
export function nearestStart(
  ids: readonly SettingId[],
  settings: ThemeSettings,
): StartId {
  const distance = (start: StartId): number =>
    differingSettings(ids, settings, startingPoints[start].settings).length
  return (Object.keys(startingPoints) as StartId[]).reduce((nearest, start) =>
    distance(start) < distance(nearest) ? start : nearest,
  )
}
