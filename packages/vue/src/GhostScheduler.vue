<script setup lang="ts" generic="TEvent extends SchedulerEvent">
import type {
  SchedulerEntry,
  SchedulerEvent,
  SchedulerInterval,
} from '@ghostvue/core/scheduler'
import {
  type CalendarDate,
  toCalendarDate,
  toTimeZone,
  type ZonedDateTime,
} from '@internationalized/date'
import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { readConsumerDataAttrs } from './consumer-data-attrs'
import { logGhostCode } from './dev-codes'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type {
  GhostDatePickerError,
  GhostDatePickerSlotProps,
} from './ghost-date-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostSchedulerEmits,
  GhostSchedulerProps,
  GhostSchedulerSlots,
  SchedulerExposed,
  SchedulerSelectedInterval,
} from './ghost-scheduler'
import GhostButton from './GhostButton.vue'
import GhostCalendarGrid from './GhostCalendarGrid.vue'
import GhostCalendarHeader from './GhostCalendarHeader.vue'
import GhostCalendarHeading from './GhostCalendarHeading.vue'
import GhostCalendarNextButton from './GhostCalendarNextButton.vue'
import GhostCalendarPrevButton from './GhostCalendarPrevButton.vue'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerCalendar from './GhostDatePickerCalendar.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostInlineAlert from './GhostInlineAlert.vue'
import GhostInput from './GhostInput.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { placeInDays } from './scheduler-days'
import {
  clipToRange,
  dayStartMarks,
  hourMarks,
  instantMs,
  isEnglishLocale,
  isValidTimeZone,
  repeatedOccurrence,
} from './scheduler-model'
import {
  DRAG_STYLE,
  useSchedulerController,
  type SchedulerEditorField,
} from './use-scheduler-controller'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'

/*
 * Headless GhostScheduler (docs/components/scheduler-spec.md). App-owned,
 * timed events render in a timeline (a `grid` on an elapsed-time axis, spec
 * S2, S9), in the same grid with a column for each day on a shared clock axis
 * (spec S23), or in a compact agenda (headed days of lists in a named region),
 * in one labeled display zone. `resources` divide the timeline into a column
 * for each, on its own axis, and are text in the other views (spec S24).
 * `allDayEvents` are a list before the grid, on the day columns banners in
 * the head, and in the agenda items of their dates (spec S28). Editable events offer a Reschedule action that
 * opens a modal editor; Save calls `requestReschedule` once and the
 * application answers with an outcome (spec S4). Editable timeline events
 * can also be dragged with a pointer or touch; a drop makes the same request
 * as the editor. With `resizable`, an allowed event also gets an end edge to
 * drag and a Duration field in the editor, which change its length through
 * the same request. With `reassignable`, it can be dragged into another
 * resource's column and gets a Resource field. With `startCreate`, a span can be drawn on the empty
 * timeline and is handed to the application. The scheduler never writes
 * `events`.
 *
 * `class` and `style` go to the root; every other fallthrough attribute,
 * including the required `aria-label` or `aria-labelledby`, goes to the
 * current view's scroll surface.
 *
 * Layout is left to CSS: events, hour labels and markers carry elapsed
 * minutes from `range.start` as custom properties that a stylesheet
 * multiplies by `--ghost-scheduler-hour-size / 60`, so markup contains no
 * measured pixels and is identical on the server and the client.
 *
 * Built-in controls carry the class and attributes of their standalone
 * themed component, so a theme scope styles them like that component, as
 * on the Gantt chart and the board: Reschedule and Select are small neutral
 * `ghost-button`s (they sit in an event), and the editor's Cancel is a
 * neutral GhostButton beside the default Save. Reschedule and Select stay
 * plain `<button>` elements rather than the headless GhostButton, which
 * would add `data-part="root"` beside their documented part names. None of
 * them sets `data-themed`, which would theme them on unthemed pages too.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostSchedulerProps<TEvent> & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    view: 'timeline',
    resources: undefined,
    eventResource: undefined,
    reassignable: false,
    countsAsOverlap: undefined,
    eventAttrs: undefined,
    requestReschedule: undefined,
    resizable: false,
    selectedEvents: undefined,
    defaultSelectedEvents: undefined,
    selectionMode: 'single',
    selectedInterval: undefined,
    shadedIntervals: () => [],
    allDayEvents: () => [],
    startCreate: undefined,
    snapMinutes: 15,
    now: undefined,
    locale: undefined,
    parseTime: undefined,
    formatTime: undefined,
    headingLevel: 3,
    portalTo: undefined,
    messages: undefined,
  },
)

const configMessages = useConfigMessages('scheduler', () => props.messages)

const emit = defineEmits<GhostSchedulerEmits>()

defineSlots<GhostSchedulerSlots<TEvent>>()

const attrs = useAttrs()
const resolvedLocale = useConfigLocale(props)
const baseId = useGhostId('ghost-scheduler')
const root = useTemplateRef<HTMLElement>('root')
const surface = useTemplateRef<HTMLElement>('surface')
const head = useTemplateRef<HTMLElement>('head')

/* Runs a development warning once per key for this scheduler. */
const warned = new Set<string>()
function warnOnce(key: string, report: () => void): void {
  if (warned.has(key)) return
  warned.add(key)
  report()
}
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'not an Error'

const scheduler = useSchedulerController<TEvent>({
  events: () => props.events,
  timeZone: () => props.timeZone,
  range: () => props.range,
  view: () => props.view,
  resources: () => props.resources,
  eventResource: () => props.eventResource,
  countsAsOverlap: () => props.countsAsOverlap,
  onOverlapProblem:
    process.env.NODE_ENV === 'production'
      ? undefined
      : (problem) => {
          if ('error' in problem) {
            logGhostCode('GHOST107', { error: errorText(problem.error) })
            return
          }
          warnOnce('overlap-answer', () => {
            const { answer } = problem
            logGhostCode('GHOST108', {
              answer:
                answer instanceof Promise
                  ? 'a promise'
                  : `a value of type ${typeof answer}`,
            })
          })
        },
  requestReschedule: () => props.requestReschedule,
  resizable: () => props.resizable,
  reassignable: () => props.reassignable,
  startCreate: () => props.startCreate,
  selectedEvents: () => props.selectedEvents,
  defaultSelectedEvents: () => props.defaultSelectedEvents,
  selectionMode: () => props.selectionMode,
  snapMinutes: () => props.snapMinutes,
  locale: () => resolvedLocale.value,
  parseTime: () => props.parseTime,
  formatTime: () => props.formatTime,
  messages: () => configMessages.value,
  root,
  surface,
  head,
  onUpdateSelected: (next) => {
    emit('update:selectedEvents', next)
  },
  uncommittedDate: () => {
    const state = fieldElement('date')?.dataset['schedulerDateState']
    return state === 'unreadable' || state === 'unconfirmed'
  },
  calendarOpen: () =>
    fieldElement('date')?.dataset['schedulerDateOpen'] !== undefined,
})

const text = scheduler.messages
const format = scheduler.format
const layout = scheduler.layout

// ---- Attributes ------------------------------------------------------------------

const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))

const isEmpty = computed(() => layout.value.entries.length === 0)

const surfaceAttrs = computed(() => {
  const merged: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'class' && key !== 'style') merged[key] = value
  }
  // Every view is described by the zone label, clock changes, the selected
  // interval and the current time (spec "Semantics").
  const ids = [idOf('zone')]
  if (props.view !== 'agenda' && isEmpty.value) ids.push(idOf('empty'))
  const described = attrs['aria-describedby']
  merged['aria-describedby'] =
    typeof described === 'string' && described.length > 0
      ? `${described} ${ids.join(' ')}`
      : ids.join(' ')
  return merged
})

const flag = (value: boolean | undefined) => (value ? '' : undefined)

/* The ID of a part that the scheduler has once. */
const idOf = (part: string) => `${baseId.value}-${part}`

/* SSR-stable IDs from the event's position in `events`; no random values. */
const idFor = (entry: SchedulerEntry<TEvent>, part: string) =>
  idOf(`${String(entry.ordinal)}-${part}`)

const headingTag = computed(() => `h${String(props.headingLevel)}`)
const dayHeadingId = (key: string) => idOf(`day-${key}`)

// ---- Zone description ----------------------------------------------------------------

const zoneLabel = computed(() =>
  text.value.timeZoneLabel(format.value, scheduler.timeZone.value),
)

const clockChangeTexts = computed(() =>
  layout.value.clockChanges.map((change) => ({
    key: String(instantMs(change.at)),
    style: position(changePlace(instantMs(change.at))),
    direction: change.direction,
    text: text.value.clockChange(change, format.value),
  })),
)

/* Without its resource, an interval would seem to be in all of them. */
const isKnown = ({ resourceId }: SchedulerSelectedInterval) =>
  resourceId === undefined ||
  !scheduler.resources.value ||
  scheduler.resourceById(resourceId) !== undefined

const selected = computed(() =>
  props.selectedInterval && isKnown(props.selectedInterval)
    ? props.selectedInterval
    : undefined,
)

const selectedIntervalText = computed(() =>
  selected.value
    ? text.value.selectedInterval(
        selected.value,
        format.value,
        scheduler.resourceById(selected.value.resourceId),
      )
    : undefined,
)

/* The shaded intervals that meet `range`, in time order. */
const shaded = computed(() =>
  props.shadedIntervals
    .filter(
      (interval) => clipToRange(layout.value, interval) && isKnown(interval),
    )
    .sort((a, b) => a.start.compare(b.start) || a.end.compare(b.end)),
)

const dateOf = (instant: ZonedDateTime) =>
  toCalendarDate(toTimeZone(instant, scheduler.timeZone.value))

/* The shown days from one date to another, which it includes. */
const daysBetween = (first: CalendarDate, last: CalendarDate) =>
  layout.value.days.filter(
    ({ date }) => date.compare(first) >= 0 && date.compare(last) <= 0,
  )

/*
 * The texts of the shaded lists: one list for each day of the agenda, else one
 * in all. An interval is under every date that it meets, and one that ends at
 * midnight does not meet the next. There, message functions get a `format`
 * whose `interval` leaves out the date of the heading. Computed, because dates
 * are slow to work out and an open editor renders on every key.
 */
const shadedLists = computed(() => {
  const placed = shaded.value.map((interval) => ({
    interval,
    dates: daysBetween(
      dateOf(interval.start),
      dateOf(interval.end.subtract({ milliseconds: 1 })),
    ),
  }))
  const days = props.view === 'agenda' ? layout.value.days : [undefined]
  return days.map((day) =>
    placed
      .filter(({ dates }) => !day || dates.includes(day))
      .map(({ interval }) =>
        text.value.shadedInterval(
          interval,
          day
            ? {
                ...format.value,
                interval: (times) => scheduler.intervalText(times, day.date),
              }
            : format.value,
          scheduler.resourceById(interval.resourceId),
        ),
      ),
  )
})

const nowPlace = computed(() =>
  props.now ? placeOf(instantMs(props.now)) : undefined,
)

const currentTimeText = computed(() =>
  props.now && nowPlace.value
    ? text.value.currentTime(props.now, format.value)
    : undefined,
)

// ---- Axis -----------------------------------------------------------------------------

/* A place on the axis, in the column that has it when there are day columns. */
interface AxisPlace {
  readonly column?: number
  readonly offset: number
  readonly length?: number
}

/* Where the grid shows an instant, if it does. */
function placeOf(ms: number): AxisPlace | undefined {
  if (scheduler.days.value) return placeInDays(scheduler.days.value, ms)
  const { validRange, startMs, endMs } = layout.value
  return validRange && ms >= startMs && ms < endMs
    ? { offset: (ms - startMs) / 60_000 }
    : undefined
}

/* A clock change is marked where the time that it skips starts. */
function changePlace(ms: number): AxisPlace {
  const place = placeOf(ms) ?? { offset: 0 }
  const skipped = scheduler.days.value?.columns[
    place.column ?? 0
  ]?.missing.find(({ offset, length }) => offset + length === place.offset)
  return skipped ? { ...place, offset: skipped.offset } : place
}

const hours = computed(() =>
  (
    scheduler.days.value?.hours ??
    hourMarks(layout.value, scheduler.timeZone.value)
  ).map(({ offset, instant }) => ({
    key: String(instantMs(instant)),
    style: position({ offset }),
    repeated: repeatedOccurrence(instant) !== undefined,
    label: format.value.time(instant),
  })),
)

const dayStarts = computed(() =>
  // Day columns have headings instead.
  (scheduler.days.value
    ? []
    : dayStartMarks(layout.value, scheduler.timeZone.value)
  ).map(({ key, offset, date }) => ({
    key,
    style: position({ offset }),
    label: format.value.calendarDate(date),
  })),
)

/* The clock times of the axis that a day does not have. */
const missingTimes = computed(() =>
  (scheduler.days.value?.columns ?? []).flatMap(({ missing }, column) =>
    missing.map((time) => position({ column, ...time })),
  ),
)

/* The geometry that a stylesheet reads, in the order of its variables. */
function position({
  column,
  offset,
  length,
}: AxisPlace): Record<string, string> {
  return {
    ...(column === undefined
      ? {}
      : { '--ghost-scheduler-column': String(column) }),
    '--ghost-scheduler-offset': String(offset),
    ...(length === undefined
      ? {}
      : { '--ghost-scheduler-length': String(length) }),
  }
}

/*
 * An interval's bands on the axis: one, or one for each column that it meets.
 * In a day column, the band of one resource would cover them all.
 */
const bandsOf = (interval: SchedulerSelectedInterval | undefined) =>
  !interval ||
  (scheduler.days.value &&
    scheduler.resources.value &&
    interval.resourceId !== undefined)
    ? []
    : scheduler.placesOf(interval, interval.resourceId).map(position)

// ---- Columns -----------------------------------------------------------------------------

/* The days or the resources. Empty for a timeline without resources. */
const columns = computed<
  readonly { key: string; heading: string; day?: string | undefined }[]
>(
  () =>
    scheduler.days.value?.columns.map(({ key, date }) => ({
      key,
      heading: text.value.dayHeading(date, format.value),
      day: key,
    })) ??
    scheduler.resourceColumns.value?.map(({ id, title }) => ({
      key: id,
      heading: title,
    })) ??
    [],
)

/*
 * The all-day events that touch a shown date, by start and then in array
 * order. Dates are compared with dates, so none moves with the display zone,
 * and one that ends before it starts has no date at all.
 */
const allDay = computed(() =>
  [...props.allDayEvents]
    .sort((a, b) => a.start.compare(b.start))
    .flatMap((event) => {
      const dates = daysBetween(event.start, event.end)
      const [first] = dates
      return first
        ? [{ event, dates, column: layout.value.days.indexOf(first) }]
        : []
    }),
)

const allDayOn = (day: (typeof layout.value.days)[number]) =>
  allDay.value.filter(({ dates }) => dates.includes(day))

/* The banner of an all-day event: its columns, and where it goes on. */
function bannerAttrs({ event, dates, column }: (typeof allDay.value)[number]) {
  const [first] = layout.value.days
  const last = layout.value.days.at(-1)
  return {
    'data-clipped-start': flag(first && event.start.compare(first.date) < 0),
    'data-clipped-end': flag(last && event.end.compare(last.date) > 0),
    style: {
      '--ghost-scheduler-column': String(column),
      '--ghost-scheduler-column-span': String(dates.length),
    },
  }
}

const columnsStyle = computed(() =>
  columns.value.length > 0
    ? { '--ghost-scheduler-columns': String(columns.value.length) }
    : {},
)

const today = computed(() =>
  props.now ? dateOf(props.now).toString() : undefined,
)

/*
 * The head and the grid scroll sideways together. Each remembers its last
 * position, so the report of a scroll that this caused does nothing. It can
 * come after a later scroll of the other one, which it must not undo.
 */
const lefts = new WeakMap<HTMLElement, number>()
function scrollTogether(from: HTMLElement | null, to: HTMLElement | null) {
  if (!from || !to || from.scrollLeft === lefts.get(from)) return
  to.scrollLeft = from.scrollLeft
  for (const box of [from, to]) lefts.set(box, box.scrollLeft)
}

/* The date that the column of an interval's start names, if one does. */
const columnDateOf = (interval: SchedulerInterval) =>
  scheduler.columnDate(scheduler.placesOf(interval)[0]?.column)

/*
 * The texts of an event's times. Assistive technology always gets the full
 * one, because the headings are hidden from it. What is seen leaves out the
 * date that the column names (spec "Shorter times in day columns").
 */
function timesOf(interval: SchedulerInterval) {
  const time = scheduler.timeText(interval)
  const day = columnDateOf(interval)
  return { time, seenTime: day ? scheduler.timeText(interval, day) : time }
}

/* Apart from `blocks`, so a drag formats only the times of its own event. */
const restingTimes = computed(() =>
  layout.value.entries.map(({ event }) => timesOf(event)),
)

/*
 * A dragged event is drawn at its preview interval; lanes do not change
 * during a drag (spec "Preview"). Events with a drag target also carry the
 * behavioral touch and selection styles, which are not theming hooks. The
 * first block of an event is its row, and later day columns go on with it.
 */
const blocks = computed(() =>
  layout.value.entries.map((entry, index) => {
    const preview = scheduler.previewOf(entry.id)
    const pieces = scheduler.piecesOf(entry).map((piece) => ({
      column: piece.column,
      style: {
        ...position(piece),
        '--ghost-scheduler-lane': String(piece.lane),
        '--ghost-scheduler-lanes': String(piece.lanes),
        ...scheduler.dragStyle(entry),
      },
    }))
    return {
      entry,
      place: pieces[0]?.style,
      later: pieces.slice(1),
      ...(preview
        ? timesOf(preview.interval)
        : (restingTimes.value[index] ?? timesOf(entry.event))),
    }
  }),
)

/* What a row and its later blocks have in common, for the stylesheet. */
const stateAttrs = (entry: SchedulerEntry<TEvent>) => ({
  'data-event-id': entry.id,
  'data-editable': flag(scheduler.isEditable(entry.event)),
  'data-selected': flag(scheduler.isSelected(entry.id)),
  'data-pending': flag(scheduler.outstanding.value.has(entry.id)),
  'data-reschedule-error': flag(scheduler.lateErrors.value.has(entry.id)),
  'data-overlapping': flag(scheduler.overlapsOf(entry).length > 0),
  'data-clipped-start': flag(entry.clippedStart),
  'data-clipped-end': flag(entry.clippedEnd),
  'data-state': scheduler.isPreviewing(entry.id) ? 'previewing' : undefined,
  'data-resizable': flag(scheduler.hasEndEdge(entry)),
  'data-gesture': scheduler.previewGesture(entry.id),
})

/*
 * The names an application cannot set through `eventAttrs`: anything but
 * `class` and `data-*`, and the scheduler's own `data-*` names, on any part
 * (spec "Protected attributes").
 */
const PROTECTED_DATA =
  /^data-(?:(?:ghost|scheduler)-|(?:part|event-id|editable|resizable|selected|pending|reschedule-error|overlapping|clipped-start|clipped-end|state|gesture|repeated|direction|view|day|today)$)/

/*
 * `eventAttrs` for an event's root element. It gets the record as supplied,
 * so a drag preview, a pending request or a rejection does not change it.
 */
function consumerAttrs(entry: SchedulerEntry<TEvent>): Record<string, unknown> {
  return readConsumerDataAttrs(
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
}

/*
 * Listeners of an event body with a drag target. Others get none, so touch
 * over them stays passive.
 */
function dragListeners(entry: SchedulerEntry<TEvent>): Record<string, unknown> {
  if (scheduler.dragStyle(entry) === undefined) return {}
  return {
    pointerdown: (event: PointerEvent) => {
      scheduler.onRowPointerDown(entry.id, event)
    },
    touchmove: scheduler.onRowTouchMove,
    contextmenu: scheduler.onRowContextMenu,
  }
}

/* The same for the empty timeline while spans can be drawn on it. */
const drawListeners = computed(() =>
  scheduler.drawable.value
    ? {
        pointerdown: scheduler.onSurfacePointerDown,
        touchmove: scheduler.onRowTouchMove,
        contextmenu: scheduler.onSurfaceContextMenu,
      }
    : {},
)

/* The span being drawn (spec "Drawing a new event"). */
const draftBand = computed(() => {
  const interval = scheduler.drawnInterval.value
  const [style] = bandsOf(
    interval && { ...interval, ...scheduler.drawnContext.value },
  )
  if (!interval || !style) return undefined
  return {
    style,
    text: scheduler.intervalText(interval, columnDateOf(interval)),
  }
})

function rowDescribedBy(entry: SchedulerEntry<TEvent>): string {
  const ids = [idFor(entry, 'overlaps')]
  if (scheduler.resources.value) ids.unshift(idFor(entry, 'resource'))
  if (scheduler.statusText(entry.id) !== undefined)
    ids.push(idFor(entry, 'status'))
  return ids.join(' ')
}

function overlapsText(entry: SchedulerEntry<TEvent>): string {
  return text.value.overlaps(scheduler.overlapsOf(entry))
}

/* A column shows its resource, so there only the text for assistive technology
   is needed. */
const resourceStyle = computed(() =>
  scheduler.resourceColumns.value ? visuallyHiddenStyle : undefined,
)

function onResourceChange(event: Event): void {
  if (event.target instanceof HTMLSelectElement) {
    scheduler.setDraftResource(event.target.value)
  }
}

// ---- Editor -----------------------------------------------------------------------------

const editorOpen = computed(() => scheduler.editor.value !== null)
const pendingOpen = computed(() => scheduler.editor.value?.phase === 'pending')

const endsAtText = computed(() => {
  const proposal = scheduler.draftProposal.value
  return proposal ? text.value.endsAt(proposal, format.value) : undefined
})

const draftOverlapsText = computed(() => {
  const titles = scheduler.draftOverlapTitles.value
  return titles.length > 0 ? text.value.draftOverlaps(titles) : undefined
})

const saveDescribedBy = computed(() => {
  const ids: string[] = []
  if (endsAtText.value !== undefined) ids.push(idOf('ends-at'))
  if (draftOverlapsText.value !== undefined) ids.push(idOf('draft-overlaps'))
  if (scheduler.draftNote.value !== undefined)
    ids.push(idOf('draft-outside-range'))
  if (scheduler.editor.value?.error !== undefined) ids.push(idOf('rejection'))
  return ids.length > 0 ? ids.join(' ') : undefined
})

const occurrenceOptions = computed(() => {
  const typed = scheduler.editor.value?.typed
  if (typed?.kind !== 'repeated') return []
  return (['first', 'second'] as const).map((value) => ({
    value,
    label: text.value.occurrence(typed[value], value, format.value),
  }))
})

const occurrenceLabel = computed(() => {
  const time = scheduler.occurrenceTime.value
  return time ? text.value.fieldOccurrence(time, format.value) : ''
})

/* Every picker error code maps to a scheduler message (spec "Editor"). */
function pickerMessage(error: GhostDatePickerError): string {
  if (error.code === 'required') return text.value.dateRequired
  if (error.code === 'uncommitted') return text.value.dateUnconfirmed
  return text.value.dateUnreadable
}

/*
 * Save reads the committed date only. Text the picker could not parse keeps
 * the previous committed value, so the input reports it, and Save reads the
 * report after the blur commit from pressing Save has rendered.
 */
function dateState(picker: GhostDatePickerSlotProps): string | undefined {
  if (
    picker.errors.some(
      (error) => error.code === 'parse' || error.code === 'incomplete',
    )
  ) {
    return 'unreadable'
  }
  return picker.pending ? 'unconfirmed' : undefined
}

function editorElement(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  for (const element of document.querySelectorAll<HTMLElement>(
    '[data-scheduler-editor]',
  )) {
    if (element.dataset['schedulerEditor'] === baseId.value) return element
  }
  return null
}

function fieldElement(field: SchedulerEditorField): HTMLElement | null {
  const container = editorElement()?.querySelector<HTMLElement>(
    `[data-scheduler-part="${field}-field"]`,
  )
  if (!container) return null
  if (field === 'occurrence') {
    return (
      container.querySelector<HTMLElement>('input[type="radio"]:checked') ??
      container.querySelector<HTMLElement>('input[type="radio"]')
    )
  }
  // The picker also renders a hidden input that carries the committed value.
  return container.querySelector<HTMLElement>('input:not([type="hidden"])')
}

function initialFocus(): HTMLElement | null {
  if (pendingOpen.value) {
    return (
      editorElement()?.querySelector<HTMLElement>(
        '[data-scheduler-part="cancel"]',
      ) ?? null
    )
  }
  return fieldElement('date')
}

/*
 * When the controller rewrites the draft, the picker shows the new date by
 * itself unless it holds text it could not commit. Only then is it
 * re-created, and only while its calendar is closed, so the focused control
 * is never destroyed inside an open calendar. Focus on the re-created
 * input or trigger is put back, because an external change never moves
 * focus. Malformed text typed before opening the calendar survives a
 * rewrite while it is open, and Save reports it.
 */
const pickerKey = shallowRef(0)
let restoreDateFocus: 'input' | 'trigger' | null = null
watch(
  () => scheduler.editor.value?.dateKey,
  () => {
    const input = fieldElement('date')
    if (input?.dataset['schedulerDateState'] === undefined) return
    if (input.dataset['schedulerDateOpen'] !== undefined) return
    const active =
      typeof document === 'undefined' ? null : document.activeElement
    const field = input.closest('[data-scheduler-part="date-field"]')
    restoreDateFocus =
      active === input
        ? 'input'
        : active instanceof HTMLElement && field?.contains(active)
          ? 'trigger'
          : null
    pickerKey.value += 1
  },
  { flush: 'pre' },
)
watch(
  pickerKey,
  () => {
    const target = restoreDateFocus
    restoreDateFocus = null
    if (target === 'input') fieldElement('date')?.focus()
    else if (target === 'trigger') {
      editorElement()
        ?.querySelector<HTMLElement>(
          '[data-scheduler-part="date-field"] [data-part="trigger"]',
        )
        ?.focus()
    }
  },
  { flush: 'post' },
)

watch(
  scheduler.fieldFocusRequests,
  ({ field }) => {
    void nextTick(() => {
      fieldElement(field)?.focus()
    })
  },
  { flush: 'post' },
)

function onEditorOpenChange(open: boolean): void {
  if (!open) scheduler.dismissEditor()
}

async function requestSave(): Promise<void> {
  // Let the blur commit of a focused field render first.
  await nextTick()
  const dateInput = fieldElement('date')
  const problem = dateInput?.dataset['schedulerDateState']
  scheduler.save(
    problem === 'unreadable' || problem === 'unconfirmed' ? problem : undefined,
  )
  /*
   * Pending disables the fields. A field that saved with Enter would lose
   * focus to the page when it is disabled, so focus moves to Save first,
   * which stays focusable while busy (spec "State model": focus stays on
   * Save).
   */
  if (pendingOpen.value) {
    const active =
      typeof document === 'undefined' ? null : document.activeElement
    const editorRoot = editorElement()
    const save = editorRoot?.querySelector<HTMLElement>(
      '[data-scheduler-part="save"]',
    )
    if (save && active instanceof HTMLElement && editorRoot?.contains(active)) {
      save.focus()
    }
  }
}

function onEditorSubmit(event: Event): void {
  event.preventDefault()
  if (pendingOpen.value) return
  void requestSave()
}

/*
 * A press on Save or Cancel leaves focus in the field. Losing it on the press
 * would commit the draft, and a note that appears above the buttons moves
 * them out from under the pointer, so the release would miss and the click
 * be lost. The click commits the field instead, by moving focus to Save
 * before the form submits. `detail` is 0 for the click a browser dispatches
 * on Save for `Enter` in a field, which keeps focus where it is.
 */
function onActionMousedown(event: MouseEvent): void {
  event.preventDefault()
}
function onSaveClick(event: MouseEvent): void {
  if (event.detail > 0 && event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus()
  }
}

/*
 * Enter in the Date field's text input, with its calendar closed, commits
 * the field and then acts as Save (spec "Typed times"). The picker cancels
 * the form's implicit submission when it commits edited text, so Save runs
 * here then; otherwise the implicit submission saves.
 */
function onDateKeydown(
  event: KeyboardEvent,
  picker: GhostDatePickerSlotProps,
): void {
  if (event.key !== 'Enter' || picker.open) return
  queueMicrotask(() => {
    if (event.defaultPrevented) void requestSave()
  })
}

/* Enter in the occurrence group acts as Save. */
function onOccurrenceKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.defaultPrevented) return
  event.preventDefault()
  void requestSave()
}

// ---- Development diagnostics ----------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  onMounted(() => {
    if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
      warnOnce('name', () => {
        logGhostCode('GHOST097')
      })
    }
  })
  watch(
    [layout, () => props.events, () => props.requestReschedule],
    ([current, events, requestReschedule]) => {
      for (const id of current.problems.duplicateIds) {
        warnOnce(`duplicate:${id}`, () => {
          logGhostCode('GHOST098', { id })
        })
      }
      for (const id of current.problems.invertedIds) {
        warnOnce(`inverted:${id}`, () => {
          logGhostCode('GHOST099', { id })
        })
      }
      if (!requestReschedule) {
        for (const event of events) {
          if (event.editable === true) {
            warnOnce(`editable:${event.id}`, () => {
              logGhostCode('GHOST102', { id: event.id })
            })
          }
        }
      }
    },
    { immediate: true },
  )
  watch(
    scheduler.unknownResources,
    ([id]) => {
      if (id === undefined) return
      warnOnce('resource', () => {
        logGhostCode('GHOST285', { id })
      })
    },
    { immediate: true },
  )
  watch(
    () => props.allDayEvents.filter(({ start, end }) => end.compare(start) < 0),
    (inverted) => {
      for (const { id } of inverted) {
        warnOnce(`all-day:${id}`, () => {
          logGhostCode('GHOST287', { id })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () => props.resources !== undefined && !props.eventResource,
    (ignored) => {
      if (!ignored) return
      warnOnce('resources', () => {
        logGhostCode('GHOST286')
      })
    },
    { immediate: true },
  )
  watch(
    () => props.range,
    (range) => {
      if (!(instantMs(range.end) > instantMs(range.start))) {
        warnOnce(
          `range:${range.start.toString()}:${range.end.toString()}`,
          () => {
            logGhostCode('GHOST100', {
              start: range.start.toString(),
              end: range.end.toString(),
            })
          },
        )
      }
    },
    { immediate: true },
  )
  watch(
    () =>
      props.shadedIntervals.filter(
        ({ start, end }) => !(instantMs(end) > instantMs(start)),
      ),
    (unusable) => {
      for (const { label, start, end } of unusable) {
        const at = { start: start.toString(), end: end.toString() }
        warnOnce(`shaded:${label}:${at.start}:${at.end}`, () => {
          logGhostCode('GHOST111', { label, ...at })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () => props.timeZone,
    (timeZone) => {
      if (!isValidTimeZone(timeZone)) {
        warnOnce(`zone:${timeZone}`, () => {
          logGhostCode('GHOST101', { timeZone })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () =>
      [
        props.parseTime !== undefined,
        props.formatTime !== undefined,
        resolvedLocale.value,
      ] as const,
    ([hasParse, hasFormat, locale]) => {
      if (hasParse !== hasFormat) {
        warnOnce('pairing', () => {
          logGhostCode('GHOST103', {
            supplied: hasParse ? 'parseTime' : 'formatTime',
            missing: hasParse ? 'formatTime' : 'parseTime',
          })
        })
      } else if (!hasParse && !isEnglishLocale(locale)) {
        warnOnce(`locale:${locale}`, () => {
          logGhostCode('GHOST104', { locale })
        })
      }
    },
    { immediate: true },
  )
}

defineExpose<SchedulerExposed>({
  focusEvent: scheduler.focusEvent,
  openReschedule: scheduler.openReschedule,
  scrollToTime: scheduler.scrollToTime,
  announce: scheduler.announce,
})
</script>

<template>
  <div
    ref="root"
    v-bind="rootAttrs"
    data-part="root"
    data-ghost-scheduler
    :data-view="view"
  >
    <div :id="idOf('zone')" data-part="time-zone">
      <span>{{ zoneLabel }}</span>
      <template v-for="change in clockChangeTexts" :key="change.key"
        >{{ ' ' }}<span>{{ change.text }}</span></template
      >
      <template v-if="selectedIntervalText !== undefined"
        >{{ ' ' }}<span>{{ selectedIntervalText }}</span></template
      >
      <template v-if="currentTimeText !== undefined"
        >{{ ' ' }}<span>{{ currentTimeText }}</span></template
      >
    </div>
    <!-- Hidden, because the bands carry the same labels; the agenda has a list
         under each day instead. It stays out of the surface's description,
         which would read every shaded time on each entry. -->
    <ul
      v-if="view !== 'agenda' && shadedLists[0]?.length"
      role="list"
      :aria-label="text.shadedIntervals"
      data-part="shaded-list"
      :style="visuallyHiddenStyle"
    >
      <li v-for="(line, index) in shadedLists[0]" :key="index">
        {{ line }}
      </li>
    </ul>
    <ul
      v-if="view === 'timeline' && allDay.length > 0"
      role="list"
      :aria-label="text.allDayEvents"
      data-part="all-day-list"
    >
      <li v-for="{ event } in allDay" :key="event.id" data-part="all-day-event">
        <span data-part="title"
          ><slot name="allDayEvent" :event="event">{{
            event.title
          }}</slot></span
        >{{ ' '
        }}<span data-part="time">{{ text.allDayDates(event, format) }}</span>
      </li>
    </ul>
    <div
      v-if="columns.length > 0"
      ref="head"
      data-part="head"
      :style="columnsStyle"
      @scroll.passive="scrollTogether(head, surface)"
    >
      <!-- Visual only: the text of each row has its date or its resource. -->
      <div
        v-for="({ key, heading, day }, column) in columns"
        :key="key"
        aria-hidden="true"
        data-part="column-heading"
        :data-day="day"
        :data-today="flag(day !== undefined && day === today)"
        :style="{ '--ghost-scheduler-column': String(column) }"
      >
        {{ heading }}
      </div>
      <!-- Not in the grid, which can hold only rows. The place of a banner
           shows its dates, so their text is for a screen reader. -->
      <ul
        v-if="view === 'days' && allDay.length > 0"
        role="list"
        :aria-label="text.allDayEvents"
        data-part="all-day-list"
      >
        <li
          v-for="item in allDay"
          :key="item.event.id"
          v-bind="bannerAttrs(item)"
          data-part="all-day-event"
        >
          <span data-part="title"
            ><slot name="allDayEvent" :event="item.event">{{
              item.event.title
            }}</slot></span
          >{{ ' '
          }}<span data-part="time" :style="visuallyHiddenStyle">{{
            text.allDayDates(item.event, format)
          }}</span>
        </li>
      </ul>
    </div>
    <div
      v-if="view !== 'agenda'"
      ref="surface"
      v-bind="surfaceAttrs"
      role="grid"
      data-part="timeline"
      :tabindex="isEmpty ? 0 : undefined"
      :aria-rowcount="isEmpty ? 2 : layout.entries.length + 1"
      :aria-multiselectable="
        scheduler.selectable.value && props.selectionMode === 'multiple'
          ? 'true'
          : undefined
      "
      :style="{
        ...columnsStyle,
        '--ghost-scheduler-range-minutes': String(
          scheduler.days.value?.minutes ?? layout.rangeMinutes,
        ),
        ...(scheduler.drawable.value ? DRAG_STYLE : {}),
      }"
      v-on="drawListeners"
      @scroll.passive="scrollTogether(surface, head)"
    >
      <div
        role="row"
        aria-rowindex="1"
        data-part="header"
        :style="visuallyHiddenStyle"
      >
        <span role="columnheader">{{ text.columnEvent }}</span>
        <span role="columnheader">{{ text.columnTime }}</span>
        <span v-if="scheduler.resources.value" role="columnheader">{{
          text.columnResource
        }}</span>
        <span role="columnheader">{{ text.columnOverlaps }}</span>
      </div>
      <div aria-hidden="true" data-part="axis">
        <!-- First, so hour labels, markers and events are drawn over it. -->
        <template v-for="(interval, index) in shaded" :key="index">
          <span
            v-for="(band, piece) in bandsOf(interval)"
            :key="piece"
            data-part="shaded-interval"
            :style="band"
            >{{ interval.label }}</span
          >
        </template>
        <span
          v-for="(band, index) in missingTimes"
          :key="index"
          data-part="missing-time"
          :style="band"
        />
        <!-- With day columns, a label of its own stays in view when they
             scroll sideways below it. -->
        <span
          v-for="hour in hours"
          :key="hour.key"
          data-part="hour"
          :data-repeated="flag(hour.repeated)"
          :style="hour.style"
          ><span v-if="columns.length > 0">{{ hour.label }}</span
          ><template v-else>{{ hour.label }}</template></span
        >
        <span
          v-for="day in dayStarts"
          :key="day.key"
          data-part="day-start"
          :style="day.style"
          >{{ day.label }}</span
        >
        <span
          v-for="change in clockChangeTexts"
          :key="change.key"
          data-part="clock-change"
          :data-direction="change.direction"
          :style="change.style"
          >{{ change.text }}</span
        >
        <span
          v-for="(band, index) in bandsOf(selected)"
          :key="index"
          data-part="selected-interval"
          :style="band"
        />
        <span
          v-if="draftBand"
          data-part="draft-interval"
          :style="draftBand.style"
          >{{ draftBand.text }}</span
        >
        <span v-if="nowPlace" data-part="now" :style="position(nowPlace)" />
      </div>
      <template
        v-for="{ entry, place, later, time, seenTime } in blocks"
        :key="entry.id"
      >
        <div
          v-bind="{ ...consumerAttrs(entry), ...stateAttrs(entry) }"
          role="row"
          data-part="row"
          :tabindex="scheduler.tabTargetId.value === entry.id ? 0 : -1"
          :aria-rowindex="entry.index + 2"
          :aria-selected="scheduler.isSelected(entry.id)"
          :aria-labelledby="`${idFor(entry, 'title')} ${idFor(entry, 'time')}`"
          :aria-describedby="rowDescribedBy(entry)"
          :style="place"
          v-on="dragListeners(entry)"
          @keydown="scheduler.onRowKeydown(entry, $event)"
          @focus="scheduler.onRowFocus(entry.id, $event)"
          @click="scheduler.onRowClick(entry.id, $event)"
        >
          <div data-part="event">
            <div :id="idFor(entry, 'title')" role="rowheader" data-part="title">
              <slot name="event" v-bind="scheduler.slotProps(entry, view)">{{
                entry.event.title
              }}</slot>
            </div>
            <div data-part="event-details">
              <div
                role="gridcell"
                data-part="time"
                :aria-readonly="
                  scheduler.isEditable(entry.event) ? undefined : 'true'
                "
              >
                <span v-if="seenTime === time" :id="idFor(entry, 'time')">{{
                  time
                }}</span>
                <!-- One box for both texts, so a stylesheet finds the time in
                     the same place. -->
                <span v-else
                  ><span aria-hidden="true">{{ seenTime }}</span
                  >{{ ' '
                  }}<span
                    :id="idFor(entry, 'time')"
                    :style="visuallyHiddenStyle"
                    >{{ time }}</span
                  ></span
                >
                <template v-if="scheduler.statusText(entry.id) !== undefined"
                  >{{ ' '
                  }}<span
                    :id="idFor(entry, 'status')"
                    data-part="event-status"
                    >{{ scheduler.statusText(entry.id) }}</span
                  ></template
                >
                <button
                  v-if="scheduler.isEditable(entry.event)"
                  type="button"
                  tabindex="-1"
                  class="ghost-button"
                  data-part="reschedule-button"
                  data-tone="neutral"
                  data-size="sm"
                  @click="scheduler.openReschedule(entry.id)"
                >
                  {{ text.rescheduleButton
                  }}<GhostVisuallyHidden>{{
                    ' ' + text.rescheduleButtonContext(entry.event)
                  }}</GhostVisuallyHidden>
                </button>
                <button
                  v-if="scheduler.selectable.value"
                  type="button"
                  tabindex="-1"
                  class="ghost-button"
                  data-part="select-button"
                  data-tone="neutral"
                  data-size="sm"
                  :aria-pressed="
                    scheduler.isSelected(entry.id) ? 'true' : 'false'
                  "
                  :aria-label="text.selectButton(entry.event)"
                  @click="scheduler.toggleSelection(entry.id)"
                >
                  <!-- Short visible text so the toggle fits a narrow block or
                       agenda item; the aria-label keeps the full "Select
                       Workshop" name, which starts with this text (WCAG 2.5.3
                       Label in Name). A visually hidden suffix, as on
                       Reschedule, would break existing selectButton overrides
                       that already include the title. -->
                  {{ text.selectButtonLabel }}
                </button>
              </div>
              <div
                v-if="scheduler.resources.value"
                :id="idFor(entry, 'resource')"
                role="gridcell"
                data-part="resource"
                :style="resourceStyle"
              >
                {{ scheduler.shownResource(entry)?.title }}
              </div>
              <div
                :id="idFor(entry, 'overlaps')"
                role="gridcell"
                data-part="overlaps"
              >
                {{ overlapsText(entry) }}
              </div>
            </div>
          </div>
          <!-- A pointer target only, at the end of the block. The keyboard
               path is the editor's Duration field (spec "Changing the
               length"), so the edge is not focusable and not exposed. -->
          <div
            v-if="later.length === 0 && scheduler.hasEndEdge(entry)"
            aria-hidden="true"
            data-part="end-edge"
          />
        </div>
        <!-- The same event in later days, for the eye and the pointer. -->
        <div
          v-for="(piece, index) in later"
          :key="piece.column"
          v-bind="{ ...consumerAttrs(entry), ...stateAttrs(entry) }"
          aria-hidden="true"
          data-part="continuation"
          :style="piece.style"
          v-on="dragListeners(entry)"
          @click="scheduler.onRowClick(entry.id, $event)"
        >
          <div data-part="event">
            <div data-part="title">{{ entry.event.title }}</div>
          </div>
          <div
            v-if="index === later.length - 1 && scheduler.hasEndEdge(entry)"
            data-part="end-edge"
          />
        </div>
      </template>
      <div v-if="isEmpty" role="row" aria-rowindex="2" data-part="row">
        <div :id="idOf('empty')" role="gridcell" data-part="empty">
          <slot name="empty" />
        </div>
      </div>
    </div>
    <div
      v-else
      ref="surface"
      v-bind="surfaceAttrs"
      role="region"
      tabindex="0"
      data-part="agenda"
    >
      <template v-if="layout.validRange">
        <section
          v-for="(day, dayIndex) in layout.days"
          :key="day.key"
          tabindex="-1"
          :aria-labelledby="dayHeadingId(day.key)"
          data-part="day"
          :data-day="day.key"
        >
          <component
            :is="headingTag"
            :id="dayHeadingId(day.key)"
            data-part="day-heading"
            >{{ format.calendarDate(day.date) }}</component
          >
          <ul
            v-if="shadedLists[dayIndex]?.length"
            role="list"
            :aria-label="text.shadedIntervals"
            data-part="shaded-list"
          >
            <li v-for="(line, index) in shadedLists[dayIndex]" :key="index">
              {{ line }}
            </li>
          </ul>
          <ul
            v-if="day.entries.length + allDayOn(day).length > 0"
            data-part="day-events"
          >
            <li
              v-for="{ event } in allDayOn(day)"
              :key="event.id"
              data-part="all-day-event"
            >
              <span data-part="title"
                ><slot name="allDayEvent" :event="event">{{
                  event.title
                }}</slot></span
              >{{ ' '
              }}<span data-part="time">{{
                text.allDayDates(event, format)
              }}</span>
            </li>
            <li
              v-for="entry in day.entries"
              :key="entry.id"
              v-bind="consumerAttrs(entry)"
              tabindex="-1"
              data-part="item"
              :data-event-id="entry.id"
              :data-editable="flag(scheduler.isEditable(entry.event))"
              :data-selected="flag(scheduler.isSelected(entry.id))"
              :data-pending="flag(scheduler.outstanding.value.has(entry.id))"
              :data-reschedule-error="
                flag(scheduler.lateErrors.value.has(entry.id))
              "
              :data-overlapping="flag(entry.overlaps.length > 0)"
              :data-clipped-start="flag(entry.clippedStart)"
              :data-clipped-end="flag(entry.clippedEnd)"
            >
              <div data-part="title">
                <slot
                  name="event"
                  v-bind="scheduler.slotProps(entry, 'agenda')"
                  >{{ entry.event.title }}</slot
                >
              </div>
              <div data-part="time">
                {{ scheduler.timeText(entry.event, day.date) }}
              </div>
              <div v-if="scheduler.resources.value" data-part="resource">
                {{ scheduler.shownResource(entry)?.title }}
              </div>
              <div v-if="entry.overlaps.length > 0" data-part="overlaps">
                {{ overlapsText(entry) }}
              </div>
              <div
                v-if="scheduler.statusText(entry.id) !== undefined"
                :id="idFor(entry, 'status')"
                data-part="event-status"
              >
                {{ scheduler.statusText(entry.id) }}
              </div>
              <button
                v-if="scheduler.isEditable(entry.event)"
                type="button"
                class="ghost-button"
                data-part="reschedule-button"
                data-tone="neutral"
                data-size="sm"
                :aria-describedby="
                  scheduler.statusText(entry.id) !== undefined
                    ? idFor(entry, 'status')
                    : undefined
                "
                @click="scheduler.openReschedule(entry.id)"
              >
                {{ text.rescheduleButton
                }}<GhostVisuallyHidden>{{
                  ' ' + text.rescheduleButtonContext(entry.event)
                }}</GhostVisuallyHidden>
              </button>
              <button
                v-if="scheduler.selectable.value"
                type="button"
                class="ghost-button"
                data-part="select-button"
                data-tone="neutral"
                data-size="sm"
                :aria-pressed="
                  scheduler.isSelected(entry.id) ? 'true' : 'false'
                "
                :aria-label="text.selectButton(entry.event)"
                @click="scheduler.toggleSelection(entry.id)"
              >
                {{ text.selectButtonLabel }}
              </button>
            </li>
          </ul>
          <div v-else data-part="empty-day">
            <slot name="emptyDay" :date="day.date">{{ text.emptyDay }}</slot>
          </div>
        </section>
      </template>
      <div v-else data-part="empty"><slot name="empty" /></div>
    </div>
    <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">{{
      scheduler.rootStatus.value
    }}</GhostVisuallyHidden>
    <GhostDialog :open="editorOpen" @update:open="onEditorOpenChange">
      <GhostDialogOverlay v-if="editorOpen" :portal-to="portalTo" />
      <GhostDialogContent
        v-if="scheduler.editor.value && scheduler.editorRecord.value"
        :portal-to="portalTo"
        :data-scheduler-editor="baseId"
        data-scheduler-part="editor"
        :aria-describedby="`${idOf('editor-current')} ${idOf('editor-zone')}`"
        :initial-focus="initialFocus"
        :return-focus="scheduler.editorReturnElement"
      >
        <GhostDialogTitle>{{
          text.editorTitle(scheduler.editorRecord.value)
        }}</GhostDialogTitle>
        <GhostDialogDescription>
          <span :id="idOf('editor-current')">{{
            text.editorCurrent(scheduler.editorRecord.value, format)
          }}</span>
          {{ ' ' }}
          <span :id="idOf('editor-zone')">{{ zoneLabel }}</span>
        </GhostDialogDescription>
        <form novalidate @submit="onEditorSubmit">
          <GhostField
            :invalid="
              scheduler.editor.value.errors.date !== undefined
                ? true
                : undefined
            "
            :disabled="pendingOpen"
            data-scheduler-part="date-field"
          >
            <GhostFieldLabel>{{ text.fieldDate }}</GhostFieldLabel>
            <!-- Re-created when a rewrite meets text the picker could not
                 commit; see pickerKey. -->
            <GhostDatePicker
              :key="pickerKey"
              :model-value="scheduler.editor.value.date"
              :locale="resolvedLocale"
              :format-hint="text.dateFormatHint"
              :validation-message="pickerMessage"
              :disabled="pendingOpen"
              @update:model-value="scheduler.setDraftDate($event)"
            >
              <template #default="picker">
                <div class="ghost-input-group">
                  <GhostFieldControl v-slot="field">
                    <GhostDatePickerInput
                      v-bind="field"
                      :data-scheduler-date-state="dateState(picker)"
                      :data-scheduler-date-open="picker.open ? '' : undefined"
                      @keydown="onDateKeydown($event, picker)"
                    />
                  </GhostFieldControl>
                  <GhostDatePickerTrigger
                    :aria-label="text.datePickerTrigger"
                  />
                </div>
                <GhostDatePickerContent
                  :offset="BUILT_IN_POPUP_OFFSET"
                  :aria-label="text.datePickerDialog"
                  :close-label="text.datePickerClose"
                  :portal-to="portalTo"
                >
                  <GhostDatePickerCalendar>
                    <GhostCalendarHeader :aria-label="text.calendarNavigation">
                      <GhostCalendarPrevButton
                        :aria-label="text.calendarPrevious"
                        >{{ text.calendarPrevious }}</GhostCalendarPrevButton
                      >
                      <GhostCalendarHeading />
                      <GhostCalendarNextButton
                        :aria-label="text.calendarNext"
                        >{{ text.calendarNext }}</GhostCalendarNextButton
                      >
                    </GhostCalendarHeader>
                    <GhostCalendarGrid />
                  </GhostDatePickerCalendar>
                </GhostDatePickerContent>
              </template>
            </GhostDatePicker>
            <GhostFieldError v-slot="{ message }">{{
              scheduler.editor.value.errors.date ?? message
            }}</GhostFieldError>
          </GhostField>
          <GhostField
            :invalid="
              scheduler.editor.value.errors.time !== undefined
                ? true
                : undefined
            "
            :disabled="pendingOpen"
            data-scheduler-part="time-field"
          >
            <GhostFieldLabel>{{ text.fieldTime }}</GhostFieldLabel>
            <GhostFieldDescription>{{ text.timeHint }}</GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                type="text"
                inputmode="text"
                autocomplete="off"
                :model-value="scheduler.editor.value.timeText"
                @update:model-value="
                  scheduler.setDraftTimeText(String($event ?? ''))
                "
                @blur="scheduler.onTimeBlur()"
              />
            </GhostFieldControl>
            <GhostFieldError>{{
              scheduler.editor.value.errors.time
            }}</GhostFieldError>
          </GhostField>
          <GhostField
            v-if="occurrenceOptions.length > 0"
            :invalid="
              scheduler.editor.value.errors.occurrence !== undefined
                ? true
                : undefined
            "
            :disabled="pendingOpen"
            data-scheduler-part="occurrence-field"
          >
            <GhostFieldLabel :id="idOf('occurrence-label')">{{
              occurrenceLabel
            }}</GhostFieldLabel>
            <!-- Always controlled: '' names no option, so a cleared choice
                 shows no selection without switching to uncontrolled. -->
            <GhostFieldControl v-slot="field">
              <GhostRadioGroup
                v-bind="field"
                :aria-labelledby="idOf('occurrence-label')"
                :model-value="scheduler.editor.value.occurrence ?? ''"
                @update:model-value="scheduler.setOccurrence($event)"
                @keydown="onOccurrenceKeydown"
              >
                <label
                  v-for="option in occurrenceOptions"
                  :key="option.value"
                  data-part="occurrence-option"
                >
                  <GhostRadioGroupItem :value="option.value" />
                  {{ option.label }}
                </label>
              </GhostRadioGroup>
            </GhostFieldControl>
            <GhostFieldError>{{
              scheduler.editor.value.errors.occurrence
            }}</GhostFieldError>
          </GhostField>
          <!-- A length in elapsed minutes, not an end time, because minutes
               always name one instant (spec S17). Enter submits the form. -->
          <GhostField
            v-if="scheduler.editorResizable.value"
            :invalid="
              scheduler.editor.value.errors.duration !== undefined
                ? true
                : undefined
            "
            :disabled="pendingOpen"
            data-scheduler-part="duration-field"
          >
            <GhostFieldLabel>{{ text.fieldDuration }}</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                :model-value="scheduler.editor.value.durationText"
                @update:model-value="
                  scheduler.setDraftDurationText(String($event ?? ''))
                "
                @blur="scheduler.onDurationBlur()"
              />
            </GhostFieldControl>
            <GhostFieldError>{{
              scheduler.editor.value.errors.duration
            }}</GhostFieldError>
          </GhostField>
          <!-- A native select, so it adds little to every scheduler (S27). -->
          <GhostField
            v-if="scheduler.editorReassignable.value"
            :disabled="pendingOpen"
            data-scheduler-part="resource-field"
          >
            <GhostFieldLabel>{{ text.columnResource }}</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <select
                :id="field.id"
                class="ghost-input"
                :disabled="field.disabled"
                @change="onResourceChange"
              >
                <option
                  v-for="option in scheduler.resources.value"
                  :key="option.id"
                  :value="option.id"
                  :selected="option.id === scheduler.editor.value.resourceId"
                >
                  {{ option.title }}
                </option>
              </select>
            </GhostFieldControl>
          </GhostField>
          <GhostInlineAlert
            v-if="endsAtText !== undefined"
            :id="idOf('ends-at')"
            announce="off"
            data-scheduler-part="ends-at"
          >
            <template #message>{{ endsAtText }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="draftOverlapsText !== undefined"
            :id="idOf('draft-overlaps')"
            announce="off"
            data-scheduler-part="draft-overlaps"
          >
            <template #message>{{ draftOverlapsText }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="scheduler.draftNote.value !== undefined"
            :id="idOf('draft-outside-range')"
            announce="off"
            data-tone="warning"
            data-scheduler-part="draft-outside-range"
          >
            <template #message>{{ scheduler.draftNote.value }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="scheduler.editor.value.error !== undefined"
            :id="idOf('rejection')"
            announce="off"
            data-tone="danger"
            data-scheduler-part="reschedule-error"
          >
            <template #message>{{ scheduler.editor.value.error }}</template>
          </GhostInlineAlert>
          <GhostButton
            type="button"
            data-scheduler-part="cancel"
            data-tone="neutral"
            @mousedown="onActionMousedown"
            @click="scheduler.dismissEditor()"
            >{{ pendingOpen ? text.close : text.cancel }}</GhostButton
          >
          <GhostButton
            type="submit"
            :loading="pendingOpen"
            :aria-describedby="saveDescribedBy"
            data-scheduler-part="save"
            @mousedown="onActionMousedown"
            @click="onSaveClick"
            >{{ pendingOpen ? text.pending : text.save }}</GhostButton
          >
        </form>
        <GhostVisuallyHidden
          role="status"
          aria-live="polite"
          data-part="status"
          >{{ scheduler.editorStatus.value }}</GhostVisuallyHidden
        >
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>
