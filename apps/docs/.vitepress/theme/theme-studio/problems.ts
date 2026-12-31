import { findControl } from './controls'
import type { ThemeFailure } from './generate-theme'
import type { SettingId, ThemeSettings } from './settings'

/** Why the settings make no theme, with the settings that can change that. */
export interface SettingProblem {
  /** Empty when no setting of the Studio is the cause. */
  ids: readonly SettingId[]
  mode?: 'light' | 'dark'
  message: string
}

/** Turns what `defineTheme` found into messages for the controls. */
export function describeProblems(
  failures: readonly ThemeFailure[],
  settings: ThemeSettings,
): SettingProblem[] {
  return failures.map((failure) => {
    if (failure.kind === 'value') {
      const { input, key, mode, message } = failure
      const control = findControl(key === undefined ? input : `${input}.${key}`)
      return {
        ids: control ? [control.id] : [],
        ...(mode && { mode }),
        message:
          control && 'accepts' in control
            ? (control.accepts ?? message)
            : message,
      }
    }
    const { token, against, mode, measured, needed } = failure
    // Either color can be the one to change, if the person has set it.
    const controls = [token, against]
      .filter((name) => name in (settings.overrides ?? {}))
      .flatMap((name) => findControl(`overrides.${name}`) ?? [])
    return {
      ids: controls.map(({ id }) => id),
      mode,
      message: `${nameOf(token)}${isFill(token) ? ' as text' : ''} on ${nameOf(against)} has a contrast of ${formatRatio(measured)}:1 in ${mode} mode. It needs ${String(needed)}:1.`,
    }
  })
}

/** Outline and ghost buttons are written in the color of the solid one. */
function isFill(token: string): boolean {
  return /^action\.\w+\.bg$/.test(token)
}

function nameOf(token: string): string {
  return findControl(`overrides.${token}`)?.label ?? token
}

/** Rounded down, so that 4.496 does not read as the 4.5 that it misses. */
export function formatRatio(ratio: number): string {
  return (Math.floor(ratio * 100) / 100).toFixed(2)
}
