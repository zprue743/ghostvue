import { DOCS_THEME_STORAGE_KEY, type DocsThemeName } from './restore-theme'

/*
 * Animated theme and appearance changes for the docs chrome.
 *
 * `startThemeTransition` in `@ghostvue/themes` crossfades `data-ghost-mode`
 * only (ADR 0008 keeps it mode-only and tells callers to wrap the same View
 * Transitions pattern for anything else). The docs also switch the flagship
 * theme, and VitePress owns the appearance class, so the docs wrap the
 * pattern here instead of widening the public helper.
 *
 * A view transition is a crossfade of two snapshots of the page. That covers
 * what per-property transitions cannot tween (gradients, shadows, a change of
 * radius or density) and needs no transition declared on any component. The
 * crossfade's duration and easing come from the `::view-transition-*(root)`
 * rule in the themes recipe CSS, so they follow the active theme's motion
 * tokens.
 */

type ViewTransitionUpdate = () => void | Promise<void>

interface DocsViewTransition {
  ready: Promise<void>
  finished: Promise<void>
}

type DocsViewTransitionDocument = Document & {
  startViewTransition?: (update: ViewTransitionUpdate) => DocsViewTransition
}

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia === 'function' && matchMedia(REDUCED_MOTION_QUERY).matches
  )
}

/*
 * The docs view transition that has started and not yet finished, shared by
 * every docs control (theme, appearance, density).
 *
 * A change requested while one is in flight is written straight to the DOM
 * instead of starting a second transition. By spec, a second transition skips
 * the first and still runs both updates, but the weekly flaky-test report
 * (#828) showed WebKit sometimes leaving `data-ghost-theme` on the previous
 * value for over 5 s after an overlapping switch: the update of a transition
 * started over an active one never ran. Writing directly avoids that path, and
 * the crossfade still in flight shows the newest state because its
 * `::view-transition-new(root)` snapshot is live.
 */
let activeTransition: DocsViewTransition | undefined

/**
 * Runs `update` (a DOM write) inside a view transition so the page crossfades
 * from its old look to its new one. The update always runs exactly once.
 * Without the View Transitions API, when the reader asked for reduced motion,
 * or while another docs transition is still in flight, it runs immediately
 * and no new transition starts.
 */
export function runDocsViewTransition(update: ViewTransitionUpdate): void {
  const viewDocument = document as DocsViewTransitionDocument
  if (
    typeof viewDocument.startViewTransition !== 'function' ||
    prefersReducedMotion() ||
    activeTransition
  ) {
    void update()
    return
  }
  // The browser owns when (and, if it misbehaves, whether) the update runs.
  // Guard it so the fallbacks below can call it without running it twice.
  let ran = false
  const runOnce = (): void | Promise<void> => {
    if (ran) return
    ran = true
    return update()
  }
  const transition = viewDocument.startViewTransition(runOnce)
  activeTransition = transition
  // A transition that is skipped or aborted (another one started elsewhere on
  // the page, a capture timeout, a hidden tab) rejects `ready`. The spec still
  // runs the update then; running it here as well keeps that guarantee in
  // engines that drop it, and it is not an error to surface in the console.
  transition.ready.catch(() => runOnce())
  const settle = (): void => {
    if (activeTransition === transition) activeTransition = undefined
    void runOnce()
  }
  transition.finished.then(settle, settle)
}

/**
 * Returns a setter that crossfades to each requested value, for a docs
 * control whose DOM write runs inside a view transition.
 *
 * A transition's update runs a frame after it is requested, and a skipped
 * transition still runs its update, so updates can run late or out of order.
 * Every update therefore applies the most recently requested value rather
 * than the one it was created for: two quick changes always end on the
 * newer one.
 */
export function createDocsTransitionSetter<T>(
  apply: (value: T) => void | Promise<void>,
): (next: T) => void {
  let requested: { value: T } | undefined
  return (next) => {
    requested = { value: next }
    runDocsViewTransition(() => {
      if (requested) return apply(requested.value)
    })
  }
}

/*
 * The theme the reader asked for most recently. A transition's update runs a
 * frame after it is requested, and a skipped transition still runs its
 * update. Every update therefore writes this value instead of the theme it
 * was created for, so two quick switches can never apply the older theme
 * last or flash it in between.
 */
let requestedTheme: DocsThemeName | undefined

/**
 * Switches the docs flagship theme: crossfades to it where the browser can,
 * and persists the choice for the next visit. Used by both the nav switcher
 * and the home page control so they cannot drift apart.
 *
 * First paint and the restore from storage do not go through here (see
 * `restoreDocsThemeScript`), so loading a page never animates.
 */
export function switchDocsTheme(next: DocsThemeName): void {
  requestedTheme = next
  try {
    localStorage.setItem(DOCS_THEME_STORAGE_KEY, next)
  } catch {
    // Storage can be unavailable (private mode); the theme still applies.
  }
  runDocsViewTransition(() => {
    if (!requestedTheme) return
    document.documentElement.setAttribute('data-ghost-theme', requestedTheme)
  })
}
