import { watch } from 'vue'

const PROPERTY = 'scroll-padding-bottom'

interface Reserve {
  /** The container's own inline value and priority, put back at the end. */
  readonly inline: string
  readonly priority: string
  /** The container's own computed value, which stays the minimum. */
  readonly base: string
  readonly sizes: Map<HTMLElement, number>
  /** What this module wrote, to tell it from a later write by the app. */
  written: string
}

/** Per container, because two bars can share one. */
const reserves = new WeakMap<HTMLElement, Reserve>()

function write(container: HTMLElement, reserve: Reserve): void {
  const size = `${String(Math.max(...reserve.sizes.values()))}px`
  const hasBase = reserve.base !== '' && reserve.base !== 'auto'
  container.style.setProperty(
    PROPERTY,
    hasBase ? `max(${reserve.base}, ${size})` : size,
    reserve.priority,
  )
  reserve.written = container.style.getPropertyValue(PROPERTY)
}

function reserveEnd(
  container: HTMLElement,
  owner: HTMLElement,
  size: number,
): void {
  let reserve = reserves.get(container)
  if (!reserve) {
    reserve = {
      inline: container.style.getPropertyValue(PROPERTY),
      priority: container.style.getPropertyPriority(PROPERTY),
      base: getComputedStyle(container).getPropertyValue(PROPERTY),
      sizes: new Map(),
      written: '',
    }
    reserves.set(container, reserve)
  }
  if (reserve.sizes.get(owner) === size) return
  reserve.sizes.set(owner, size)
  write(container, reserve)
}

function releaseEnd(container: HTMLElement, owner: HTMLElement): void {
  const reserve = reserves.get(container)
  if (!reserve) return
  reserve.sizes.delete(owner)
  const isOwn = container.style.getPropertyValue(PROPERTY) === reserve.written
  if (reserve.sizes.size > 0) {
    if (isOwn) write(container, reserve)
    return
  }
  reserves.delete(container)
  // An app that set its own value meanwhile keeps it.
  if (!isOwn) return
  // An empty value removes the property.
  container.style.setProperty(PROPERTY, reserve.inline, reserve.priority)
}

/** The nearest ancestor that scrolls vertically, as `position: sticky` sees it. */
function getScrollContainer(element: HTMLElement): HTMLElement {
  const { body, documentElement } = element.ownerDocument
  let node = element.parentElement
  while (node && node !== documentElement) {
    const scrolls = !['visible', 'clip'].includes(
      getComputedStyle(node).overflowY,
    )
    // The overflow of `<body>` belongs to the page unless `<html>` has its own.
    if (
      scrolls &&
      (node !== body ||
        getComputedStyle(documentElement).overflowY !== 'visible')
    ) {
      return node
    }
    node = node.parentElement
  }
  return documentElement
}

/**
 * Scrolls the focused element out from under `cover`. The scroll padding is
 * already set, so this does nothing for an element that is clear of it.
 */
function revealFocused(container: HTMLElement, cover: HTMLElement): void {
  const active = cover.ownerDocument.activeElement
  if (
    !active ||
    active === cover.ownerDocument.body ||
    !container.contains(active) ||
    active.contains(cover) ||
    cover.contains(active)
  ) {
    return
  }
  const target = active.getBoundingClientRect()
  const bar = cover.getBoundingClientRect()
  // One bar height of slack, because the bar may still be moving into place.
  if (
    target.bottom > bar.top - bar.height &&
    target.top < bar.bottom &&
    target.right > bar.left &&
    target.left < bar.right
  ) {
    active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

/**
 * While `element` returns a bar that sits at the bottom of its scroll container,
 * keeps focus from landing under it: reserves the bar's height, and its distance
 * from the edge, as the container's bottom scroll padding, and reveals an element
 * that has focus when the bar appears or grows over it.
 */
export function useScrollEndReserve(
  element: () => HTMLElement | null | undefined,
): void {
  watch(
    element,
    (cover, _previous, onCleanup) => {
      if (!cover) return
      const container = getScrollContainer(cover)
      const update = (hasFocus: boolean): void => {
        if (hasFocus) {
          // The bar itself is in the reserved space, so the browser would
          // scroll the content each time one of its controls gets focus.
          releaseEnd(container, cover)
          return
        }
        const { bottom, position } = getComputedStyle(cover)
        // Sticky elements stop at the container's padding, not at its edge.
        const padding =
          position === 'sticky' ? getComputedStyle(container).paddingBottom : ''
        reserveEnd(
          container,
          cover,
          // `bottom` is `auto` while the bar is not positioned.
          Math.ceil(
            cover.offsetHeight +
              (parseFloat(bottom) || 0) +
              (parseFloat(padding) || 0),
          ),
        )
        revealFocused(container, cover)
      }
      const handleResize = (): void => {
        update(cover.contains(cover.ownerDocument.activeElement))
      }
      const isInCover = (target: EventTarget | null): boolean =>
        target instanceof Node && cover.contains(target)
      // The loss of focus, wherever it was, comes before the browser scrolls to
      // the next element. Chromium sends `focusin` only after that.
      const handleFocusOut = (event: FocusEvent): void => {
        if (isInCover(event.relatedTarget)) update(true)
        else if (isInCover(event.target)) update(false)
      }
      // For focus that comes from nowhere, which nothing announces earlier.
      const handleFocusIn = (): void => {
        update(true)
      }
      handleResize()
      const observer =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(handleResize)
      observer?.observe(cover, { box: 'border-box' })
      cover.addEventListener('focusin', handleFocusIn)
      const { ownerDocument } = cover
      ownerDocument.addEventListener('focusout', handleFocusOut, true)
      onCleanup(() => {
        observer?.disconnect()
        cover.removeEventListener('focusin', handleFocusIn)
        ownerDocument.removeEventListener('focusout', handleFocusOut, true)
        releaseEnd(container, cover)
      })
    },
    { flush: 'post' },
  )
}
