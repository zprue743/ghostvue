/**
 * For panels with `lazy`. Returns a function for the template that says whether
 * to render the slot: from the first time the panel is shown, and from then on.
 * Called while rendering, so the content comes in the update that shows it.
 */
export function createOnce(
  isShown: () => boolean,
  isLazy: () => boolean,
): () => boolean {
  let created = false
  return () => (created ||= isShown() || !isLazy())
}
