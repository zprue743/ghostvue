import type { SchedulerEvent, SchedulerEventId } from '@ghostvue/core/scheduler'
import {
  computed,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

import type { SchedulerContext } from './scheduler-context'
import type { SchedulerRowsState } from './scheduler-rows-state'
import { resolveTextDirection } from './text-direction'
import { useEscapeDismissableLayer } from './use-dismissable-layer'
import { childPart } from './use-scheduler-controller'
import type { RowTarget } from './use-scheduler-rows-focus'

/*
 * The details panel of an event in GhostSchedulerRows: full times, overlaps and
 * the buttons (docs/components/scheduler-spec.md#scheduler-0-12-rows). One is
 * open at a time, for the event under a resting mouse, or else for the one with
 * the focus. It is a part of the event, so the pointer can go into it.
 */

/** A mouse that only passes opens nothing. */
const OPEN_DELAY = 300
/** And one that leaves for a moment closes nothing. */
const CLOSE_DELAY = 150

export interface RowsDetailsOptions {
  scheduler: SchedulerContext<SchedulerEvent>
  state: SchedulerRowsState
  header: Readonly<Ref<HTMLElement | null>>
  focused: Readonly<Ref<RowTarget | undefined>>
  targetAt: (element: Element | null) => RowTarget | undefined
}

export function useSchedulerRowsDetails(options: RowsDetailsOptions) {
  const { scheduler, state } = options
  const { surface } = state

  const hovered = shallowRef<SchedulerEventId | null>(null)
  const isDismissed = shallowRef(false)
  const wanted = computed(() => {
    const { value: focused } = options.focused
    return hovered.value ?? (focused?.kind === 'event' ? focused.id : null)
  })
  /** The event whose panel is open. */
  const openId: ComputedRef<SchedulerEventId | null> = computed(() =>
    isDismissed.value || scheduler.dragActive() ? null : wanted.value,
  )
  watch(
    wanted,
    () => {
      isDismissed.value = false
    },
    { flush: 'sync' },
  )

  // ---- Mouse -------------------------------------------------------------------------

  let timer: ReturnType<typeof setTimeout> | undefined
  let next: SchedulerEventId | null = null

  function hover(id: SchedulerEventId | null): void {
    if (id === next) return
    next = id
    clearTimeout(timer)
    if (id === hovered.value) return
    timer = setTimeout(
      () => {
        hovered.value = id
      },
      id === null ? CLOSE_DELAY : OPEN_DELAY,
    )
  }
  function onPointerover(event: PointerEvent): void {
    // A finger gives the focus, and a pressed button may begin a drag.
    if (event.pointerType === 'touch' || event.buttons > 0) return
    const target = options.targetAt(event.target as Element)
    hover(target?.kind === 'event' ? target.id : null)
  }
  function onPointerleave(): void {
    hover(null)
  }
  onBeforeUnmount(() => {
    clearTimeout(timer)
  })

  // ---- Place -------------------------------------------------------------------------

  const panel = shallowRef<HTMLElement | null>(null)
  /** Moves the panel into view from its place under the event. */
  const shift = shallowRef<string>()

  function place(): void {
    const element = panel.value
    const view = surface.value
    const cell = element?.closest('[data-part="event-cell"]')
    // Without a stylesheet it stays in the event.
    if (
      !element ||
      !view ||
      !cell ||
      getComputedStyle(element).position !== 'absolute'
    ) {
      shift.value = undefined
      return
    }
    element.style.translate = ''
    const box = element.getBoundingClientRect()
    const bar = cell.getBoundingClientRect()
    const bounds = view.getBoundingClientRect()
    const isRtl = resolveTextDirection(view) === 'rtl'
    const left = bounds.left + view.clientLeft
    const { inset } = state.sizes.value
    const start = left + (isRtl ? 0 : inset)
    const end = left + view.clientWidth - (isRtl ? inset : 0)
    const top =
      bounds.top + view.clientTop + (options.header.value?.offsetHeight ?? 0)
    const bottom = bounds.top + view.clientTop + view.clientHeight

    // Its start wins where it is wider than the view.
    const x = isRtl
      ? Math.min(end - box.right, Math.max(0, start - box.left))
      : Math.max(start - box.left, Math.min(0, end - box.right))
    const above = bar.top - box.height - (box.top - bar.bottom)
    const y = box.bottom > bottom && above >= top ? above - box.top : 0
    shift.value = `${String(x)}px ${String(y)}px`
    element.style.translate = shift.value
  }
  watch(
    // The event moves under a panel that stays in view.
    [openId, state.axis.visible, state.axis.zoom, state.models],
    ([id]) => {
      panel.value = childPart(
        id === null ? null : scheduler.eventElement(id),
        'event-details',
      )
      place()
    },
    { flush: 'post' },
  )

  useEscapeDismissableLayer(panel, () => {
    isDismissed.value = true
  })

  return { openId, shift, onPointerover, onPointerleave }
}

export type SchedulerRowsDetails = ReturnType<typeof useSchedulerRowsDetails>
