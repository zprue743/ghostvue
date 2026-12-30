import type { SettingId } from './settings'

/**
 * What gets focus when something leads to a setting: its first control, or that
 * for one mode where a setting has two.
 */
export function settingInput(
  within: HTMLElement | null,
  id: SettingId,
  mode?: 'light' | 'dark',
): HTMLElement | null {
  const controls = [
    ...(within?.querySelectorAll<HTMLElement>(
      `[data-setting="${id}"] .theme-setting__control :is(input:not([type="hidden"]), button:not([tabindex="-1"]), [tabindex="0"])`,
    ) ?? []),
  ]
  return (
    controls.find(
      (control) =>
        mode &&
        control.closest<HTMLElement>('[data-mode]')?.dataset['mode'] === mode,
    ) ??
    controls[0] ??
    null
  )
}
