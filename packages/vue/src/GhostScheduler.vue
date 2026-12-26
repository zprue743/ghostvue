<script setup lang="ts" generic="TEvent extends SchedulerEvent">
import type {
  SchedulerEntry,
  SchedulerEvent,
  SchedulerEventId,
} from '@ghostvue/core/scheduler'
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
  SchedulerView,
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

/*
 * Headless GhostScheduler (docs/components/scheduler-spec.md). App-owned,
 * timed events render in a timeline (a `grid` on an elapsed-time axis, spec
 * S2, S9) or a compact agenda (headed days of lists in a named region), in
 * one labeled display zone. Editable events offer a Reschedule action that
 * opens a modal editor; Save calls `requestReschedule` once and the
 * application answers with an outcome (spec S4). Editable timeline events
 * can also be dragged with a pointer or touch; a drop makes the same request
 * as the editor. With `resizable`, an allowed event also gets an end edge to
 * drag and a Duration field in the editor, which change its length through
 * the same request. With `startCreate`, a span can be drawn on the empty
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
    countsAsOverlap: undefined,
    eventAttrs: undefined,
    requestReschedule: undefined,
    resizable: false,
    selectedEvents: undefined,
    defaultSelectedEvents: undefined,
    selectionMode: 'single',
    selectedInterval: undefined,
    shadedIntervals: () => [],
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

const zoneId = computed(() => `${baseId.value}-zone`)
const emptyId = computed(() => `${baseId.value}-empty`)

const isEmpty = computed(() => layout.value.entries.length === 0)

const surfaceAttrs = computed(() => {
  const merged: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'class' && key !== 'style') merged[key] = value
  }
  // Both views are described by the zone label, clock changes, the selected
  // interval and the current time (spec "Semantics").
  const ids = [zoneId.value]
  if (props.view === 'timeline' && isEmpty.value) ids.push(emptyId.value)
  const described = attrs['aria-describedby']
  merged['aria-describedby'] =
    typeof described === 'string' && described.length > 0
      ? `${described} ${ids.join(' ')}`
      : ids.join(' ')
  return merged
})

const flag = (value: boolean | undefined) => (value ? '' : undefined)

/* SSR-stable IDs from the event's position in `events`; no random values. */
const idFor = (entry: SchedulerEntry<TEvent>, part: string) =>
  `${baseId.value}-${String(entry.ordinal)}-${part}`

const headingTag = computed(() => `h${String(props.headingLevel)}`)
const dayHeadingId = (key: string) => `${baseId.value}-day-${key}`

// ---- Zone description ----------------------------------------------------------------

const zoneLabel = computed(() =>
  text.value.timeZoneLabel(format.value, scheduler.timeZone.value),
)

const clockChangeTexts = computed(() =>
  layout.value.clockChanges.map((change) => ({
    key: String(instantMs(change.at)),
    offset: (instantMs(change.at) - layout.value.startMs) / 60_000,
    direction: change.direction,
    text: text.value.clockChange(change, format.value),
  })),
)

const selectedBand = computed(() =>
  props.selectedInterval
    ? clipToRange(layout.value, props.selectedInterval)
    : undefined,
)

const selectedIntervalText = computed(() =>
  props.selectedInterval
    ? text.value.selectedInterval(props.selectedInterval, format.value)
    : undefined,
)

/* The shaded intervals that meet `range`, clipped, in time order. */
const shadedBands = computed(() =>
  props.shadedIntervals
    .flatMap((interval) => {
      const band = clipToRange(layout.value, interval)
      return band ? [{ interval, ...band }] : []
    })
    .sort(
      (a, b) =>
        a.interval.start.compare(b.interval.start) ||
        a.interval.end.compare(b.interval.end),
    ),
)

const nowOffset = computed(() => {
  const now = props.now
  if (!now || !layout.value.validRange) return undefined
  const ms = instantMs(now)
  if (ms < layout.value.startMs || ms >= layout.value.endMs) return undefined
  return (ms - layout.value.startMs) / 60_000
})

const currentTimeText = computed(() =>
  props.now && nowOffset.value !== undefined
    ? text.value.currentTime(props.now, format.value)
    : undefined,
)

// ---- Axis -----------------------------------------------------------------------------

const hours = computed(() =>
  hourMarks(layout.value, scheduler.timeZone.value).map((mark) => ({
    ...mark,
    repeated: repeatedOccurrence(mark.instant) !== undefined,
    label: format.value.time(mark.instant),
  })),
)

const dayStarts = computed(() =>
  dayStartMarks(layout.value, scheduler.timeZone.value).map((mark) => ({
    ...mark,
    label: format.value.calendarDate(mark.date),
  })),
)

const position = (offset: number, length?: number) =>
  length === undefined
    ? { '--ghost-scheduler-offset': String(offset) }
    : {
        '--ghost-scheduler-offset': String(offset),
        '--ghost-scheduler-length': String(length),
      }

/*
 * A dragged event is drawn at its preview interval; lanes do not change
 * during a drag (spec "Preview"). Events with a drag target also carry the
 * behavioral touch and selection styles, which are not theming hooks.
 */
function rowStyle(entry: SchedulerEntry<TEvent>): Record<string, string> {
  const { offset, length } = scheduler.positionOf(entry)
  return {
    ...position(offset, length),
    '--ghost-scheduler-lane': String(entry.lane),
    '--ghost-scheduler-lanes': String(entry.lanes),
    ...scheduler.dragStyle(entry),
  }
}

/*
 * The names an application cannot set through `eventAttrs`: anything but
 * `class` and `data-*`, and the scheduler's own `data-*` names, on any part
 * (spec "Protected attributes").
 */
const PROTECTED_DATA =
  /^data-(?:(?:ghost|scheduler)-|(?:part|event-id|editable|resizable|selected|pending|reschedule-error|overlapping|clipped-start|clipped-end|state|gesture|repeated|direction|view|day)$)/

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
  const band = interval && clipToRange(layout.value, interval)
  return band && { ...band, text: format.value.interval(interval) }
})

function rowDescribedBy(entry: SchedulerEntry<TEvent>): string {
  const ids = [idFor(entry, 'overlaps')]
  if (scheduler.statusText(entry.id) !== undefined)
    ids.push(idFor(entry, 'status'))
  return ids.join(' ')
}

function overlapsText(entry: SchedulerEntry<TEvent>): string {
  return text.value.overlaps(scheduler.overlapsOf(entry))
}

function onSelectClick(id: SchedulerEventId): void {
  scheduler.toggleSelection(id)
}

// ---- Editor -----------------------------------------------------------------------------

const editorOpen = computed(() => scheduler.editor.value !== null)
const pendingOpen = computed(() => scheduler.editor.value?.phase === 'pending')

const editorKey = computed(() => baseId.value)
const editorCurrentId = computed(() => `${baseId.value}-editor-current`)
const editorZoneId = computed(() => `${baseId.value}-editor-zone`)
const endsAtId = computed(() => `${baseId.value}-ends-at`)
const draftOverlapsId = computed(() => `${baseId.value}-draft-overlaps`)
const draftOutsideRangeId = computed(
  () => `${baseId.value}-draft-outside-range`,
)
const rejectionId = computed(() => `${baseId.value}-rejection`)
const occurrenceLabelId = computed(() => `${baseId.value}-occurrence-label`)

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
  if (endsAtText.value !== undefined) ids.push(endsAtId.value)
  if (draftOverlapsText.value !== undefined) ids.push(draftOverlapsId.value)
  if (scheduler.draftNote.value !== undefined)
    ids.push(draftOutsideRangeId.value)
  if (scheduler.editor.value?.error !== undefined) ids.push(rejectionId.value)
  return ids.length > 0 ? ids.join(' ') : undefined
})

const occurrenceOptions = computed(() => {
  const typed = scheduler.editor.value?.typed
  if (typed?.kind !== 'repeated') return []
  return [
    {
      value: 'first' as const,
      label: text.value.occurrence(typed.first, 'first', format.value),
    },
    {
      value: 'second' as const,
      label: text.value.occurrence(typed.second, 'second', format.value),
    },
  ]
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
    if (element.dataset['schedulerEditor'] === editorKey.value) return element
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

const currentView = computed<SchedulerView>(() => props.view)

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
    :data-view="currentView"
  >
    <div :id="zoneId" data-part="time-zone">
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
    <!-- Only the agenda shows the list, because the timeline's bands carry the
         same labels. It stays out of the surface's description, which would
         read every shaded time on each entry. -->
    <ul
      v-if="shadedBands.length > 0"
      role="list"
      :aria-label="text.shadedIntervals"
      data-part="shaded-list"
      :style="currentView === 'timeline' ? visuallyHiddenStyle : undefined"
    >
      <li v-for="(band, index) in shadedBands" :key="index">
        {{ text.shadedInterval(band.interval, format) }}
      </li>
    </ul>
    <div
      v-if="currentView === 'timeline'"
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
        '--ghost-scheduler-range-minutes': String(layout.rangeMinutes),
        ...(scheduler.drawable.value ? DRAG_STYLE : {}),
      }"
      v-on="drawListeners"
    >
      <div
        role="row"
        aria-rowindex="1"
        data-part="header"
        :style="visuallyHiddenStyle"
      >
        <span role="columnheader">{{ text.columnEvent }}</span>
        <span role="columnheader">{{ text.columnTime }}</span>
        <span role="columnheader">{{ text.columnOverlaps }}</span>
      </div>
      <div aria-hidden="true" data-part="axis">
        <!-- First, so hour labels, markers and events are drawn over it. -->
        <span
          v-for="(band, index) in shadedBands"
          :key="index"
          data-part="shaded-interval"
          :style="position(band.offset, band.length)"
          >{{ band.interval.label }}</span
        >
        <span
          v-for="hour in hours"
          :key="hour.key"
          data-part="hour"
          :data-repeated="flag(hour.repeated)"
          :style="position(hour.offset)"
          >{{ hour.label }}</span
        >
        <span
          v-for="day in dayStarts"
          :key="day.key"
          data-part="day-start"
          :style="position(day.offset)"
          >{{ day.label }}</span
        >
        <span
          v-for="change in clockChangeTexts"
          :key="change.key"
          data-part="clock-change"
          :data-direction="change.direction"
          :style="position(change.offset)"
          >{{ change.text }}</span
        >
        <span
          v-if="selectedBand"
          data-part="selected-interval"
          :style="position(selectedBand.offset, selectedBand.length)"
        />
        <span
          v-if="draftBand"
          data-part="draft-interval"
          :style="position(draftBand.offset, draftBand.length)"
          >{{ draftBand.text }}</span
        >
        <span
          v-if="nowOffset !== undefined"
          data-part="now"
          :style="position(nowOffset)"
        />
      </div>
      <template v-if="!isEmpty">
        <div
          v-for="entry in layout.entries"
          :key="entry.id"
          v-bind="consumerAttrs(entry)"
          role="row"
          data-part="row"
          :data-event-id="entry.id"
          :tabindex="scheduler.tabTargetId.value === entry.id ? 0 : -1"
          :aria-rowindex="entry.index + 2"
          :aria-selected="scheduler.isSelected(entry.id)"
          :aria-labelledby="`${idFor(entry, 'title')} ${idFor(entry, 'time')}`"
          :aria-describedby="rowDescribedBy(entry)"
          :data-editable="flag(scheduler.isEditable(entry.event))"
          :data-selected="flag(scheduler.isSelected(entry.id))"
          :data-pending="flag(scheduler.outstanding.value.has(entry.id))"
          :data-reschedule-error="
            flag(scheduler.lateErrors.value.has(entry.id))
          "
          :data-overlapping="flag(scheduler.overlapsOf(entry).length > 0)"
          :data-clipped-start="flag(entry.clippedStart)"
          :data-clipped-end="flag(entry.clippedEnd)"
          :data-state="
            scheduler.isPreviewing(entry.id) ? 'previewing' : undefined
          "
          :data-resizable="flag(scheduler.hasEndEdge(entry))"
          :data-gesture="scheduler.previewGesture(entry.id)"
          :style="rowStyle(entry)"
          v-on="dragListeners(entry)"
          @keydown="scheduler.onRowKeydown(entry, $event)"
          @focus="scheduler.onRowFocus(entry.id, $event)"
          @click="scheduler.onRowClick(entry.id, $event)"
        >
          <div data-part="event">
            <div :id="idFor(entry, 'title')" role="rowheader" data-part="title">
              <slot
                name="event"
                v-bind="scheduler.slotProps(entry, 'timeline')"
                >{{ entry.event.title }}</slot
              >
            </div>
            <div data-part="event-details">
              <div
                role="gridcell"
                data-part="time"
                :aria-readonly="
                  scheduler.isEditable(entry.event) ? undefined : 'true'
                "
              >
                <span :id="idFor(entry, 'time')">{{
                  scheduler.timeText(entry)
                }}</span>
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
                  @click="onSelectClick(entry.id)"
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
            v-if="scheduler.hasEndEdge(entry)"
            aria-hidden="true"
            data-part="end-edge"
          />
        </div>
      </template>
      <div v-else role="row" aria-rowindex="2" data-part="row">
        <div :id="emptyId" role="gridcell" data-part="empty">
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
          v-for="day in layout.days"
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
          <ul v-if="day.entries.length > 0" data-part="day-events">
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
                {{ scheduler.timeText(entry, day.date) }}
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
                @click="onSelectClick(entry.id)"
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
        :data-scheduler-editor="editorKey"
        data-scheduler-part="editor"
        :aria-describedby="`${editorCurrentId} ${editorZoneId}`"
        :initial-focus="initialFocus"
        :return-focus="scheduler.editorReturnElement"
      >
        <GhostDialogTitle>{{
          text.editorTitle(scheduler.editorRecord.value)
        }}</GhostDialogTitle>
        <GhostDialogDescription>
          <span :id="editorCurrentId">{{
            text.editorCurrent(scheduler.editorRecord.value, format)
          }}</span>
          {{ ' ' }}
          <span :id="editorZoneId">{{ zoneLabel }}</span>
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
                <GhostFieldControl v-slot="field">
                  <GhostDatePickerInput
                    v-bind="field"
                    :data-scheduler-date-state="dateState(picker)"
                    :data-scheduler-date-open="picker.open ? '' : undefined"
                    @keydown="onDateKeydown($event, picker)"
                  />
                </GhostFieldControl>
                <GhostDatePickerTrigger :aria-label="text.datePickerTrigger" />
                <GhostDatePickerContent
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
            <GhostFieldLabel :id="occurrenceLabelId">{{
              occurrenceLabel
            }}</GhostFieldLabel>
            <!-- Always controlled: '' names no option, so a cleared choice
                 shows no selection without switching to uncontrolled. -->
            <GhostFieldControl v-slot="field">
              <GhostRadioGroup
                v-bind="field"
                :aria-labelledby="occurrenceLabelId"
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
          <GhostInlineAlert
            v-if="endsAtText !== undefined"
            :id="endsAtId"
            announce="off"
            data-scheduler-part="ends-at"
          >
            <template #message>{{ endsAtText }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="draftOverlapsText !== undefined"
            :id="draftOverlapsId"
            announce="off"
            data-scheduler-part="draft-overlaps"
          >
            <template #message>{{ draftOverlapsText }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="scheduler.draftNote.value !== undefined"
            :id="draftOutsideRangeId"
            announce="off"
            data-tone="warning"
            data-scheduler-part="draft-outside-range"
          >
            <template #message>{{ scheduler.draftNote.value }}</template>
          </GhostInlineAlert>
          <GhostInlineAlert
            v-if="scheduler.editor.value.error !== undefined"
            :id="rejectionId"
            announce="off"
            data-tone="danger"
            data-scheduler-part="reschedule-error"
          >
            <template #message>{{ scheduler.editor.value.error }}</template>
          </GhostInlineAlert>
          <GhostButton
            type="submit"
            :loading="pendingOpen"
            :aria-describedby="saveDescribedBy"
            data-scheduler-part="save"
            @mousedown="onActionMousedown"
            @click="onSaveClick"
            >{{ pendingOpen ? text.pending : text.save }}</GhostButton
          >
          <GhostButton
            type="button"
            data-scheduler-part="cancel"
            data-tone="neutral"
            @mousedown="onActionMousedown"
            @click="scheduler.dismissEditor()"
            >{{ pendingOpen ? text.close : text.cancel }}</GhostButton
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
