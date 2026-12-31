/**
 * The frame of the `GhostInputGroup` that holds this input, or the input
 * itself. A picker opens its popup from it, so the popup lines up with the edge
 * people see. Only a group that the input belongs to counts, not one further
 * out whose popup shows a picker. A themed scope between them has no box.
 */
export function getInputFrame(
  input: HTMLElement | null | undefined,
): HTMLElement | null {
  const host = input?.parentElement?.closest<HTMLElement>(
    ':not(.ghost-themed-scope)',
  )
  return host?.classList.contains('ghost-input-group') ? host : (input ?? null)
}
