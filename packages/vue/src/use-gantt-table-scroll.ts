import { onMounted, shallowRef, watch, type ShallowRef } from 'vue'

/*
 * Sideways scrolling of a table that is wider than its part of the chart
 * (docs/plans/planning-timeline.md#wide-tables). An element that scrolls inside
 * the view would take the header with it, away from the top. So the table clips,
 * and the offset of a scrollbar below it moves all cells but Task, as the custom
 * property `--ghost-gantt-table-offset`.
 */

const findTitle = (row: HTMLElement | null | undefined) =>
  row?.querySelector<HTMLElement>(':scope > [data-part="title"]')

/** A wheel that counts lines, as some mice do in Firefox. */
const LINE = 16

export function useGanttTableScroll(
  table: Readonly<ShallowRef<HTMLElement | null>>,
) {
  const scroller = shallowRef<HTMLElement | null>(null)
  /** Width of all columns in pixels while they don't fit, and otherwise 0. */
  const width = shallowRef(0)

  const getHeader = () =>
    table.value?.querySelector<HTMLElement>(':scope > [data-part="header"]')

  function measure(): void {
    const header = getHeader()
    const title = findTitle(header)
    if (!table.value || !header || !title) return
    const room = table.value.clientWidth
    const needed = header.offsetWidth
    // Beside Task alone there is nothing that could be scrolled into view.
    width.value = needed > room + 1 && room > title.offsetWidth + 1 ? needed : 0
  }

  function onScroll(): void {
    table.value?.style.setProperty(
      '--ghost-gantt-table-offset',
      `${String(-(scroller.value?.scrollLeft ?? 0))}px`,
    )
  }

  onMounted(() => {
    watch(
      table,
      (element, _, onCleanup) => {
        measure()
        const header = getHeader()
        if (!element || !header || typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        observer.observe(header)
        onCleanup(() => {
          observer.disconnect()
        })
      },
      { immediate: true, flush: 'post' },
    )
    // Back to the start once all columns fit.
    watch(scroller, onScroll, { flush: 'post' })
  })

  function onWheel(event: WheelEvent): void {
    const { deltaX, deltaY, shiftKey } = event
    const isSideways = shiftKey || Math.abs(deltaX) > Math.abs(deltaY)
    if (!scroller.value || event.ctrlKey || !isSideways) return
    event.preventDefault()
    scroller.value.scrollLeft +=
      (deltaX || deltaY) * (event.deltaMode === 0 ? 1 : LINE)
  }

  /* `touch-action` leaves the other direction, and a pinch, to the browser. */
  let finger: { id: number; x: number } | undefined
  function onPointerdown(event: PointerEvent): void {
    finger =
      event.pointerType === 'touch' && event.isPrimary
        ? { id: event.pointerId, x: event.clientX }
        : undefined
  }
  function onPointermove(event: PointerEvent): void {
    if (finger?.id !== event.pointerId || !scroller.value) return
    scroller.value.scrollLeft -= event.clientX - finger.x
    finger.x = event.clientX
  }
  function onPointerend(): void {
    finger = undefined
  }

  /** Brings a cell that has the focus into view, without moving the timeline. */
  function reveal(target: EventTarget | null): void {
    const row =
      target instanceof Element
        ? target.closest<HTMLElement>('[role="row"]')
        : null
    const title = findTitle(row)
    const cell = Array.from(row?.children ?? []).find((child) =>
      child.contains(target as Node),
    )
    if (!table.value || !scroller.value || !title || !cell || cell === title) {
      return
    }
    const box = cell.getBoundingClientRect()
    const clip = table.value.getBoundingClientRect()
    const task = title.getBoundingClientRect()
    // Task covers the inline-start side, which is the right one in RTL.
    const left = task.left > clip.left + 1 ? clip.left : task.right
    const right = task.left > clip.left + 1 ? task.left : clip.right
    if (box.left < left) scroller.value.scrollLeft += box.left - left
    else if (box.right > right) scroller.value.scrollLeft += box.right - right
  }

  return {
    scroller,
    width,
    onScroll,
    onFocusin: (event: FocusEvent) => {
      reveal(event.target)
    },
    /** On the table, only while there is something to scroll. */
    listeners: {
      wheel: onWheel,
      pointerdown: onPointerdown,
      pointermove: onPointermove,
      pointerup: onPointerend,
      pointercancel: onPointerend,
    },
  }
}
