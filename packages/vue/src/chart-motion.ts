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

/** What CSS says in seconds, and 0 for what it does not say, as in jsdom. */
export const toMs = (seconds = '') => parseFloat(seconds) * 1000 || 0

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

/** Fades in what is new. Without a duration it is there at once. */
export function fadeIn(elements: Iterable<Element>, duration: number): void {
  if (duration)
    for (const element of elements)
      element.animate([{ opacity: 0 }, {}], duration)
}

/**
 * Takes note of where elements are on the screen. Once they are out of the page, the
 * function that comes back draws them there again, under what is new, and fades them
 * out. With `isCopied` it does that with copies, for elements that stay and get another
 * content. `keep` names a custom property that their parent gets another value for.
 * Without a duration it does nothing.
 */
export function leaveBehind(
  elements: readonly HTMLElement[],
  duration: number,
  isCopied = false,
  keep = '--_',
): (parent: Element | null | undefined) => void {
  const old = elements.map((element) => {
    const style = getComputedStyle(element)
    const box = element.getBoundingClientRect()
    return {
      element: isCopied ? (element.cloneNode(true) as HTMLElement) : element,
      box,
      top: element.scrollTop,
      left: element.scrollLeft,
      // One that still fades in goes on from there.
      opacity: style.opacity,
      css: `;${keep}:${style.getPropertyValue(keep)};position:absolute;inset:0 auto auto 0;margin:0;box-sizing:border-box;width:${String(box.width)}px;height:${String(box.height)}px;max-height:none`,
    }
  })
  return (parent) => {
    if (!duration || !parent?.isConnected) return
    const gone = old.filter(({ element }) => !element.isConnected)
    for (const { element, css } of gone) {
      for (const named of [element, ...element.querySelectorAll('[id]')])
        named.removeAttribute('id')
      // Also hides it from assistive technology.
      element.inert = true
      element.setAttribute('data-ghost-leaving', '')
      element.style.cssText += css
      parent.prepend(element)
    }
    // They all have the same one, so the page is laid out once.
    const origin = gone[0]?.element.getBoundingClientRect()
    for (const { element, box, top, left, opacity } of gone) {
      if (origin)
        element.style.translate = `${String(box.x - origin.x)}px ${String(box.y - origin.y)}px`
      if (top || left) element.scrollTo(left, top)
      const remove = () => {
        element.remove()
      }
      element
        .animate([{ opacity }, { opacity: 0 }], duration)
        .finished.then(remove, remove)
    }
  }
}
