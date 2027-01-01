import { computed, onMounted, shallowRef, watch } from 'vue'

import type { GanttController } from './use-gantt-controller'

/*
 * The width of the table for GhostGanttDivider and CSS
 * (docs/components/gantt-spec.md#gantt-0-12-divider). Without `split` and
 * `defaultSplit` it has no number: CSS makes the table as wide as its columns, and
 * only the page says what that is.
 */

export interface GanttSplitOptions {
  gantt: GanttController
  split: () => number | undefined
  defaultSplit: () => number | undefined
  onUpdate: (split: number) => void
  onEnd: (split: number) => void
}

/** Offered by the keyboard when nobody ever saw both sides. */
const FALLBACK = 50
/** The widest table that CSS chooses by itself. */
const WIDEST = 60

const clampSplit = (split: number) => Math.min(100, Math.max(0, split))

/** Short enough to save. */
export const roundSplit = (split: number) =>
  Math.round(clampSplit(split) * 100) / 100

const isBoth = (split: number | undefined): split is number =>
  split !== undefined && split > 0 && split < 100

export function useGanttSplit(options: GanttSplitOptions) {
  const { gantt } = options
  const own = shallowRef(options.defaultSplit())
  /** In percent, or `undefined` while CSS decides. */
  const split = computed(() => {
    const value = options.split() ?? own.value
    return value !== undefined && Number.isFinite(value)
      ? clampSplit(value)
      : undefined
  })
  // Without a number again, the table gets back the width it started with.
  watch(
    options.split,
    (next, previous) => {
      if (next === undefined && previous !== undefined) {
        own.value = options.defaultSplit()
      }
    },
    { flush: 'sync' },
  )
  /** What CSS makes of it, in percent. Not known on a server. */
  const measured = shallowRef<number | undefined>()
  /** The one side that is in view, when it is only one. */
  const only = computed(() =>
    split.value === 0 ? 'chart' : split.value === 100 ? 'table' : undefined,
  )

  // ---- Measuring ---------------------------------------------------------------

  function measure(): void {
    const view = gantt.viewElement.value
    const table = gantt.treegridElement.value
    if (!view || !table || view.clientWidth === 0) return
    const { width } = table.getBoundingClientRect()
    measured.value = (width / view.clientWidth) * 100
    // Written here and not rendered: it has to be there in the same frame, or the
    // divider leaves the edge of the table while that moves.
    view.style.setProperty('--ghost-gantt-table-width', `${String(width)}px`)
  }

  onMounted(() => {
    watch(
      [gantt.viewElement, gantt.treegridElement],
      ([view, table], _, onCleanup) => {
        measure()
        if (!view || !table || typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(view)
        observer.observe(table)
        onCleanup(() => {
          observer.disconnect()
        })
      },
      { immediate: true, flush: 'post' },
    )
  })

  // ---- Changing ----------------------------------------------------------------

  /* A controlled parent may ignore an update, and `splitEnd` reports the request. */
  let requested: number | undefined
  /** The last width with both sides in view, for the way back from an end. */
  let both: number | undefined
  let moving: { own: number | undefined; from: number } | undefined

  // From the application. The own steps of a change are not a place to go back to.
  watch(
    split,
    (next, previous) => {
      if (!moving && next !== requested && isBoth(previous)) both = previous
    },
    { flush: 'sync' },
  )

  const current = () => split.value ?? measured.value ?? FALLBACK

  /** The width of the table without `split`, as CSS has it. */
  function natural(): number {
    const view = gantt.viewElement.value
    const header = gantt.treegridElement.value?.querySelector<HTMLElement>(
      ':scope > [data-part="header"]',
    )
    const width = view && header ? header.offsetWidth / view.clientWidth : 0
    return width > 0 ? Math.min(WIDEST, width * 100) : FALLBACK
  }

  function set(next: number): void {
    const value = roundSplit(next)
    if (value === requested) return
    requested = value
    own.value = value
    options.onUpdate(value)
  }

  /** Starts a change. Every one ends with `finish` or `cancel`. */
  function start(): number {
    measure()
    const from = current()
    moving = { own: own.value, from }
    requested = roundSplit(from)
    return from
  }

  function finish(next: number): void {
    const before = moving
    if (!before) return
    set(next)
    if (isBoth(before.from) && !isBoth(requested)) both = before.from
    moving = undefined
    options.onEnd(requested ?? roundSplit(next))
  }

  function cancel(): void {
    const before = moving
    if (!before) return
    set(before.from)
    // Without a number before, the table is as wide as its columns again.
    own.value = before.own
    moving = undefined
  }

  /** From both sides to the nearest end, and from an end to both. */
  function toggle(): void {
    const from = start()
    finish(isBoth(from) ? (from < 50 ? 0 : 100) : (both ?? natural()))
  }

  // ---- The place in the timeline -------------------------------------------------

  /* With only the table there is nothing to scroll to, so the browser forgets it. */
  let place: number | undefined
  watch(only, (next) => {
    if (next === 'table') place = gantt.viewElement.value?.scrollLeft
  })
  watch(
    only,
    (next, previous) => {
      const view = gantt.viewElement.value
      if (previous === 'table' && view && place !== undefined) {
        view.scrollLeft = place
      }
      // Focus in the cells would be on something that nobody sees.
      const focused = view?.ownerDocument.activeElement
      const row =
        next === 'chart' &&
        gantt.treegridElement.value?.contains(focused ?? null)
          ? focused?.closest<HTMLElement>('[role="row"]')
          : null
      if (row && row !== focused) row.focus({ preventScroll: true })
    },
    { flush: 'post' },
  )

  return {
    split,
    measured,
    only,
    current,
    start,
    set,
    finish,
    cancel,
    toggle,
  }
}

export type GanttSplit = ReturnType<typeof useGanttSplit>
