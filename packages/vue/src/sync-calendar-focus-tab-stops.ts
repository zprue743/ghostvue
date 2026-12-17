const CELL_SELECTOR = '[data-ghost-calendar-date]'

/**
 * Apply roving tabindex on the focused calendar cell button. Pass `undefined`
 * when no date can take focus, which removes every tab stop.
 */
export function applyCalendarFocusTabStops(
  gridRoot: HTMLElement,
  focusedDateKey: string | undefined,
): void {
  const cells = gridRoot.querySelectorAll<HTMLElement>(CELL_SELECTOR)
  for (const cell of cells) {
    const dateKey = cell.getAttribute('data-ghost-calendar-date')
    const control = cell.matches(
      'button, [href], input, select, textarea, [tabindex]',
    )
      ? cell
      : cell.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]',
        )
    if (!control) {
      continue
    }
    control.tabIndex = dateKey === focusedDateKey ? 0 : -1
  }
}
