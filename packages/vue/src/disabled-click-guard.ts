function cancel(event: Event): void {
  event.preventDefault()
}

const guard = { onClickCapture: cancel, onAuxclickCapture: cancel }

/**
 * Listeners that keep a disabled part from following its link, to spread over
 * the consumer's attributes.
 *
 * A component target such as `RouterLink` navigates in its own `click`
 * listener, which Vue runs before the one the part passes on. Cancelling in
 * the capture phase comes first, and router links leave a cancelled click
 * alone. `auxclick` covers a middle click, which opens the address in a new
 * tab.
 */
export function disabledClickGuard(
  disabled: boolean,
): typeof guard | undefined {
  return disabled ? guard : undefined
}
