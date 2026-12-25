import { getScrollOffset } from 'vitepress'

import { DEMO_LOAD_TIMEOUT_MS } from './demo-preview-async'

/** Input that means the reader has taken over the scroll position. */
const READER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

/**
 * Keep the heading a link points to in place while the page above it grows.
 *
 * After a client-side visit VitePress scrolls to the heading once. The live
 * examples arrive later as their own chunks, and each one above the heading
 * pushes it down, often out of view. This repeats the scroll whenever the page
 * changes height, before the browser paints, so the reader sees no movement.
 *
 * It stops for good when the reader scrolls, clicks or presses a key, and once
 * every example has either loaded or given up.
 *
 * @returns Stops holding; call it when the page changes.
 */
export function holdLinkedHeading(): () => void {
  const heading = linkedHeading()
  if (!heading || returnsToSavedScroll()) return () => undefined

  let heldAt: number | undefined
  const observer = new ResizeObserver(() => {
    const top = headingScrollTop(heading)
    const atHeading = Math.abs(top - window.scrollY) <= 1
    // Moved without any of the inputs above, for example by dragging the
    // scrollbar. A browser that kept the heading in place itself also moves
    // the page, but leaves the heading where it belongs.
    const movedAway =
      heldAt !== undefined && Math.abs(window.scrollY - heldAt) > 1
    if (movedAway && !atHeading) {
      stop()
      return
    }
    if (!atHeading) window.scrollTo(0, top)
    heldAt = window.scrollY
  })
  const timer = setTimeout(stop, DEMO_LOAD_TIMEOUT_MS)

  function stop(): void {
    clearTimeout(timer)
    observer.disconnect()
    for (const type of READER_INPUT) {
      window.removeEventListener(type, stop, { capture: true })
    }
  }

  for (const type of READER_INPUT) {
    window.addEventListener(type, stop, { capture: true, passive: true })
  }
  observer.observe(document.body)
  return stop
}

function linkedHeading(): HTMLElement | null {
  try {
    return document.getElementById(
      decodeURIComponent(window.location.hash).slice(1),
    )
  } catch {
    // A malformed escape in the hash names no heading.
    return null
  }
}

/**
 * Back and Forward return to where the reader was, which VitePress keeps in
 * the history entry, not to the heading in the URL.
 */
function returnsToSavedScroll(): boolean {
  const state: unknown = window.history.state
  return (
    typeof state === 'object' &&
    state !== null &&
    'scrollPosition' in state &&
    Boolean(state.scrollPosition)
  )
}

/** The position VitePress scrolls to for a heading. */
function headingScrollTop(heading: HTMLElement): number {
  const paddingTop = Number.parseInt(getComputedStyle(heading).paddingTop, 10)
  const top =
    window.scrollY +
    heading.getBoundingClientRect().top -
    getScrollOffset() +
    (paddingTop || 0)
  const lowest = document.documentElement.scrollHeight - window.innerHeight
  return Math.max(0, Math.min(top, lowest))
}
