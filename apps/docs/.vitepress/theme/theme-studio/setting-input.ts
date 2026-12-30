import type { SettingId } from './settings'

/** What gets focus when something leads to a setting: its first control. */
export function settingInput(
  within: HTMLElement | null,
  id: SettingId,
): HTMLElement | null {
  return (
    within?.querySelector<HTMLElement>(
      `[data-setting="${id}"] .theme-setting__control :is(input:not([type="hidden"]), button:not([tabindex="-1"]), [tabindex="0"])`,
    ) ?? null
  )
}
