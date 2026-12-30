import type { SeedControl } from './controls'
import type { ThemeColors } from './generate-theme'
import type { SettingValue } from './settings'

/**
 * What the theme uses for a chosen color that would be hard to read as it is.
 * `undefined` when the color is used as chosen, or no color was chosen: a
 * starting point can have a hue instead.
 *
 * @param colors - Those of the theme that is made from `chosen`.
 */
export function movedColor(
  control: SeedControl,
  chosen: SettingValue,
  colors: ThemeColors,
): ThemeColors[string] {
  if (!control.exactOn) return undefined
  if (typeof chosen !== 'string' || !chosen.startsWith('#')) return undefined
  const used = colors[control.token]
  return used && used.light !== chosen.toLowerCase() ? used : undefined
}
