import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import { computed } from 'vue'

import type {
  SchedulerFormat,
  UseGhostSchedulerReturn,
} from './ghost-scheduler'
import { useSchedulerContext } from './scheduler-context'

/**
 * The scheduler around a component of your application, for your own editor,
 * view or toolbar. Call it in a child of `GhostSchedulerRoot`.
 *
 * Everything can be taken apart: `const { editing, request } = useGhostScheduler()`.
 *
 * @example
 * ```ts
 * const { editing, request, closeEditor } = useGhostScheduler<Booking>()
 * ```
 */
export function useGhostScheduler<
  TEvent extends SchedulerEvent = SchedulerEvent,
>(): UseGhostSchedulerReturn<TEvent> {
  const scheduler = useSchedulerContext<TEvent>('useGhostScheduler()')
  const { schedule, reads } = scheduler

  // Each helper asks the format of the moment, so one that was taken apart
  // still follows `locale`, `timeZone` and `range`.
  const format = Object.fromEntries(
    Object.keys(scheduler.format.value).map((name) => [
      name,
      (...values: unknown[]): unknown =>
        Reflect.apply(
          scheduler.format.value[name as keyof SchedulerFormat],
          undefined,
          values,
        ),
    ]),
  ) as unknown as SchedulerFormat

  return {
    events: computed(() =>
      schedule.value.layout.entries.map(({ event }) => event),
    ),
    editing: computed(() => {
      // The application can show its own editor; see GHOST321.
      reads.editing = true
      return scheduler.editing.value
    }),
    openReschedule: scheduler.openReschedule,
    closeEditor: scheduler.closeEditor,
    isPending: scheduler.isPending,
    request: scheduler.request,
    check: scheduler.check,
    format,
    focusEvent: scheduler.focusEvent,
    announce: (message) => {
      scheduler.announce(message)
    },
  }
}
