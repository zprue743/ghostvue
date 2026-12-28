import {
  boardPosition,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  type BoardCard,
  type BoardCardEntry,
  type BoardCardId,
  type BoardColumn,
  type BoardColumnId,
  type BoardIndex,
  type BoardLane,
  type BoardLaneId,
  type BoardMoveRequest,
} from '@ghostvue/core/board'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

import {
  pickLane,
  resolveDropTarget,
  sameDropTarget,
  visibleBox,
  type BoardDragBox,
  type BoardDropTarget,
} from './board-drag'
import { findLane, moveRequest, sameCell } from './board-model'
import type { BoardMessages, BoardMoveNotice } from './ghost-board'
import {
  startPointerDragSession,
  type PointerDragSession,
} from './pointer-drag-session'

/*
 * Pointer and touch dragging of GhostBoard cards
 * (docs/components/board-spec.md, "Pointer drag amendment"). The shared
 * session (pointer-drag-session.ts) owns the press, thresholds, capture on
 * the region, cancellation and the auto-scroll step. This module owns what
 * gives a drag its meaning on the board: which presses are drag targets,
 * the drop target, the preview offset, indicators, the move notice, the
 * record rules and the release, which ends in the same request as Move to….
 * The board never reorders records or DOM during a drag.
 */

/**
 * Elements inside a card whose press keeps its own behavior (spec PD2):
 * links, buttons (including Move to…), form controls, `summary`, editable
 * and focusable content. The card itself has `tabindex="-1"` and is checked
 * separately.
 */
const INTERACTIVE =
  'a[href],button,input,select,textarea,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]'

/*
 * Behavioral inline styles of a movable card (spec "Touch"): scrolling
 * stays available before activation, and a long press selects no text and
 * opens no callout. Not theming hooks. They depend on props alone, so the
 * server renders the same styles.
 */
const DRAG_STYLE: Readonly<Record<string, string>> = {
  'touch-action': 'pan-x pan-y',
  'user-select': 'none',
  '-webkit-user-select': 'none',
  '-webkit-touch-callout': 'none',
}

const DRAG_X = '--ghost-board-drag-x'
const DRAG_Y = '--ghost-board-drag-y'

interface BoardDragState {
  readonly cardId: BoardCardId
  /** The card's place at the press; another column or lane later cancels. */
  readonly from: BoardCardEntry
  readonly pointerType: string
  readonly pointerId: number
  readonly phase: 'pending' | 'active'
}

export interface BoardDragOptions<TCard extends BoardCard> {
  pointerDrag: () => boolean
  index: ComputedRef<BoardIndex<TCard>>
  isMovable: (card: BoardCard) => boolean
  /** Whether the card is not rendered, because its column is collapsed. */
  isHidden: (id: BoardCardId) => boolean
  /** Changes when a column collapses or expands. */
  collapsedPlaces: Readonly<Ref<string>>
  /** A request or the dialog stops a card from being a drag target. */
  blocked: (id: BoardCardId) => boolean
  describeMove: () =>
    | ((request: BoardMoveRequest, card: TCard) => BoardMoveNotice | undefined)
    | undefined
  messages: ComputedRef<BoardMessages>
  root: Readonly<Ref<HTMLElement | null>>
  region: Readonly<Ref<HTMLElement | null>>
  cardElement: (id: BoardCardId) => HTMLElement | null
  moveButton: (card: HTMLElement | null) => HTMLElement | null
  /** Whether a `moveTransition` reorder is running on the card element. */
  animating: (card: HTMLElement) => boolean
  announce: (message: string) => void
  isDisposed: () => boolean
  request: (
    entry: BoardCardEntry<TCard>,
    request: BoardMoveRequest,
    toColumn: BoardColumn,
    toLane: BoardLane | undefined,
    notice: string | undefined,
  ) => void
}

/**
 * The lane that a column element is in, `undefined` without lanes. A column is
 * a child of its lane, so a board nested in another board's lane is not misread.
 */
export function laneIdOf(column: HTMLElement): BoardLaneId | undefined {
  const parent = column.parentElement
  return parent?.dataset['part'] === 'lane'
    ? parent.dataset['laneId']
    : undefined
}

const activeDocument = () => (typeof document === 'undefined' ? null : document)

const rectBox = (rect: DOMRect): BoardDragBox => ({
  left: rect.left,
  right: rect.right,
  top: rect.top,
  bottom: rect.bottom,
})

export function useBoardDrag<TCard extends BoardCard>(
  options: BoardDragOptions<TCard>,
) {
  const { index, messages } = options
  const drag = shallowRef<BoardDragState | null>(null)
  const target = shallowRef<BoardDropTarget | null>(null)
  const active = computed(() => drag.value?.phase === 'active')

  let session: PointerDragSession | null = null
  let title = ''
  let pointerX = 0
  let pointerY = 0
  let pressX = 0
  let pressY = 0
  // The region's box and scroll at the press: the card's own layout shift
  // since then (any scroll, page or ancestor too) is taken out of the offset.
  let pressRect = { left: 0, top: 0 }
  let pressScroll = { left: 0, top: 0 }
  // The card's layout position in the region's content at the press, so a
  // reorder or insertion above it in live records is taken out too.
  let pressLayout = { left: 0, top: 0 }
  let dragged: HTMLElement | null = null
  let scrollFrame = 0
  let suppressClick = false

  /** A drag target: spec "Drag targets", "Which cards". */
  function isTarget(card: BoardCard): boolean {
    return (
      options.pointerDrag() &&
      options.isMovable(card) &&
      !options.blocked(card.id)
    )
  }

  /** Behavioral styles: on every movable card while `pointerDrag` is on. */
  function cardStyle(card: BoardCard): Record<string, string> | undefined {
    return options.pointerDrag() && options.isMovable(card)
      ? DRAG_STYLE
      : undefined
  }

  // ---- Measuring ---------------------------------------------------------------------

  function zone(): BoardDragBox | null {
    const region = options.region.value
    const view = region?.ownerDocument.defaultView
    if (!region || !view) return null
    return visibleBox(
      rectBox(region.getBoundingClientRect()),
      { left: region.clientLeft, top: region.clientTop },
      { width: region.clientWidth, height: region.clientHeight },
      { width: view.innerWidth, height: view.innerHeight },
    )
  }

  /*
   * The region's scroll limits without the preview. A translated card
   * extends the region's scrollable overflow, so near an edge the limit
   * would move with the card and auto-scroll would never stop. Measured at
   * activation and after every DOM update, with the offset removed.
   */
  let limits = { x: 0, y: 0, rtl: false }

  function measureLimits(): void {
    const region = options.region.value
    if (!region) return
    if (dragged) {
      dragged.style.removeProperty(DRAG_X)
      dragged.style.removeProperty(DRAG_Y)
    }
    limits = {
      x: region.scrollWidth - region.clientWidth,
      y: region.scrollHeight - region.clientHeight,
      rtl: getComputedStyle(region).direction === 'rtl',
    }
  }

  /*
   * The auto-scroll zone: the visible box, read every frame (spec "Edge
   * auto-scroll"), with the edge at a reached content limit dropped, so the
   * step toward it stops there.
   */
  function autoScrollZone(): BoardDragBox | null {
    const box = zone()
    const region = options.region.value
    if (!box || !region) return box
    const atEndX = limits.rtl
      ? region.scrollLeft <= -limits.x
      : region.scrollLeft >= limits.x
    return {
      left: atEndX && limits.rtl ? -Infinity : box.left,
      right: atEndX && !limits.rtl ? Infinity : box.right,
      top: box.top,
      bottom: region.scrollTop >= limits.y ? Infinity : box.bottom,
    }
  }

  /* The parts below `parent` that `selector` names, by the ID they carry. */
  function elementsById(
    parent: HTMLElement | null | undefined,
    selector: string,
    key: string,
  ): Map<string, HTMLElement> {
    const map = new Map<string, HTMLElement>()
    for (const element of parent?.querySelectorAll<HTMLElement>(
      `:scope > ${selector}`,
    ) ?? []) {
      const id = element.dataset[key]
      if (id !== undefined) map.set(id, element)
    }
    return map
  }

  function resolveAt(
    state: BoardDragState,
    x: number,
    y: number,
  ): BoardDropTarget | null {
    const idx = index.value
    const region = options.region.value
    const lanes = elementsById(region, '[data-part="lane"]', 'laneId')
    // The pointer gives the lane first, then the column in that lane.
    const laneId = idx.lanes
      ? pickLane(
          y,
          Array.from(lanes, ([id, element]) => ({
            id,
            box: rectBox(element.getBoundingClientRect()),
          })),
        )
      : undefined
    const columns = elementsById(
      laneId === undefined ? region : lanes.get(laneId),
      '[data-part="column"]',
      'columnId',
    )
    let cards = new Map<BoardCardId, HTMLElement>()
    let cardsOf: BoardColumnId | undefined
    const cardsIn = (columnId: BoardColumnId) => {
      if (cardsOf !== columnId) {
        cards = elementsById(
          columns.get(columnId),
          '[data-part="cards"] > [data-part="card"]',
          'cardId',
        )
        cardsOf = columnId
      }
      return cards
    }
    return resolveDropTarget(idx, {
      x,
      y,
      zone: zone(),
      laneId,
      columns: idx.columns.map((column) => {
        const element = columns.get(column.id)
        return {
          id: column.id,
          box: element ? rectBox(element.getBoundingClientRect()) : null,
        }
      }),
      draggedId: state.cardId,
      cardBox: (id) => {
        const columnId = idx.entryById.get(id)?.column.id
        const element =
          columnId === undefined ? undefined : cardsIn(columnId).get(id)
        return element ? rectBox(element.getBoundingClientRect()) : null
      },
      ordered: (columnId) => {
        for (const element of cardsIn(columnId).values()) {
          if (options.animating(element)) return false
        }
        return true
      },
    })
  }

  function draggedElement(state: BoardDragState): HTMLElement | null {
    if (dragged?.isConnected !== true) {
      dragged = options.cardElement(state.cardId)
    }
    return dragged
  }

  /*
   * An element's layout position from the offsetParent chain. Unlike a
   * client box it ignores transforms and `translate`, so neither the
   * preview offset nor a running `moveTransition` animation shifts it.
   */
  function layoutPosition(element: HTMLElement): { left: number; top: number } {
    let left = 0
    let top = 0
    for (
      let node: Element | null = element;
      node instanceof HTMLElement;
      node = node.offsetParent
    ) {
      left += node.offsetLeft
      top += node.offsetTop
    }
    return { left, top }
  }

  /* The card's layout position relative to the region's, scroll excluded. */
  function cardLayout(
    card: HTMLElement,
    region: HTMLElement,
  ): { left: number; top: number } {
    const own = layoutPosition(card)
    const base = layoutPosition(region)
    return { left: own.left - base.left, top: own.top - base.top }
  }

  /*
   * Preview offset and drop target from the latest pointer position, the
   * region's scroll and its box. Runs on pointer frames, on every scroll and
   * after every DOM update while the drag is active.
   */
  function update(): void {
    const state = drag.value
    const region = options.region.value
    if (state?.phase !== 'active' || !region) return
    const rect = region.getBoundingClientRect()
    const card = draggedElement(state)
    if (card) {
      // Pointer movement minus the card's own displacement since the press:
      // the region's box (page and ancestor scroll), its scroll, and the
      // card's layout position in it (live records moved it in its column).
      const layout = cardLayout(card, region)
      const x =
        pointerX -
        pressX -
        (rect.left - pressRect.left) +
        (region.scrollLeft - pressScroll.left) -
        (layout.left - pressLayout.left)
      const y =
        pointerY -
        pressY -
        (rect.top - pressRect.top) +
        (region.scrollTop - pressScroll.top) -
        (layout.top - pressLayout.top)
      card.style.setProperty(DRAG_X, `${String(x)}px`)
      card.style.setProperty(DRAG_Y, `${String(y)}px`)
    }
    const next = resolveAt(state, pointerX, pointerY)
    if (!sameDropTarget(next, target.value)) target.value = next
  }

  // ---- Lifecycle ----------------------------------------------------------------------

  /*
   * Page and ancestor scrolling are followed by the board itself (spec
   * "Edge auto-scroll", N2). One capturing listener on the window hears the
   * document and every ancestor scroll container; it exists only while a
   * drag is active.
   */
  function onWindowScroll(): void {
    const view = activeDocument()?.defaultView
    if (scrollFrame !== 0 || !view) return
    scrollFrame = view.requestAnimationFrame(() => {
      scrollFrame = 0
      update()
    })
  }

  const scrollOptions = { capture: true, passive: true } as const

  /** Removes the preview, indicators and the scroll listener in one update. */
  function clear(): void {
    const state = drag.value
    const view = activeDocument()?.defaultView
    if (state?.phase === 'active') {
      view?.removeEventListener('scroll', onWindowScroll, scrollOptions)
    }
    if (scrollFrame !== 0) view?.cancelAnimationFrame(scrollFrame)
    scrollFrame = 0
    if (dragged) {
      dragged.style.removeProperty(DRAG_X)
      dragged.style.removeProperty(DRAG_Y)
    }
    dragged = null
    drag.value = null
    target.value = null
  }

  /** Silent cancellation in any phase (spec "Cancellation and interruption"). */
  function cancel(): void {
    session?.dispose()
    session = null
    const state = drag.value
    if (!state) return
    // A drag canceled while the pointer is still down (by `openMove`, the
    // records or `pointerDrag`) ends at a later release: its click is
    // suppressed too. The session is gone, so the board waits for it.
    if (state.phase === 'active') awaitRelease(state.pointerId)
    clear()
  }

  let releaseCleanup: (() => void) | undefined

  /*
   * Suppresses the click of the matching pointer's next release. A new
   * press of that pointer (its release was lost, or the cancellation came
   * after it, as on blur) ends the wait, so a later real click is kept.
   */
  function awaitRelease(pointerId: number): void {
    const view = activeDocument()?.defaultView
    if (!view) return
    releaseCleanup?.()
    const onEnd = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      releaseCleanup?.()
      if (event.type === 'pointerup') suppressNextClick()
    }
    view.addEventListener('pointerup', onEnd, true)
    view.addEventListener('pointercancel', onEnd, true)
    view.addEventListener('pointerdown', onEnd, true)
    releaseCleanup = () => {
      view.removeEventListener('pointerup', onEnd, true)
      view.removeEventListener('pointercancel', onEnd, true)
      view.removeEventListener('pointerdown', onEnd, true)
      releaseCleanup = undefined
    }
  }

  function suppressNextClick(): void {
    suppressClick = true
    // The click, if any, is dispatched with the release; a later one is real.
    setTimeout(() => {
      suppressClick = false
    }, 0)
  }

  function onPointerDown(event: PointerEvent): void {
    if (!options.pointerDrag() || options.isDisposed()) return
    if (event.button !== 0 || !event.isPrimary || event.defaultPrevented) return
    // A press on another card while a drag is active is ignored.
    if (drag.value?.phase === 'active') return
    const root = options.root.value
    const region = options.region.value
    const pressed = event.target
    if (!root || !region || !(pressed instanceof Element)) return
    const card = pressed.closest<HTMLElement>(
      '[data-part="card"][data-card-id]',
    )
    if (card?.closest('[data-ghost-board]') !== root) return
    const interactive = pressed.closest(INTERACTIVE)
    if (interactive && interactive !== card && card.contains(interactive)) {
      return
    }
    const id = card.dataset['cardId']
    const entry = id === undefined ? undefined : index.value.entryById.get(id)
    if (!entry || !isTarget(entry.card)) return
    // A pending press whose release never arrived is replaced.
    cancel()
    releaseCleanup?.()
    // Mouse and pen: no text selection, native drag or focus on press.
    // Touch keeps its default so a swipe still scrolls.
    if (event.pointerType !== 'touch') event.preventDefault()
    const state: BoardDragState = {
      cardId: entry.card.id,
      from: entry,
      pointerType: event.pointerType,
      pointerId: event.pointerId,
      phase: 'pending',
    }
    title = entry.card.title
    pressX = pointerX = event.clientX
    pressY = pointerY = event.clientY
    const rect = region.getBoundingClientRect()
    pressRect = { left: rect.left, top: rect.top }
    pressScroll = { left: region.scrollLeft, top: region.scrollTop }
    pressLayout = cardLayout(card, region)
    drag.value = state
    session = startPointerDragSession({
      event,
      container: region,
      axis: 'both',
      canActivate: () => {
        const current = index.value.entryById.get(state.cardId)
        return (
          drag.value === state &&
          current !== undefined &&
          sameCell(current, state.from) &&
          isTarget(current.card)
        )
      },
      readZone: autoScrollZone,
      onActivate: () => {
        const active: BoardDragState = { ...state, phase: 'active' }
        drag.value = active
        activeDocument()?.defaultView?.addEventListener(
          'scroll',
          onWindowScroll,
          scrollOptions,
        )
        measureLimits()
        // PD7: focus the dragged card's Move to… button, without scrolling:
        // the card is under the pointer.
        const button = options.moveButton(draggedElement(active))
        if (button && activeDocument()?.activeElement !== button) {
          button.focus({ preventScroll: true })
        }
        update()
      },
      onMove: (point) => {
        pointerX = point.clientX
        pointerY = point.clientY
        update()
      },
      onFinish: (result) => {
        session = null
        const current = drag.value
        if (!current) return
        if (result.type === 'click') {
          clear()
          // Less movement than the threshold is a click: it focuses the card
          // element, which the prevented mouse press did not.
          const element = options.cardElement(current.cardId)
          if (element && activeDocument()?.activeElement !== element) {
            element.focus({ preventScroll: true })
          }
          return
        }
        if (current.phase === 'active') {
          // A release now carries its click; a cancellation (Escape with the
          // button still held) leaves the release, and its click, for later.
          if (result.type === 'release') suppressNextClick()
          else awaitRelease(current.pointerId)
        }
        let released: BoardDropTarget | null = null
        if (result.type === 'release' && current.phase === 'active') {
          pointerX = result.point.clientX
          pointerY = result.point.clientY
          released = resolveAt(current, pointerX, pointerY)
        }
        clear()
        if (result.type !== 'release' || current.phase !== 'active') return
        // Wait for a pending update to reach the props, then check the
        // records current now (spec "Re-check at release").
        void nextTick(() => {
          release(current, released)
        })
      },
    })
  }

  function release(
    state: BoardDragState,
    released: BoardDropTarget | null,
  ): void {
    if (options.isDisposed()) return
    const idx = index.value
    if (endStale(state, idx, true)) return
    const entry = idx.entryById.get(state.cardId)
    if (!entry || !released || options.blocked(state.cardId)) return
    const { columnId, laneId, placement } = released
    const toColumn = idx.columnById.get(columnId)
    // A target column, lane or anchor that left requests nothing, silently.
    if (
      !toColumn ||
      !isValidBoardPlacement(idx, state.cardId, columnId, placement, laneId) ||
      isUnchangedBoardMove(idx, state.cardId, columnId, placement, laneId)
    ) {
      return
    }
    const request = moveRequest(entry, columnId, laneId, placement)
    const notice = options.describeMove()?.(request, entry.card)
    options.request(
      entry,
      request,
      toColumn,
      findLane(idx, laneId),
      notice?.message,
    )
  }

  /**
   * The record rules (spec "Source data changes"): a card that is no longer
   * rendered, changed column or lane by another cause, or can no longer move ends
   * the drag. Only an active drag is announced. Returns whether it ended.
   * Used on every update and again at release, because an app can change
   * records in its own `pointerup` handler before an update renders.
   */
  function endStale(
    state: BoardDragState,
    idx: BoardIndex<TCard>,
    released: boolean,
  ): boolean {
    const active = state.phase === 'active'
    const text = messages.value
    const entry = idx.entryById.get(state.cardId)
    if (!entry) {
      // Focus recovery follows the board's focus continuity rules.
      cancel()
      if (active) {
        options.announce(text.noLongerShown(title))
        options.announce(text.moveCanceled)
      }
      return true
    }
    if (!sameCell(entry, state.from)) {
      cancel()
      const position = boardPosition(idx, state.cardId)
      if (active && position) {
        options.announce(text.movedElsewhere(entry.card, position))
        options.announce(text.moveCanceled)
      }
      return true
    }
    if (options.isHidden(state.cardId)) {
      // Silent: the toggle, which gets focus, says what happened.
      cancel()
      return true
    }
    if (!options.pointerDrag() || !options.isMovable(entry.card)) {
      const notMovable = !options.isMovable(entry.card)
      const card = options.cardElement(state.cardId)
      const focused = activeDocument()?.activeElement
      // After a release the button may already be gone, leaving focus on
      // the body; it was on the button since activation.
      const hadFocus =
        (card !== null && focused === options.moveButton(card)) ||
        (released && (!focused || focused === activeDocument()?.body))
      cancel()
      if (!notMovable) return true
      if (active) options.announce(text.noLongerMovable(entry.card.title))
      if (hadFocus) {
        void nextTick(() => {
          const element = options.cardElement(state.cardId)
          if (
            element &&
            !element.contains(activeDocument()?.activeElement ?? null)
          ) {
            element.focus({ preventScroll: true })
          }
        })
      }
      return true
    }
    title = entry.card.title
    return false
  }

  /*
   * `indexBoard` reads only IDs and `columnId`, so the dragged card's
   * `movable`, changed in place, is tracked on its own.
   */
  const draggedMovable = computed(() => {
    const state = drag.value
    const card = state
      ? index.value.entryById.get(state.cardId)?.card
      : undefined
    return card ? options.isMovable(card) : undefined
  })

  watch(
    [index, draggedMovable, options.collapsedPlaces, options.pointerDrag],
    ([idx]) => {
      const state = drag.value
      if (!state) return
      if (!options.pointerDrag()) {
        cancel()
        return
      }
      endStale(state, idx, false)
    },
  )

  // The target is resolved again after every DOM update during a drag.
  watch(
    [index, options.collapsedPlaces],
    () => {
      if (!active.value) return
      measureLimits()
      update()
    },
    { flush: 'post' },
  )

  // ---- Indicators and notice ----------------------------------------------------------

  /** The move notice for the current target (spec "Move notice during a drag"). */
  const dropNotice = computed<BoardMoveNotice | undefined>(() => {
    const state = drag.value
    const current = target.value
    const describe = options.describeMove()
    if (state?.phase !== 'active' || !current || !describe) return undefined
    const entry = index.value.entryById.get(state.cardId)
    if (!entry) return undefined
    return describe(
      moveRequest(entry, current.columnId, current.laneId, current.placement),
      entry.card,
    )
  })

  function isDragged(id: BoardCardId): boolean {
    return active.value && drag.value?.cardId === id
  }

  // ---- Listeners ------------------------------------------------------------------------

  /* A long press opens no callout or context menu. */
  function onContextMenu(event: Event): void {
    if (drag.value?.pointerType === 'touch') event.preventDefault()
  }

  /*
   * Bound on every movable card so the browser does not treat touch over
   * it as passive scrolling; it blocks scrolling only while a drag is
   * active.
   */
  function onCardTouchMove(event: TouchEvent): void {
    if (active.value && event.cancelable) event.preventDefault()
  }

  /* The click dispatched with the release of an active drag never activates. */
  function onClickCapture(event: MouseEvent): void {
    if (!suppressClick) return
    suppressClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  onBeforeUnmount(() => {
    cancel()
    releaseCleanup?.()
  })

  return {
    active,
    target,
    dropNotice,
    isDragged,
    cardStyle,
    cancel,
    onPointerDown,
    onContextMenu,
    onCardTouchMove,
    onClickCapture,
  }
}
