/**
 * Crossfade `data-ghost-mode` with the View Transitions API when the browser
 * supports it and the user has not requested reduced motion. Falls back to
 * an immediate attribute write so theming never depends on the API.
 *
 * Pass `null` for the "System" choice. It removes `data-ghost-mode` from
 * `element`, which then takes the mode of its nearest ancestor that sets one,
 * and follows `prefers-color-scheme` only when no ancestor does.
 *
 * New public export; keep this helper one function. Callers that need to
 * change `data-ghost-theme` can wrap the same pattern themselves.
 */
export async function startThemeTransition(
  element: Element,
  mode: 'light' | 'dark' | null,
): Promise<void> {
  const apply = (): void => {
    if (mode === null) element.removeAttribute('data-ghost-mode')
    else element.setAttribute('data-ghost-mode', mode)
  }

  if (typeof document === 'undefined' || typeof matchMedia !== 'function') {
    apply()
    return
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    apply()
    return
  }

  const viewDocument = document as Document & {
    startViewTransition?: (update: () => void) => { finished: Promise<void> }
  }
  if (typeof viewDocument.startViewTransition !== 'function') {
    apply()
    return
  }

  await viewDocument.startViewTransition.bind(document)(apply).finished
}
