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
