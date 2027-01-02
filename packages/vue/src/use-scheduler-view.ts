import type {
  SchedulerAgendaDay,
  SchedulerEntry,
  SchedulerEvent,
} from '@ghostvue/core/scheduler'
import {
  toCalendarDate,
  toTimeZone,
  type CalendarDate,
  type ZonedDateTime,
} from '@internationalized/date'
import {
  computed,
  mergeProps,
  nextTick,
  onMounted,
  useAttrs,
  type Ref,
} from 'vue'

import { readConsumerDataAttrs } from './consumer-data-attrs'
import { logGhostCode } from './dev-codes'
import type {
  SchedulerAllDayEvent,
  SchedulerShadedInterval,
} from './ghost-scheduler'
import { clipToRange } from './scheduler-model'
import type { SchedulerContext } from './scheduler-context'
import { useSchedulerMotion } from './use-scheduler-motion'

/*
 * What the grid and the agenda of GhostScheduler have in common: the shaded
 * times and the all-day events of `range`, and the attributes of an event and
 * of the scroll surface.
 */

/** An attribute that is there or not. */
export const flag = (value: boolean | undefined) => (value ? '' : undefined)

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'not an Error'

/*
 * The names an application cannot set through `eventAttrs`: anything but
 * `class` and `data-*`, and the scheduler's own `data-*` names, on any part
 * (spec "Protected attributes").
 */
const PROTECTED_DATA =
  /^data-(?:(?:ghost|scheduler)-|(?:part|event-id|editable|resizable|selected|pending|reschedule-error|overlapping|clipped-start|clipped-end|state|gesture|repeated|direction|view|day|today)$)/

/** An all-day event, and the shown dates that it has. */
export interface SchedulerAllDayItem {
  readonly event: SchedulerAllDayEvent
  readonly dates: readonly SchedulerAgendaDay<SchedulerEvent>[]
  /** The place of its first shown date. */
  readonly column: number
}

export function useSchedulerView<TEvent extends SchedulerEvent>(
  context: SchedulerContext<TEvent>,
  surface: Readonly<Ref<HTMLElement | null>>,
  /** In order, when the view has rows. */
  rows?: () => readonly { readonly id: unknown }[],
) {
  const { props, messages, format, layout, isEditable, idOf, warnOnce } =
    context
  const attrs = useAttrs()

  useSchedulerMotion(context, surface, rows)

  /* SSR-stable IDs from the event's position in `events`; no random values. */
  const idFor = (entry: SchedulerEntry<TEvent>, part: string) =>
    idOf(`${String(entry.ordinal)}-${part}`)

  /*
   * The attributes of the scroll surface: those of the root, then those of the
   * view's own part. Every view is described by the zone label, clock changes,
   * the selected interval and the current time (spec "Semantics").
   */
  const surfaceAttrs = (...describedBy: string[]) => {
    const merged = mergeProps(context.surfaceAttrs.value, attrs)
    return {
      ...merged,
      'aria-describedby': [
        merged['aria-describedby'],
        idOf('zone'),
        ...describedBy,
      ]
        .filter((id) => typeof id === 'string' && id.length > 0)
        .join(' '),
    }
  }

  /* The shaded intervals that meet `range`, in time order. */
  const shaded = computed(() =>
    (props.shadedIntervals ?? [])
      .filter(
        (interval) =>
          clipToRange(layout.value, interval) && context.isKnown(interval),
      )
      .sort((a, b) => a.start.compare(b.start) || a.end.compare(b.end)),
  )

  /* With `day`, the text under that date's heading: it leaves out this date. */
  const shadedText = (interval: SchedulerShadedInterval, day?: CalendarDate) =>
    messages.value.shadedInterval(
      interval,
      {
        ...format.value,
        interval: (times) => context.intervalText(times, day),
      },
      context.resourceById(interval.resourceId),
    )

  const dateOf = (instant: ZonedDateTime) =>
    toCalendarDate(toTimeZone(instant, context.timeZone.value))

  /* The shown days from one date to another, which it includes. */
  const daysBetween = (first: CalendarDate, last: CalendarDate) =>
    layout.value.days.filter(
      ({ date }) => date.compare(first) >= 0 && date.compare(last) <= 0,
    )

  /*
   * The all-day events that touch a shown date, by start and then in array
   * order. Dates are compared with dates, so none moves with the display zone,
   * and one that ends before it starts has no date at all.
   */
  const allDay = computed<SchedulerAllDayItem[]>(() =>
    [...(props.allDayEvents ?? [])]
      .sort((a, b) => a.start.compare(b.start))
      .flatMap((event) => {
        const dates = daysBetween(event.start, event.end)
        const [first] = dates
        return first
          ? [{ event, dates, column: layout.value.days.indexOf(first) }]
          : []
      }),
  )

  /* The state of an event on its root element, for the stylesheet. */
  const stateAttrs = (
    entry: SchedulerEntry<TEvent>,
    overlaps = entry.overlaps,
  ) => ({
    'data-event-id': entry.id,
    'data-editable': flag(isEditable(entry.event)),
    'data-selected': flag(context.isSelected(entry.id)),
    'data-pending': flag(context.outstanding.value.has(entry.id)),
    'data-reschedule-error': flag(context.lateErrors.value.has(entry.id)),
    'data-overlapping': flag(overlaps.length > 0),
    'data-clipped-start': flag(entry.clippedStart),
    'data-clipped-end': flag(entry.clippedEnd),
  })

  /*
   * `eventAttrs` for an event's root element. It gets the record as supplied,
   * so a drag preview, a pending request or a rejection does not change it.
   */
  const consumerAttrs = (
    entry: SchedulerEntry<TEvent>,
  ): Record<string, unknown> =>
    readConsumerDataAttrs(
      () => props.eventAttrs?.(entry.event),
      PROTECTED_DATA,
      process.env.NODE_ENV === 'production'
        ? undefined
        : {
            dropped: (name, stored) => {
              warnOnce(`attrs:${stored}`, () => {
                logGhostCode('GHOST109', { name })
              })
            },
            threw: (error) => {
              warnOnce('attrs-threw', () => {
                logGhostCode('GHOST110', {
                  id: entry.id,
                  error: errorText(error),
                })
              })
            },
          },
    )

  /* What the `event` slot gets in every view. */
  const slotProps = (entry: SchedulerEntry<TEvent>) => ({
    event: entry.event,
    preview: undefined,
    resource: context.resourceOf(entry.event),
    overlaps: entry.overlaps,
    selected: context.isSelected(entry.id),
    pending: context.outstanding.value.has(entry.id),
    rescheduleError: context.lateErrors.value.get(entry.id),
  })

  if (process.env.NODE_ENV !== 'production') {
    onMounted(() => {
      const named = ['aria-label', 'aria-labelledby'].some((name) =>
        surface.value?.getAttribute(name),
      )
      if (surface.value && !named) {
        warnOnce('name', () => {
          logGhostCode('GHOST097')
        })
      }
      // After a view that this one replaces is gone.
      void nextTick(() => {
        const [first, second] = context.views.value
        if (!first || !second) return
        warnOnce('views', () => {
          logGhostCode('GHOST320', { first: first.name, second: second.name })
        })
      })
    })
  }

  return {
    idFor,
    surfaceAttrs,
    shaded,
    shadedText,
    dateOf,
    daysBetween,
    allDay,
    stateAttrs,
    consumerAttrs,
    slotProps,
  }
}

export type SchedulerView<TEvent extends SchedulerEvent> = ReturnType<
  typeof useSchedulerView<TEvent>
>
