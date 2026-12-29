import {
  computed,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type ShallowRef,
} from 'vue'

import { revealInContainer } from './reveal-in-container'
import { trackReactiveReads } from './track-reactive-reads'
import {
  computeVirtualWindow,
  createPrefixSizeIndex,
  getOffsetForPlace,
  normalizeVirtualCount,
  type VirtualSizeIndex,
} from './virtual-window'

/** Assumed item size until the first items are measured. */
const INITIAL_SIZE = 32

/** How long a stylesheet may take before a list without a scroller warns. */
const WARNING_DELAY = 1000

/** More than it takes to mount, measure and show an item. */
const MAX_REVEAL_STEPS = 20

/** Keys are compared as in a `Map`, so `1` and `'1'` differ. */
type VirtualListKey = string | number

export interface VirtualListOptions<TKey extends VirtualListKey = string> {
  /** Stable, unique keys in display order. */
  keys: () => readonly TKey[]
  /** Nothing is mounted while this is false. */
  enabled: () => boolean
  /** Items mounted past each edge of the visible ones. 5 when omitted. */
  overscan: () => number | undefined
  /**
   * Key of the active item. It stays mounted when it is scrolled away. It may
   * belong to a neighbor of this list in the same scroll container.
   */
  active: () => TKey | undefined
  /**
   * Whether a change of `keys` answers a new question from the reader, such as
   * typed text. The list then goes to its start, or to the active item if that
   * is still there. Any other change keeps the reader's place.
   */
  isNewQuestion?: () => boolean
  /**
   * The mounted element of a key, for hosts whose active item can belong to a
   * neighbor. This list's own items by default.
   */
  getElement?: (key: TKey) => HTMLElement | null
  /**
   * Every mounted item in the scroll container, in document order, for hosts
   * that render items beside this list. This list's own items by default.
   */
  getItems?: () => readonly HTMLElement[]
  /**
   * Items mounted before the list knows its height, as on a server. None by
   * default, for lists that open later.
   */
  initialCount?: number
  /**
   * The key that takes the place of a key that went away, such as the branch
   * that closed around it. The next visible item keeps its place otherwise.
   */
  getStandIn?: (key: TKey) => TKey | undefined
  /**
   * Height of what covers the top of the scroll container, such as a sticky
   * header. The reader does not see items under it. 0 by default.
   */
  getInset?: () => number
  /** Assumed size of an item until the first ones are measured. */
  getItemSize?: () => number
  /** Every item has exactly that size, so none is measured. */
  isFixed?: boolean
  /** Development only: no ancestor scrolls, so every item stays mounted. */
  onUnscrollable?: () => void
}

/** One child to render: an item, or an empty block for items not mounted. */
export type VirtualListRow<TKey extends VirtualListKey = string> =
  | { readonly type: 'item'; readonly key: TKey; readonly index: number }
  | { readonly type: 'space'; readonly key: string; readonly size: number }

/**
 * How far to scroll so that `element` is where it should be. `top` is where it
 * starts now, and `size` the height of the viewport, both without the inset.
 */
export type VirtualListReveal = (
  element: HTMLElement,
  top: number,
  size: number,
) => number

export interface VirtualList<TKey extends VirtualListKey = string> {
  /**
   * What to render, in this order. Key each row by `type` and `key`: an item
   * then never changes its order among its siblings, so it is never moved in
   * the DOM and keeps focus.
   */
  readonly rows: ComputedRef<readonly VirtualListRow<TKey>[]>
  /** The host sets this to the element of the first row, which is a space. */
  readonly start: ShallowRef<HTMLElement | null>
  /** Position of a key in `keys`, or -1. */
  indexOf: (key: TKey) => number
  /** Distance from the first item's start to that of the item at a position. */
  offsetOf: (index: number) => number
  /** Nothing scrolls the list, so every item is mounted. */
  readonly mountsAll: Readonly<ShallowRef<boolean>>
  /** Hosts report each mounted item, and `null` before it is removed. */
  setElement: (key: TKey, element: HTMLElement | null) => void
  /**
   * Scrolls the least distance that shows an item, or as `show` does once the
   * item is mounted. `show` runs again until nothing moves anymore.
   */
  reveal: (key: TKey, show?: VirtualListReveal) => void
  /** Whether a part of a mounted item is in the viewport. */
  isInView: (key: TKey) => boolean
  /** Puts the reader's place back after a change beside this list. */
  settle: () => void
}

interface ItemPosition {
  readonly element: HTMLElement
  /** Distance from the top of the viewport, negative when clipped. */
  readonly top: number
}

/** The mounted items and where they were when the list last came to rest. */
interface Place {
  readonly before: readonly ItemPosition[]
  readonly visible: readonly ItemPosition[]
  readonly after: readonly ItemPosition[]
}

/** Without a layout, as in jsdom, nothing scrolls. */
function hasLayout(): boolean {
  return document.documentElement.clientHeight > 0
}

/**
 * The page itself does not count: a list that scrolls with it has no limit.
 * `observer` gets every element up to the scroller.
 */
function findScroller(
  element: HTMLElement,
  observer?: ResizeObserver,
): HTMLElement | null {
  for (
    let parent = element.parentElement;
    parent && parent !== document.body && hasLayout();
    parent = parent.parentElement
  ) {
    observer?.observe(parent)
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent
  }
  return null
}

/**
 * What turns a painted length in `scroller` into a layout length while a
 * transition scales the surface. `reveal-in-container.ts` explains the cases.
 * It keeps its own copy: every overlay loads that file, and few of them have a
 * long list.
 */
function getLayoutScale(scroller: HTMLElement): number {
  const { offsetHeight } = scroller
  const outer = scroller.getBoundingClientRect()
  const style = getComputedStyle(scroller)
  const height =
    style.boxSizing === 'border-box' ? parseFloat(style.height) : outer.height
  return (
    (Math.abs(height - offsetHeight) < 1 ? height : offsetHeight) /
      outer.height || 0
  )
}

/**
 * Mounts only the items near the visible ones, inside the closest scrolling
 * ancestor, following the shared contract for long lists
 * (docs/plans/shared-row-virtualization.md#shared-contract). Heights are
 * measured. The host renders `rows` and owns keys, focus and semantics.
 *
 * Several lists, and items the host renders beside them, can share one scroll
 * container. Each list corrects the scroll position from what the DOM shows,
 * so a second one finds nothing left to correct.
 */
export function useVirtualList<TKey extends VirtualListKey = string>(
  options: VirtualListOptions<TKey>,
): VirtualList<TKey> {
  const start = shallowRef<HTMLElement | null>(null)
  const elements = new Map<TKey, HTMLElement>()

  // Kept outside reactivity: `sizesVersion` announces a new measurement.
  const sizes = new Map<TKey | undefined, number>()
  let estimate: number | undefined
  const sizesVersion = shallowRef(0)

  /** Distance from this list's start to the top of the viewport. */
  const offset = shallowRef(0)
  const viewportSize = shallowRef(0)
  const mountsAll = shallowRef(false)
  /** Changes when an item reported its element or should be shown. */
  const request = shallowRef(0)

  const positions = computed(
    () => new Map(options.keys().map((key, at) => [key, at])),
  )
  const indexOf = (key: TKey): number => positions.value.get(key) ?? -1

  const getItemSize = (): number =>
    estimate ?? options.getItemSize?.() ?? INITIAL_SIZE

  function buildSizeIndex(keys: readonly TKey[]): VirtualSizeIndex {
    const itemSize = getItemSize()
    return createPrefixSizeIndex(
      keys.length,
      (at) => sizes.get(keys[at]) ?? itemSize,
    )
  }
  const sizeIndex = computed(() => {
    trackReactiveReads(sizesVersion)
    return buildSizeIndex(options.keys())
  })

  const rows = computed((): readonly VirtualListRow<TKey>[] => {
    if (!options.enabled()) return []
    const keys = options.keys()
    const index = sizeIndex.value
    const active = options.active()
    const bodyOffset = mountsAll.value ? 0 : offset.value
    const size = mountsAll.value ? index.totalSize : viewportSize.value
    // Items of a neighbor between the viewport and this list count too.
    const gap = Math.max(0, -bodyOffset - size, bodyOffset - index.totalSize)
    const initialCount = size === 0 ? options.initialCount : undefined
    const range = computeVirtualWindow({
      index,
      bodyOffset,
      viewportSize: size,
      overscan:
        initialCount ??
        normalizeVirtualCount(options.overscan(), 5, 1) -
          Math.round(gap / getItemSize()),
      pinned: active === undefined ? undefined : indexOf(active),
    })

    const result: VirtualListRow<TKey>[] = []
    let next = 0
    const addSpace = (key: string, end: number): void => {
      const size = index.offsetOf(end) - index.offsetOf(next)
      // The first one is always there, because it marks the start.
      if (size > 0 || result.length === 0) {
        result.push({ type: 'space', key, size })
      }
    }
    const addItems = (space: string, from: number, end: number): void => {
      addSpace(space, from)
      for (const [at, key] of keys.slice(from, end).entries()) {
        result.push({ type: 'item', key, index: from + at })
      }
      next = end
    }
    const { start: from, end, pinned } = range
    for (const at of pinned) if (at < from) addItems('start', at, at + 1)
    addItems(next === 0 ? 'start' : 'above', from, end)
    for (const at of pinned) if (at >= end) addItems('below', at, at + 1)
    addSpace('end', keys.length)
    return result
  })

  let scroller: HTMLElement | null = null
  let observer: ResizeObserver | undefined
  let frame: number | undefined
  let warning: ReturnType<typeof setTimeout> | undefined
  let width = 0
  /** The scroll position this list last saw or set. */
  let scrollTop = 0
  /** The scroll position before a render that only moves the window. */
  let positionBefore: number | undefined
  let place: Place | undefined
  let keysChanged = false
  /** A stand-in took the place, so only `offset` knows it. */
  let hasStandIn = false
  /** The item to show, or the start of the list when it is not there. */
  let target:
    | {
        readonly key: TKey | undefined
        readonly show?: VirtualListReveal | undefined
        /** From the first step on, the item is near the viewport. */
        steps: number
      }
    | undefined

  const getInset = (): number => options.getInset?.() ?? 0

  function getViewportSize(container: HTMLElement): number {
    return container.clientHeight - getInset()
  }

  /** Where an element starts, from the top of the viewport. */
  function topOf(element: HTMLElement, container: HTMLElement): number {
    const painted =
      element.getBoundingClientRect().top -
      container.getBoundingClientRect().top
    return (
      painted * getLayoutScale(container) - container.clientTop - getInset()
    )
  }

  function readOffset(container: HTMLElement): number {
    return start.value ? -topOf(start.value, container) : 0
  }

  function getElement(key: TKey): HTMLElement | null {
    return options.getElement
      ? options.getElement(key)
      : (elements.get(key) ?? null)
  }

  function getItems(): readonly HTMLElement[] {
    return (
      options.getItems?.() ??
      rows.value.flatMap(({ type, key }) =>
        type === 'item' ? (elements.get(key) ?? []) : [],
      )
    )
  }

  /** `rest` is how far the items are from where they should be. */
  function readPlace(container: HTMLElement, rest = 0): Place {
    const place = {
      before: [] as ItemPosition[],
      visible: [] as ItemPosition[],
      after: [] as ItemPosition[],
    }
    for (const element of getItems()) {
      const item = { element, top: topOf(element, container) - rest }
      // An item with less than half a pixel left has been scrolled away.
      const side =
        item.top + element.offsetHeight <= 0.5
          ? 'before'
          : item.top < getViewportSize(container)
            ? 'visible'
            : 'after'
      place[side].push(item)
    }
    return place
  }

  /** How far to scroll so that the reader finds their place again. */
  function getCorrection(container: HTMLElement, from: Place): number {
    const isMounted = ({ element }: ItemPosition): boolean =>
      element.isConnected
    if (hasStandIn) return offset.value - readOffset(container)
    if (from.visible.length === 0) return 0
    const survivor = from.visible.find(isMounted)
    if (survivor) {
      const { element, top } = survivor
      // 1px stays visible of an item that is now shorter than its clipped part.
      return topOf(element, container) - Math.max(top, 1 - element.offsetHeight)
    }
    // `offset` already names the next item of this list that is left.
    if (keysChanged) return offset.value - readOffset(container)
    const neighbor =
      from.after.find(isMounted) ?? [...from.before].reverse().find(isMounted)
    return neighbor ? topOf(neighbor.element, container) : -container.scrollTop
  }

  /** Records the mounted items' sizes. Returns whether one is new. */
  function measure(container: HTMLElement): boolean {
    if (options.isFixed) {
      const previous = estimate
      estimate = options.getItemSize?.()
      return estimate !== previous
    }
    const scale = getLayoutScale(container)
    let changed = false
    let total = 0
    for (const [key, element] of elements) {
      const size = element.getBoundingClientRect().height * scale
      total += size
      if (size > 0 && Math.abs((sizes.get(key) ?? 0) - size) > 0.05) {
        sizes.set(key, size)
        changed = true
      }
    }
    // Kept from then on: a moving estimate would move the scrollbar too.
    if (total > 0) estimate ??= total / elements.size
    return changed
  }

  /** Whether the browser moved the scroll position because the content shrank. */
  function isClamped(container: HTMLElement): boolean {
    const top = container.scrollTop
    return (
      top < scrollTop &&
      top >= container.scrollHeight - container.clientHeight - 1
    )
  }

  /**
   * One step towards a stable list. A step that changes what is mounted ends
   * there, and the next one follows after that render, before the next paint.
   */
  function update(): void {
    const container = scroller
    // While it is hidden, everything measures 0. The place counts again later.
    // Its height is 0 without any item too.
    if (!container?.clientWidth || !start.value) return
    // New items report their elements right after the render, one step later.
    if (
      rows.value.some(({ type, key }) => type === 'item' && !elements.has(key))
    )
      return
    viewportSize.value = getViewportSize(container)
    // Something else scrolled, and its event has not arrived yet.
    if (container.scrollTop !== scrollTop && !isClamped(container)) {
      place = undefined
    }
    place ??= readPlace(container)

    const keys = options.keys()
    const previous = sizeIndex.value
    if (container.clientWidth !== width) {
      // Items wrap differently now, including those that are not mounted.
      width = container.clientWidth
      sizes.clear()
      estimate = undefined
    }
    if (measure(container)) {
      sizesVersion.value += 1
      offset.value =
        getOffsetForPlace(
          {
            keys,
            index: previous,
            bodyOffset: offset.value,
            viewportSize: viewportSize.value,
          },
          indexOf,
          sizeIndex.value,
        ) ?? 0
      return
    }

    if (target) {
      const element =
        target.key === undefined ? undefined : getElement(target.key)
      const at = target.key === undefined ? -1 : indexOf(target.key)
      if (element) {
        // Measuring the rows around it can have moved it since the last step.
        if (target.steps > 0) {
          container.scrollTop += offset.value - readOffset(container)
        }
        if (target.show) {
          container.scrollTop += target.show(
            element,
            topOf(element, container),
            viewportSize.value,
          )
        } else revealInContainer(element, container, 'nearest')
      } else if (at < 0) {
        container.scrollTop = 0
      } else {
        // Right outside the closer edge, where it mounts. The next step then
        // has its element and shows it from there.
        const index = sizeIndex.value
        container.scrollTop +=
          (index.offsetOf(at) < offset.value
            ? index.offsetOf(at + 1)
            : index.offsetOf(at) - viewportSize.value) - offset.value
      }
    } else {
      const correction = getCorrection(container, place)
      // Engines snap the position to whole pixels, so less can't be corrected.
      if (Math.abs(correction) > 0.5) container.scrollTop += correction
    }
    scrollTop = container.scrollTop
    const nextOffset = readOffset(container)
    if (Math.abs(nextOffset - offset.value) > 0.05) {
      offset.value = nextOffset
      if (!target) return
      target.steps += 1
      // The steps run before the next paint, so they must come to an end.
      if (target.steps < MAX_REVEAL_STEPS) {
        place = undefined
        return
      }
    }
    // Engines snap to whole pixels. What is left must not add up over changes.
    const rest = target ? 0 : getCorrection(container, place)
    target = undefined
    keysChanged = hasStandIn = false
    place = readPlace(container, Math.abs(rest) < 1 ? rest : 0)
  }

  function updateInFrame(): void {
    frame ??= requestAnimationFrame(() => {
      frame = undefined
      // A stylesheet that applies late can make an ancestor scroll, or one
      // that is closer than the first. A scroller is never given up for one
      // further away, because it may only stop scrolling for a transition.
      const next = start.value && findScroller(start.value)
      if (
        start.value &&
        next &&
        next !== scroller &&
        (!scroller || scroller.contains(next))
      ) {
        detach()
        attach(start.value)
      }
      update()
    })
  }

  function settle(): void {
    if (!scroller) return
    // In a container query, WebKit does a layout in the middle of the style
    // update after a render. It leaves out the new items and cuts the scroll
    // position to what is left.
    if (positionBefore !== undefined && scroller.scrollTop !== positionBefore) {
      scroller.scrollTop = positionBefore
    }
    positionBefore = undefined
    // A popup that fits its height to the window measures itself without a
    // limit first and scrolls back at the end. That is over by the next frame.
    if (getViewportSize(scroller) !== viewportSize.value) {
      updateInFrame()
    } else {
      update()
    }
  }

  function onScroll(): void {
    if (!scroller) return
    if (isClamped(scroller)) {
      updateInFrame()
      return
    }
    scrollTop = scroller.scrollTop
    const nextOffset = readOffset(scroller)
    // Nothing to do for the event of a position that `update` set.
    if (Math.abs(nextOffset - offset.value) <= 0.05) return
    offset.value = nextOffset
    // Before the render: items that are mounted above can have another size
    // than assumed, and would push the visible ones away.
    place = readPlace(scroller)
  }

  function detach(): void {
    if (scroller) {
      scroller.removeEventListener('scroll', onScroll)
      scroller.style.overflowAnchor = ''
    }
    scroller = null
    observer?.disconnect()
    cancelAnimationFrame(frame ?? 0)
    clearTimeout(warning)
    observer = frame = place = positionBefore = undefined
    keysChanged = hasStandIn = false
    // Reopened lists measure again: their content or font may have changed.
    sizes.clear()
    estimate = undefined
    offset.value = 0
    viewportSize.value = 0
    mountsAll.value = false
  }

  function attach(element: HTMLElement): void {
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(updateInFrame)
    }
    scroller = findScroller(element, observer)
    if (!scroller) {
      // Tests of an app, where nothing scrolls, should still find every item.
      mountsAll.value = true
      if (process.env.NODE_ENV !== 'production' && hasLayout()) {
        warning = setTimeout(() => options.onUnscrollable?.(), WARNING_DELAY)
      }
      return
    }
    // The place is kept here, by item. The browser must not correct it again.
    scroller.style.overflowAnchor = 'none'
    scroller.addEventListener('scroll', onScroll, { passive: true })
    for (const item of elements.values()) observer?.observe(item)
    scrollTop = scroller.scrollTop
    offset.value = readOffset(scroller)
    updateInFrame()
  }

  watch(
    start,
    (element) => {
      detach()
      if (element) attach(element)
      else target = undefined
    },
    { flush: 'post' },
  )
  onBeforeUnmount(detach)

  // Before the render, so that the items at the reader's place are mounted.
  watch(options.keys, (_keys, previousKeys) => {
    const isNewQuestion = options.isNewQuestion?.()
    if (!scroller) return
    if (isNewQuestion) {
      target = { key: options.active(), steps: 0 }
      scroller.scrollTop = 0
      offset.value = readOffset(scroller)
      return
    }
    keysChanged = true
    hasStandIn = false
    const next = getOffsetForPlace(
      {
        keys: previousKeys,
        index: buildSizeIndex(previousKeys),
        bodyOffset: offset.value,
        viewportSize: viewportSize.value,
      },
      (key) => {
        const at = indexOf(key)
        const standIn = at < 0 ? options.getStandIn?.(key) : undefined
        if (standIn === undefined) return at
        hasStandIn = true
        return indexOf(standIn)
      },
      sizeIndex.value,
    )
    // Nothing of this list survived. A neighbor's item or the start is next.
    if (next === undefined) keysChanged = hasStandIn = false
    offset.value = next ?? 0
  })
  // With new keys, an app may scroll in the same update, for example to the top.
  watch(rows, () => {
    positionBefore = keysChanged ? undefined : scroller?.scrollTop
  })
  watch([rows, request], settle, { flush: 'post' })

  return {
    rows,
    start,
    mountsAll,
    indexOf,
    offsetOf: (index) => sizeIndex.value.offsetOf(index),
    setElement(key, element) {
      const previous = elements.get(key)
      if (previous) observer?.unobserve(previous)
      if (element) {
        elements.set(key, element)
        if (scroller) observer?.observe(element)
        request.value += 1
      } else {
        elements.delete(key)
      }
    },
    reveal(key, show) {
      target = { key, show, steps: 0 }
      request.value += 1
    },
    isInView(key) {
      const element = elements.get(key)
      if (!element || !scroller) return false
      const top = topOf(element, scroller)
      return top + element.offsetHeight > 0.5 && top < getViewportSize(scroller)
    },
    settle,
  }
}
