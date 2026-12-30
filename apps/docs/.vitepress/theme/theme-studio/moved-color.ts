import type { SeedControl } from './controls'
import type { ThemeColors } from './generate-theme'
import { readSetting, type ThemeSettings } from './settings'

/**
 * What the theme uses for a chosen color that would be hard to read as it is.
 * `undefined` when the color is used as chosen, or no color was chosen: a
 * starting point can have a hue instead.
 *
 * @param colors - Those of the theme that is made from `settings`.
 */
export function movedColor(
  { id, exactOn, token }: SeedControl,
  settings: ThemeSettings,
  colors: ThemeColors,
): ThemeColors[string] {
  // An exact color takes the place of the one that is made from the seed.
  if (!exactOn || token in (settings.overrides ?? {})) return undefined
  const chosen = readSetting(settings, id)
  if (typeof chosen !== 'string' || !chosen.startsWith('#')) return undefined
  const used = colors[token]
  return used && used.light !== chosen.toLowerCase() ? used : undefined
}
