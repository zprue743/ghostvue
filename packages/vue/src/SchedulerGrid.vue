<script setup lang="ts" generic="TEvent extends SchedulerEvent">
import type {
  SchedulerEntry,
  SchedulerEvent,
  SchedulerInterval,
  SchedulerLayout,
} from '@ghostvue/core/scheduler'
import { computed, useTemplateRef, watch } from 'vue'

import type {
  GhostSchedulerTimelineSlots,
  SchedulerResource,
  SchedulerSelectedInterval,
} from './ghost-scheduler'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useSchedulerContext } from './scheduler-context'
import type { SchedulerDayColumns } from './scheduler-days'
import {
  dayStartMarks,
  hourMarks,
  instantMs,
  repeatedOccurrence,
} from './scheduler-model'
import { OffsetText } from './scheduler-offset-text'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { useSchedulerGrid } from './use-scheduler-grid'
import {
  flag,
  useSchedulerView,
  type SchedulerAllDayItem,
} from './use-scheduler-view'

/*
 * The grid behind GhostSchedulerTimeline and GhostSchedulerDays (docs/
 * components/scheduler-spec.md, "Timeline", "Day columns" and "Resource
 * columns"). Without `days` there is one column of elapsed time, or one for
 * each resource. With it there is one for each local date on a shared clock
 * axis.
 *
 * Layout is left to CSS: events, hour labels and markers carry elapsed
 * minutes from `range.start` as custom properties that a stylesheet
 * multiplies by `--ghost-scheduler-hour-size / 60`, so markup contains no
 * measured pixels and is identical on the server and the client.
 *
 * Built-in controls carry the class and attributes of their standalone
 * themed component, so a theme scope styles them like that component, as
 * on the Gantt chart and the board: Reschedule and Select are small neutral
 * `ghost-button`s (they sit in an event). They stay plain `<button>` elements
 * rather than the headless GhostButton, which would add `data-part="root"`
 * beside their documented part names. None of them sets `data-themed`, which
 * would theme them on unthemed pages too.
 */
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  /** The public part, for the error without a root. */
  part: string
  /** Makes the axis of day columns. */
  days?: (
    layout: SchedulerLayout<SchedulerEvent>,
    timeZone: string,
  ) => SchedulerDayColumns
}>()

defineSlots<GhostSchedulerTimelineSlots<TEvent>>()

const scheduler = useSchedulerContext<TEvent>(props.part)
const {
  props: root,
  messages: text,
  format,
  layout,
  resources,
  idOf,
} = scheduler
const surface = useTemplateRef<HTMLElement>('surface')
const head = useTemplateRef<HTMLElement>('head')

const grid = useSchedulerGrid(scheduler, { days: props.days, surface, head })
const { shown, days: dayColumns, drag, draw } = grid
const view = useSchedulerView(scheduler, surface)
const { idFor, shaded, allDay } = view

const isEmpty = computed(() => layout.value.entries.length === 0)

/*
 * The timeline and the day columns take each other's place, so a change
 * between them keeps the scroll position. At once, before the focus goes to an
 * event in the new grid.
 */
watch(
  surface,
  (element) => {
    if (element) Object.assign(element, scheduler.gridScroll())
  },
  { flush: 'sync' },
)

/*
 * Behavioral inline styles of an event body with a drag target (spec
 * "Touch", "Rendering and customization"): scrolling stays available before
 * activation, and a long press selects no text and opens no callout. Not
 * theming hooks.
 */
const DRAG_STYLE: Readonly<Record<string, string>> = {
  'touch-action': 'pan-x pan-y',
  'user-select': 'none',
  '-webkit-user-select': 'none',
  '-webkit-touch-callout': 'none',
}

// ---- Axis -----------------------------------------------------------------------------

/* A place on the axis, in the column that has it when there are day columns. */
interface AxisPlace {
  readonly column?: number
  readonly offset: number
  readonly length?: number
}

/* Where the grid shows an instant, if it does. */
function placeOf(ms: number): AxisPlace | undefined {
  if (dayColumns.value) return dayColumns.value.place(ms)
  const { validRange, startMs, endMs } = layout.value
  return validRange && ms >= startMs && ms < endMs
    ? { offset: (ms - startMs) / 60_000 }
    : undefined
}

/* A clock change is marked where the time that it skips starts. */
function changePlace(ms: number): AxisPlace {
  const place = placeOf(ms) ?? { offset: 0 }
  const skipped = dayColumns.value?.columns[place.column ?? 0]?.missing.find(
    ({ offset, length }) => offset + length === place.offset,
  )
  return skipped ? { ...place, offset: skipped.offset } : place
}

const clockChanges = computed(() =>
  layout.value.clockChanges.map((change) => ({
    key: String(instantMs(change.at)),
    style: position(changePlace(instantMs(change.at))),
    direction: change.direction,
    text: text.value.clockChange(change, format.value),
  })),
)

const nowPlace = computed(() =>
  root.now ? placeOf(instantMs(root.now)) : undefined,
)

const hours = computed(() =>
  (
    dayColumns.value?.hours ?? hourMarks(layout.value, scheduler.timeZone.value)
  ).map(({ offset, instant }) => ({
    key: String(instantMs(instant)),
    style: position({ offset }),
    repeated: repeatedOccurrence(instant) !== undefined,
    label: format.value.time(instant),
  })),
)

const dayStarts = computed(() =>
  // Day columns have headings instead.
  (dayColumns.value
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
  (dayColumns.value?.columns ?? []).flatMap(({ missing }, column) =>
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
  (dayColumns.value &&
    scheduler.resources.value &&
    interval.resourceId !== undefined)
    ? []
    : grid.placesOf(interval, interval.resourceId).map(position)

// ---- Columns -----------------------------------------------------------------------------

/* The days or the resources. Empty for a timeline without resources. */
const columns = computed<
  readonly {
    readonly key: string
    readonly day?: string
    readonly heading?: string
    readonly resource?: SchedulerResource
  }[]
>(
  () =>
    dayColumns.value?.columns.map(({ key, date }) => ({
      key,
      day: key,
      heading: text.value.dayHeading(date, format.value),
    })) ??
    grid.resourceColumns.value?.map((resource) => ({
      key: resource.id,
      resource,
    })) ??
    [],
)

/* The banner of an all-day event: its columns, and where it goes on. */
function bannerAttrs({ event, dates, column }: SchedulerAllDayItem) {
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
  root.now ? view.dateOf(root.now).toString() : undefined,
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

function onScroll(): void {
  scrollTogether(surface.value, head.value)
}

/* The date that the column of an interval's start names, if one does. */
const columnDateOf = (interval: SchedulerInterval) =>
  grid.columnDate(grid.placesOf(interval)[0]?.column)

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
    const preview = drag.previewOf(entry.id)
    const pieces = grid.piecesOf(entry).map((piece) => ({
      column: piece.column,
      style: {
        ...position(piece),
        '--ghost-scheduler-lane': String(piece.lane),
        '--ghost-scheduler-lanes': String(piece.lanes),
        ...(drag.hasDragTarget(entry) ? DRAG_STYLE : {}),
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
const rowAttrs = (entry: SchedulerEntry<TEvent>) => ({
  ...view.consumerAttrs(entry),
  ...view.stateAttrs(entry, grid.overlapsOf(entry)),
  'data-state': drag.previewOf(entry.id) ? 'previewing' : undefined,
  'data-resizable': flag(drag.hasEndEdge(entry)),
  'data-gesture': drag.previewGesture(entry.id),
})

const slotProps = (entry: SchedulerEntry<TEvent>) => ({
  ...view.slotProps(entry),
  view: props.days ? ('days' as const) : ('timeline' as const),
  preview: drag.previewOf(entry.id)?.interval,
  resource: grid.shownResource(entry),
  overlaps: grid.overlapsOf(entry),
})

/*
 * Listeners of an event body with a drag target. Others get none, so touch
 * over them stays passive.
 */
function dragListeners(entry: SchedulerEntry<TEvent>): Record<string, unknown> {
  if (!drag.hasDragTarget(entry)) return {}
  return {
    pointerdown: (event: PointerEvent) => {
      drag.onRowPointerDown(entry.id, event)
    },
    touchmove: grid.onTouchMove,
    contextmenu: drag.onRowContextMenu,
  }
}

/* The same for the empty timeline while spans can be drawn on it. */
const drawListeners = computed(() =>
  draw.enabled.value
    ? {
        pointerdown: draw.onPointerDown,
        touchmove: grid.onTouchMove,
        contextmenu: draw.onContextMenu,
      }
    : {},
)

/* The span being drawn (spec "Drawing a new event"). */
const draftBand = computed(() => {
  const interval = draw.interval.value
  const [style] = bandsOf(interval && { ...interval, ...draw.context.value })
  if (!interval || !style) return undefined
  return {
    style,
    text: scheduler.intervalText(interval, columnDateOf(interval)),
  }
})

function rowDescribedBy(entry: SchedulerEntry<TEvent>): string {
  const ids = [idFor(entry, 'overlaps')]
  if (resources.value) ids.unshift(idFor(entry, 'resource'))
  if (scheduler.statusText(entry.id) !== undefined)
    ids.push(idFor(entry, 'status'))
  return ids.join(' ')
}

function overlapsText(entry: SchedulerEntry<TEvent>): string {
  return text.value.overlaps(grid.overlapsOf(entry))
}

/* A column shows its resource, so there only the text for assistive technology
   is needed. */
const resourceStyle = computed(() =>
  grid.resourceColumns.value ? visuallyHiddenStyle : undefined,
)
</script>

<template>
  <template v-if="shown">
    <!-- Hidden, because the bands carry the same labels; the agenda has a list
         under each day instead. It stays out of the surface's description,
         which would read every shaded time on each entry. -->
    <ul
      v-if="shaded.length > 0"
      role="list"
      :aria-label="text.shadedIntervals"
      data-part="shaded-list"
      :style="visuallyHiddenStyle"
    >
      <li v-for="(interval, index) in shaded" :key="index">
        {{ view.shadedText(interval) }}
      </li>
    </ul>
    <ul
      v-if="!dayColumns && allDay.length > 0"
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
        v-for="({ key, heading, day, resource }, column) in columns"
        :key="key"
        aria-hidden="true"
        data-part="column-heading"
        :data-day="day"
        :data-today="flag(day !== undefined && day === today)"
        :style="{ '--ghost-scheduler-column': String(column) }"
      >
        {{ heading
        }}<slot
          v-if="resource"
          name="resource"
          :resource="resource"
          :level="1"
          :expanded="undefined"
          >{{ resource.title }}</slot
        >
      </div>
      <!-- Not in the grid, which can hold only rows. The place of a banner
           shows its dates, so their text is for a screen reader. -->
      <ul
        v-if="dayColumns && allDay.length > 0"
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
      ref="surface"
      v-bind="view.surfaceAttrs(...(isEmpty ? [idOf('empty')] : []))"
      role="grid"
      data-part="timeline"
      :tabindex="isEmpty ? 0 : undefined"
      :aria-rowcount="isEmpty ? 2 : layout.entries.length + 1"
      :aria-multiselectable="
        scheduler.selectable.value && root.selectionMode === 'multiple'
          ? 'true'
          : undefined
      "
      :style="{
        ...columnsStyle,
        '--ghost-scheduler-range-minutes': String(
          dayColumns?.minutes ?? layout.rangeMinutes,
        ),
        ...(draw.enabled.value ? DRAG_STYLE : {}),
      }"
      v-on="drawListeners"
      @scroll.passive="onScroll"
    >
      <div
        role="row"
        aria-rowindex="1"
        data-part="header"
        :style="visuallyHiddenStyle"
      >
        <span role="columnheader">{{ text.columnEvent }}</span>
        <span role="columnheader">{{ text.columnTime }}</span>
        <span v-if="resources" role="columnheader">{{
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
            ><span>{{ interval.label }}</span></span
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
          v-for="change in clockChanges"
          :key="change.key"
          data-part="clock-change"
          :data-direction="change.direction"
          :style="change.style"
          ><span><OffsetText :text="change.text" /></span
        ></span>
        <span
          v-for="(band, index) in bandsOf(scheduler.selectedInterval.value)"
          :key="index"
          data-part="selected-interval"
          :style="band"
        />
        <span
          v-if="draftBand"
          data-part="draft-interval"
          :style="draftBand.style"
          ><span>{{ draftBand.text }}</span></span
        >
        <span v-if="nowPlace" data-part="now" :style="position(nowPlace)" />
      </div>
      <template
        v-for="{ entry, place, later, time, seenTime } in blocks"
        :key="entry.id"
      >
        <div
          v-bind="rowAttrs(entry)"
          role="row"
          data-part="row"
          :tabindex="scheduler.tabTargetId.value === entry.id ? 0 : -1"
          :aria-rowindex="entry.index + 2"
          :aria-selected="scheduler.isSelected(entry.id)"
          :aria-labelledby="`${idFor(entry, 'title')} ${idFor(entry, 'time')}`"
          :aria-describedby="rowDescribedBy(entry)"
          :style="place"
          v-on="dragListeners(entry)"
          @keydown="grid.onRowKeydown(entry, $event)"
          @focus="grid.onRowFocus(entry.id, $event)"
          @click="grid.onRowClick(entry.id, $event)"
        >
          <div data-part="event">
            <div :id="idFor(entry, 'title')" role="rowheader" data-part="title">
              <slot name="event" v-bind="slotProps(entry)">{{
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
                <span v-if="seenTime === time" :id="idFor(entry, 'time')"
                  ><OffsetText :text="time"
                /></span>
                <!-- One box for both texts, so a stylesheet finds the time in
                     the same place. -->
                <span v-else
                  ><span aria-hidden="true"
                    ><OffsetText :text="seenTime" /></span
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
                v-if="resources"
                :id="idFor(entry, 'resource')"
                role="gridcell"
                data-part="resource"
                :style="resourceStyle"
              >
                {{ grid.shownResource(entry)?.title }}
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
            v-if="later.length === 0 && drag.hasEndEdge(entry)"
            aria-hidden="true"
            data-part="end-edge"
          />
        </div>
        <!-- The same event in later days, for the eye and the pointer. -->
        <div
          v-for="(piece, index) in later"
          :key="piece.column"
          v-bind="rowAttrs(entry)"
          aria-hidden="true"
          data-part="continuation"
          :style="piece.style"
          v-on="dragListeners(entry)"
          @click="grid.onRowClick(entry.id, $event)"
        >
          <div data-part="event">
            <div data-part="title">{{ entry.event.title }}</div>
          </div>
          <div
            v-if="index === later.length - 1 && drag.hasEndEdge(entry)"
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
  </template>
</template>
