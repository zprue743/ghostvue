/**
 * What gets focus when something leads to a setting: its first control, or that
 * for one mode where a setting has two.
 */
export function settingInput(within, id, mode) {
    const controls = [
        ...(within?.querySelectorAll(`[data-setting="${id}"] .theme-setting__control :is(input:not([type="hidden"]), button:not([tabindex="-1"]), [tabindex="0"])`) ?? []),
    ];
    return (controls.find((control) => mode &&
        control.closest('[data-mode]')?.dataset['mode'] === mode) ??
        controls[0] ??
        null);
}
