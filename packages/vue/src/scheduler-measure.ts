import type { PointerDragZone } from './pointer-drag-session'

/*
 * What GhostScheduler's gestures measure of its timeline: moving and resizing
 * an event (use-scheduler-controller.ts) and drawing a span
 * (use-scheduler-draw.ts).
 */

/*
 * The hour size a drag converts pixels with, read once at activation (spec
 * "Measurement"). A probe resolves `--ghost-scheduler-hour-size` in any CSS
 * unit, the way the stylesheet that positions events does; 0 when it is
 * not set, and the drag then cancels instead of guessing a scale.
 */
export function measureHourSize(surface: HTMLElement): number {
  const probe = surface.ownerDocument.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:absolute;visibility:hidden;pointer-events:none;inline-size:0;block-size:var(--ghost-scheduler-hour-size)'
  surface.append(probe)
  const size = probe.getBoundingClientRect().height
  probe.remove()
  return size
}

/*
 * The timeline grid's padding box, in client coordinates, read at activation
 * and then moved with the grid (`screen-shift.ts`).
 */
export function measureGridZone(surface: HTMLElement): PointerDragZone {
  const box = surface.getBoundingClientRect()
  const left = box.left + surface.clientLeft
  const top = box.top + surface.clientTop
  return {
    left,
    right: left + surface.clientWidth,
    top,
    bottom: top + surface.clientHeight,
  }
}

/** The sides of a day column on screen. */
export interface SchedulerColumnSides {
  readonly left: number
  readonly right: number
}

/*
 * Where the day columns are on screen, read at activation. Each heading is as
 * wide as its column and scrolls sideways with it. Empty without columns.
 */
export function measureColumns(
  head: HTMLElement | null,
  surface: HTMLElement,
): SchedulerColumnSides[] {
  if (!head) return []
  // The head follows a scroll of the grid one event later.
  head.scrollLeft = surface.scrollLeft
  return [
    ...head.querySelectorAll<HTMLElement>('[data-part="column-heading"]'),
  ].map((heading) => heading.getBoundingClientRect())
}

/** The column at a horizontal position, or the nearest one. */
export function columnAt(
  columns: readonly SchedulerColumnSides[],
  x: number,
): number {
  let nearest = 0
  let distance = Infinity
  for (const [index, { left, right }] of columns.entries()) {
    const away = Math.max(left - x, x - right, 0)
    if (away < distance) {
      nearest = index
      distance = away
    }
  }
  return nearest
}
