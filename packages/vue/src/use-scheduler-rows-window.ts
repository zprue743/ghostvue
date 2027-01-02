import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type Ref,
} from 'vue'

import { rowBlocks, type PlacedEvent, type RowBand } from './scheduler-rows'
import type { RowModel, SchedulerRowsState } from './scheduler-rows-state'
import { resolveTextDirection } from './text-direction'
import { createPrefixSizeIndex, getOffsetForPlace } from './virtual-window'

/*
 * Which rows and which part of the time GhostSchedulerRows mounts (docs/plans/
 * shared-row-virtualization.md#shared-contract). The height of a row is its
 * number of lanes times the height of one, so only a lane and a heading are
 * measured, and a stylesheet places everything by itself.
 */

/** Rows in the server's HTML and the first client render. */
const INITIAL_ROWS = 20

/** Scrolling and zoom have come to rest after this long. */
const REST_DELAY = 150

/** After a scroll, this many frames go by until all rows are complete. */
const SLICES = 8

/** Keeps the edge of an event clear of the edge of the view. */
const REVEAL_GAP = 8

const MINUTES_PER_DAY = 1440

export interface RowsWindowOptions {
  state: SchedulerRowsState
  /** What covers the top of the rows. */
  header: Readonly<Ref<HTMLElement | null>>
  /** As wide as the range, with the headings as its padding. */
  content: Readonly<Ref<HTMLElement | null>>
  /** One as high as a row without lanes, and one as high as a row with one. */
  probes: Readonly<Ref<HTMLElement | null>>
  /** The index of the rows that stay mounted, such as the one with the focus. */
  pinned: () => readonly number[]
  /** Scrolling and zoom have come to rest. */
  onRest: () => void
}

/** Without a layout, as in jsdom, nothing scrolls. */
const hasLayout = () => document.documentElement.clientHeight > 0

export function useSchedulerRowsWindow(options: RowsWindowOptions) {
  const { state } = options
  const { axis, models, rowById, sizes, surface, timeline } = state

  /** The visible part of the rows in pixels. Nothing before it is measured. */
  const view = shallowRef<{ readonly top: number; readonly height: number }>()
  /** The same of the time. */
  const width = shallowRef(0)
  /** Nothing scrolls, so nothing is left out. */
  const mountsAll = shallowRef(false)

  const index = computed(() => {
    const { lane, head } = sizes.value
    return createPrefixSizeIndex(
      models.value.length,
      (at) => head + (models.value[at]?.lanes ?? 1) * lane,
    )
  })

  // ---- What is mounted ---------------------------------------------------------------

  /*
   * As much as half a screen around the view. In small steps, so that no single
   * frame of a scroll has to mount much.
   */
  const shownRows = computed<{ start: number; end: number }>((last) => {
    const { length } = models.value
    let start = 0
    let end = mountsAll.value ? length : INITIAL_ROWS
    if (view.value && !mountsAll.value) {
      const { top, height } = view.value
      start = Math.max(0, index.value.indexAt(top - height / 2))
      end = index.value.indexAt(top + height * 1.5) + 1
    }
    return last?.start === start && last.end === end ? last : { start, end }
  })
  const pinned = computed(options.pinned)
  const isMounted = ({ index: at }: RowModel) =>
    (at >= shownRows.value.start && at < shownRows.value.end) ||
    pinned.value.includes(at)

  /** The time in view, in days. */
  const visibleTime = () =>
    mountsAll.value
      ? { from: 0, to: timeline.value.length }
      : axis.visible.value

  /** The part of the time whose events are mounted, in minutes. */
  const shownTime = computed<RowBand>((last) => {
    let { from, to } = visibleTime()
    if (view.value && !mountsAll.value && to > from) {
      // Of a whole screen, also at the end of the range.
      const half = Math.max(1, width.value / axis.zoom.value) / 2
      const step = half / 16
      from = Math.floor(from / step) * step - half
      to = Math.ceil(to / step) * step + half
    }
    from *= MINUTES_PER_DAY
    to *= MINUTES_PER_DAY
    return last?.from === from && last.to === to ? last : { from, to }
  })

  // ---- Measuring ---------------------------------------------------------------------

  function measure(): void {
    const element = surface.value
    if (!element) return
    const { content, probes } = options
    const [head = 0, withLane = 0] = Array.from(
      probes.value?.children ?? [],
      (probe) => probe.getBoundingClientRect().height,
    )
    const lane = withLane - head
    const inset = content.value
      ? parseFloat(getComputedStyle(content.value).paddingInlineStart) || 0
      : 0
    const last = sizes.value
    if (last.lane !== lane || last.head !== head || last.inset !== inset)
      sizes.value = { lane, head, inset }
    // Without a stylesheet rows have no height, and nothing scrolls.
    mountsAll.value =
      !hasLayout() ||
      (element.clientHeight > 0 &&
        (lane === 0 || getComputedStyle(element).overflowX === 'visible'))
    const height =
      element.clientHeight - (options.header.value?.offsetHeight ?? 0)
    width.value = element.clientWidth - inset
    if (height > 0 && view.value?.height !== height) {
      view.value = { top: view.value?.top ?? element.scrollTop, height }
    }
  }

  /** Browsers round the position that they are given. */
  const isAt = (top: number) =>
    view.value !== undefined && Math.abs(view.value.top - top) < 1

  function onScroll(): void {
    const top = surface.value?.scrollTop ?? 0
    if (view.value && !isAt(top)) view.value = { ...view.value, top }
  }

  /** Counts the times that `view` is ahead of the surface. */
  const moves = shallowRef(0)
  let place = { ids: models.value.map(({ id }) => id), index: index.value }

  /*
   * The first visible row stays where it is, whatever happens above it. At once,
   * so that the next render has the rows that will be in view.
   */
  watch([models, index], () => {
    const last = place
    place = { ids: models.value.map(({ id }) => id), index: index.value }
    if (!view.value || last.index.totalSize === 0) return
    const top = getOffsetForPlace(
      {
        keys: last.ids,
        index: last.index,
        bodyOffset: view.value.top,
        viewportSize: view.value.height,
      },
      (id) => rowById.value.get(id)?.index ?? -1,
      index.value,
    )
    view.value = { ...view.value, top: Math.max(0, top ?? 0) }
    moves.value += 1
  })
  watch(
    [moves, index, state.wholeDays],
    () => {
      const before = sizes.value
      // Another height of a lane is only known after the render that sets it.
      measure()
      // Then the place is worked out again.
      if (sizes.value !== before || !surface.value || !view.value) return
      surface.value.scrollTop = view.value.top
      onScroll()
    },
    { flush: 'post' },
  )

  watch(
    surface,
    (element, _previous, onCleanup) => {
      if (!element) return
      measure()
      element.addEventListener('scroll', onScroll, { passive: true })
      const observer =
        typeof ResizeObserver === 'function'
          ? new ResizeObserver(measure)
          : undefined
      for (const box of [
        element,
        options.header.value,
        options.content.value,
        options.probes.value,
      ])
        if (box) observer?.observe(box, { box: 'border-box' })
      onCleanup(() => {
        element.removeEventListener('scroll', onScroll)
        observer?.disconnect()
      })
    },
    { immediate: true, flush: 'post' },
  )

  // ---- What is in view ---------------------------------------------------------------

  /** The rows with a part in view. */
  const visibleRows = (): readonly RowModel[] => {
    if (!view.value || mountsAll.value) return models.value
    const { top, height } = view.value
    const first = index.value.indexAt(top + 0.5)
    const last = index.value.indexAt(top + height - 0.5)
    return first < 0 ? [] : models.value.slice(first, last + 1)
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  let reported = ''
  function rest(): void {
    const { onVisibleChange } = state
    if (onVisibleChange && (mountsAll.value || view.value)) {
      const { from, to } = visibleTime()
      const { dateAt } = timeline.value
      const visible = {
        interval: { start: dateAt(from), end: dateAt(to) },
        resourceIds: visibleRows().map(({ id }) => id),
      }
      const now = JSON.stringify(visible)
      if (now !== reported) onVisibleChange(visible)
      reported = now
    }
    options.onRest()
    settle()
  }
  function waitForRest(): void {
    clearTimeout(timer)
    timer = setTimeout(rest, REST_DELAY)
  }
  watch([axis.visible, view, models, mountsAll], waitForRest, { flush: 'post' })
  // Before the render that mounts what comes into view.
  const settled = shallowRef(SLICES)
  watch([axis.visible, view], () => {
    settled.value = 0
  })
  /** One part of the rows after the other, so that no frame has too much. */
  function settle(): void {
    if (settled.value >= SLICES) return
    settled.value += 1
    timer = setTimeout(settle, 16)
  }
  const isSettled = (row: RowModel) => row.index % SLICES < settled.value
  onMounted(() => {
    measure()
    // After the time axis has measured too.
    void nextTick(() => {
      if (surface.value) rest()
    })
  })
  onBeforeUnmount(() => {
    clearTimeout(timer)
  })

  // ---- Bringing into view --------------------------------------------------------------

  /** How far to scroll so that `from` to `to` is in view, at least its start. */
  function distance(
    from: number,
    to: number,
    start: number,
    end: number,
  ): number {
    if (from >= start && to <= end) return 0
    return from < start || to - from > end - start ? from - start : to - end
  }

  /** The row, and the time of its event. */
  function reveal(row: RowModel, placed: PlacedEvent | undefined): void {
    const element = surface.value
    const shown = view.value
    if (!element || !shown || mountsAll.value) return
    const { head, lane } = sizes.value
    // In the narrow layout, with as much as the heading above it.
    const top =
      index.value.offsetOf(row.index) + (placed ? placed.lane * lane : 0)
    // From the element, because Safari tells of its last scroll much later.
    const { scrollTop } = element
    const down = distance(
      top,
      top + head + lane,
      scrollTop,
      scrollTop + shown.height,
    )
    if (down !== 0) {
      element.scrollTop = scrollTop + down
      view.value = { ...shown, top: element.scrollTop }
    }
    if (!placed) return
    // Sideways by its start, unless it fills the view already.
    const scale = axis.zoom.value / MINUTES_PER_DAY
    const from = placed.from * scale
    const to = placed.to * scale
    const start = Math.abs(element.scrollLeft)
    const end = start + width.value
    if (from <= start && to >= end) return
    const by = distance(
      Math.max(0, from - REVEAL_GAP),
      to + REVEAL_GAP,
      start,
      end,
    )
    if (by !== 0)
      element.scrollLeft += resolveTextDirection(element) === 'rtl' ? -by : by
  }

  return {
    blocks: computed(() => rowBlocks(models.value)),
    isMounted,
    isSettled,
    shownTime,
    visibleRows,
    visibleTime,
    /** By the distance from the first row. */
    rowAt: (offset: number): RowModel | undefined =>
      models.value[index.value.indexAt(Math.max(0, offset))],
    reveal,
    waitForRest,
  }
}

export type SchedulerRowsWindow = ReturnType<typeof useSchedulerRowsWindow>
