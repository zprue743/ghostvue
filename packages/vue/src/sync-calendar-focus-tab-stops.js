const CELL_SELECTOR = '[data-ghost-calendar-date]';
/**
 * Apply roving tabindex on the focused calendar cell button. Pass `undefined`
 * when no date can take focus, which removes every tab stop.
 */
export function applyCalendarFocusTabStops(gridRoot, focusedDateKey) {
    const cells = gridRoot.querySelectorAll(CELL_SELECTOR);
    for (const cell of cells) {
        const dateKey = cell.getAttribute('data-ghost-calendar-date');
        const control = cell.matches('button, [href], input, select, textarea, [tabindex]')
            ? cell
            : cell.querySelector('button, [href], input, select, textarea, [tabindex]');
        if (!control) {
            continue;
        }
        control.tabIndex = dateKey === focusedDateKey ? 0 : -1;
    }
}
