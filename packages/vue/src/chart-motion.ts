/*
 * What the charts need to move things when their data changes
 * (docs/plans/planning-timeline.md#motion). The page has its final state at once.
 * Here things are only drawn somewhere else for a moment, so nothing waits for a
 * movement to end, and a new one starts from what is on the screen.
 */

export interface ChartMotion {
  /** For a bar or an event. */
  readonly item: KeyframeAnimationOptions
  /** For a row. */
  readonly row: KeyframeAnimationOptions
  /** For what comes and goes. */
  readonly fade: number
}

const toMs = (seconds = '') => parseFloat(seconds) * 1000 || 0

/**
 * How the recipe wants a chart to move. It writes it down as the transition and the
 * animation of an element that has neither, and not at all for people who want less
 * motion. So without a recipe nothing moves.
 */
export function readMotion(element: HTMLElement): ChartMotion | undefined {
  const style = getComputedStyle(element)
  const duration = toMs(style.transitionDuration)
  const [row, fade] = style.animationDuration.split(',').map(toMs)
  // jsdom can't animate.
  return duration && 'animate' in element
    ? {
        item: { duration, easing: style.transitionTimingFunction },
        row: { duration: row ?? 0, easing: style.animationTimingFunction },
        fade: fade ?? 0,
      }
    : undefined
}

/**
 * Takes note of where elements are on the screen. Once they are out of the page, the
 * function that comes back draws them there again and fades them out. With `isCopied`
 * it does that with copies, for elements that stay and get another content.
 */
export function leaveBehind(
  elements: readonly HTMLElement[],
  duration: number,
  isCopied = false,
): (parent: Element | null | undefined) => void {
  const old = elements.map((element) => ({
    element: isCopied ? (element.cloneNode(true) as HTMLElement) : element,
    box: element.getBoundingClientRect(),
    top: element.scrollTop,
    left: element.scrollLeft,
  }))
  return (parent) => {
    for (const { element, box, top, left } of old) {
      if (!parent?.isConnected || element.isConnected) continue
      for (const named of [element, ...element.querySelectorAll('[id]')])
        named.removeAttribute('id')
      element.inert = true
      element.setAttribute('aria-hidden', 'true')
      element.setAttribute('data-ghost-leaving', '')
      element.style.cssText += `;position:absolute;inset:0 auto auto 0;margin:0;box-sizing:border-box;width:${String(box.width)}px;height:${String(box.height)}px;max-height:none`
      parent.append(element)
      const now = element.getBoundingClientRect()
      element.style.translate = `${String(box.left - now.left)}px ${String(box.top - now.top)}px`
      element.scrollTo(left, top)
      const remove = () => {
        element.remove()
      }
      element
        .animate({ opacity: [1, 0] }, duration)
        .finished.then(remove, remove)
    }
  }
}
