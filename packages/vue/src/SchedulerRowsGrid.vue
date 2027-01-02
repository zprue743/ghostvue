<script setup lang="ts">
import type {
  SchedulerEvent,
  SchedulerInterval,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import type { ZonedDateTime } from '@internationalized/date'
import {
  computed,
  nextTick,
  useTemplateRef,
  watch,
  type CSSProperties,
  type Slot,
} from 'vue'

import { fadeIn, leaveBehind, readMotion } from './chart-motion'
import { useSchedulerContext } from './scheduler-context'
import { DRAG_STYLE } from './scheduler-gesture'
import { clipToRange, instantMs } from './scheduler-model'
import { dayBounds, inLanes, type LaneBand } from './scheduler-rows'
import { createTickLabels, joinHours } from './scheduler-rows-header'
import {
  SlotContent,
  TimeMarks,
  type SchedulerRowsGrid,
  type SchedulerRowsState,
  type TimeMark,
} from './scheduler-rows-state'
import SchedulerRowsRow from './SchedulerRowsRow.vue'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { useSchedulerRowsDetails } from './use-scheduler-rows-details'
import { useSchedulerRowsFocus } from './use-scheduler-rows-focus'
import { useSchedulerRowsGestures } from './use-scheduler-rows-gestures'
import {
  useSchedulerRowsWindow,
  type SchedulerRowsWindow,
} from './use-scheduler-rows-window'
import { flag, useSchedulerView } from './use-scheduler-view'

/*
 * The grid behind GhostSchedulerRows (docs/components/scheduler-spec.md, "Rows").
 * One element scrolls in both directions. In it is one element as wide as the
 * range, and everything there are many of has its place in it as a share of the
 * range, so a zoom changes one width.
 *
 * As in the other views, times are elapsed minutes in custom properties, and a
 * stylesheet makes lengths of them. The markup has no measured pixels but the
 * ones that the application chose with the zoom, so server and client agree.
 */
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  state: SchedulerRowsState
  eventSlot: Slot | undefined
  resourceSlot: Slot | undefined
  allDaySlot: Slot | undefined
}>()

// The view belongs to one feature, which the root reads once.
const { state } = props
const { axis, models, surface, timeline } = state
const scheduler = useSchedulerContext<SchedulerEvent>('GhostSchedulerRows')
const { messages: text, format, layout, idOf, props: root } = scheduler

const header = useTemplateRef<HTMLElement>('header')
const probes = useTemplateRef<HTMLElement>('probes')
const content = useTemplateRef<HTMLElement>('content')

// ---- Focus, window and details -----------------------------------------------------------

/* Each needs the other: a key moves the window, which keeps the focus mounted. */
const focus = useSchedulerRowsFocus(scheduler, state, () => rowsWindow)
const rowsWindow: SchedulerRowsWindow = useSchedulerRowsWindow({
  state,
  header,
  content,
  probes,
  pinned: () =>
    [focus.tabStop.value, focus.focused.value].flatMap(
      (target) => focus.rowOf(target)?.index ?? [],
    ),
  onRest: focus.onRest,
})
const details = useSchedulerRowsDetails({
  scheduler,
  state,
  header,
  focused: focus.focused,
  targetAt: focus.targetAt,
})

// ---- Places on the axis ------------------------------------------------------------------

const position = (from: number, length?: number): Record<string, string> => ({
  '--ghost-scheduler-offset': String(from),
  ...(length === undefined
    ? {}
    : { '--ghost-scheduler-length': String(length) }),
})

const laneStyle = ({ from, to, lane, room }: LaneBand) => ({
  ...position(from, to - from),
  '--ghost-scheduler-lane': String(lane),
  // For a title that does not fit in its bar.
  '--ghost-scheduler-room': String(room),
})

const gestures = useSchedulerRowsGestures({
  scheduler,
  state,
  header,
  content,
  rowsWindow,
  position,
  laneStyle,
})

// ---- The view ----------------------------------------------------------------------------

const shown = scheduler.addView({
  name: 'rows',
  surface,
  scrollTo: (instant) => {
    axis.scrollTo(instant, true)
  },
  focus: focus.focus,
  remember: focus.remember,
  dragActive: gestures.dragActive,
  cancelDrag: gestures.cancelDrag,
  resourceAt: (element) => {
    const target = focus.targetAt(element)
    return target?.kind === 'heading' ? target.id : undefined
  },
})
state.focusResource = focus.focusResource
const view = useSchedulerView(scheduler, surface, () => models.value)
const { shaded, allDay } = view

// ---- Bands and lines ----------------------------------------------------------------------

/* Without a resource, a time belongs to all rows. */
function bandsOf(resourceId: SchedulerResourceId | undefined): TimeMark[] {
  const bandOf = (
    part: string,
    interval: SchedulerInterval & { readonly resourceId?: SchedulerResourceId },
    label?: string,
    key = '',
  ) => {
    const place =
      interval.resourceId === resourceId
        ? clipToRange(layout.value, interval)
        : undefined
    return place
      ? [
          {
            key: part + key,
            part,
            label,
            style: position(place.offset, place.length),
          },
        ]
      : []
  }
  const selected = scheduler.selectedInterval.value
  return [
    ...shaded.value.flatMap((interval, at) =>
      bandOf('shaded-interval', interval, interval.label, String(at)),
    ),
    ...(selected ? bandOf('selected-interval', selected) : []),
  ]
}

/** The axis counts in days, and everything here in whole minutes. */
const toMinutes = (days: number) => Math.round(days * 1440)

const labelOf = computed(() =>
  createTickLabels(
    scheduler.locale(),
    scheduler.timeZone.value,
    text.value,
    format.value,
  ),
)
const ticks = computed(() => {
  const { top, bottom } = axis.headers.value
  const zoom = axis.zoom.value
  const toCells = (row: typeof top, isTop: boolean) =>
    row.map((tick) => ({
      key: String(tick.from),
      unit: tick.unit,
      label: labelOf.value(tick, isTop, zoom),
      style: position(
        toMinutes(tick.from),
        toMinutes(tick.to) - toMinutes(tick.from),
      ),
    }))
  return {
    top: toCells(top, true),
    bottom: toCells(joinHours(bottom, zoom), false),
  }
})

/* Units of time take each other's place at some zoom. */
watch(
  () => [ticks.value.top, ticks.value.bottom].map((row) => row[0]?.unit).join(),
  () => {
    const { value: dates } = header
    const motion = surface.value && readMotion(surface.value)
    if (!dates || !motion) return
    const leave = leaveBehind([dates], motion.fade, true)
    void nextTick(() => {
      fadeIn([dates], motion.fade)
      leave(content.value)
    })
  },
)

/* What is behind the rows. */
const marks = computed<TimeMark[]>(() => {
  const { top, bottom } = axis.headers.value
  const at = (instant: ZonedDateTime) =>
    position((instantMs(instant) - layout.value.startMs) / 60_000)
  return [
    ...bandsOf(undefined),
    // For each unit of the lower header row, and for each day over hours.
    ...[...bottom, ...top.filter(({ unit }) => unit === 'day')].map(
      ({ unit, from }) => ({
        key: unit + String(from),
        part: unit === 'hour' ? 'hour' : 'day-start',
        style: position(toMinutes(from)),
      }),
    ),
    ...layout.value.clockChanges.map((change) => ({
      key: change.at.toString(),
      part: 'clock-change',
      direction: change.direction,
      style: at(change.at),
      label: text.value.clockChange(change, format.value),
    })),
    ...(root.now && scheduler.inRange(root.now)
      ? [{ key: 'now', part: 'now', style: at(root.now) }]
      : []),
  ]
})

/* The banners of the all-day events, each in the first line that is free. */
const banners = computed(() => {
  const { days, rangeMinutes } = layout.value
  const first = days[0]?.date
  const last = days.at(-1)?.date
  const bounds = dayBounds(timeline.value)
  const { lanes, bands } = inLanes(
    allDay.value.map(({ event, dates, column }) => ({
      event,
      from: bounds[column] ?? 0,
      to: bounds[column + dates.length] ?? rangeMinutes,
    })),
    rangeMinutes,
  )
  return {
    lanes,
    shown: bands.map(({ event, ...band }) => ({
      event,
      attrs: {
        'data-clipped-start': flag(first && event.start.compare(first) < 0),
        'data-clipped-end': flag(last && event.end.compare(last) > 0),
        style: laneStyle(band),
      },
    })),
  }
})

// ---- Rows ----------------------------------------------------------------------------------

const columnCount = computed(() =>
  models.value.reduce((most, { events }) => Math.max(most, events.length), 0),
)

const surfaceStyle = computed<CSSProperties>(() => ({
  // Of the banners, and each row has its own.
  '--ghost-scheduler-lanes': String(banners.value.lanes),
  '--ghost-scheduler-range-minutes': String(layout.value.rangeMinutes),
  '--ghost-scheduler-row-lane': `var(--ghost-scheduler-row-lane-size, ${
    state.wholeDays.value ? '1.75rem' : '2.5rem'
  })`,
  // The first visible row is kept in place here, and not by the browser.
  overflowAnchor: 'none',
  ...(gestures.canDraw.value ? DRAG_STYLE : {}),
}))

/* As high as these rows, which are not mounted. */
const spaceOf = (rows: readonly { readonly lanes: number }[]) => ({
  'aria-hidden': true,
  'data-virtual-spacer': '',
  style: {
    '--ghost-scheduler-rows': String(rows.length),
    '--ghost-scheduler-lanes': String(
      rows.reduce((sum, { lanes }) => sum + lanes, 0),
    ),
  },
})

function onPointerdown(event: PointerEvent): void {
  focus.endRun()
  gestures.onPointerdown(event)
}

/* What every row needs. The same object for all renders. */
const grid: SchedulerRowsGrid = {
  scheduler,
  state,
  view,
  focus,
  details,
  gestures,
  shownTime: rowsWindow.shownTime,
  isSettled: rowsWindow.isSettled,
  position,
  laneStyle,
  bandsOf,
}
</script>

<template>
  <template v-if="shown">
    <!-- Hidden, because the bands carry the same texts. -->
    <ul
      v-if="shaded.length > 0"
      role="list"
      :aria-label="text.shadedIntervals"
      data-part="shaded-list"
      :style="visuallyHiddenStyle"
    >
      <li v-for="(interval, at) in shaded" :key="at">
        {{ view.shadedText(interval) }}
      </li>
    </ul>
    <!-- Not in the grid, which can hold only rows. -->
    <ul
      v-if="allDay.length > 0"
      role="list"
      :aria-label="text.allDayEvents"
      data-part="all-day-list"
      :style="visuallyHiddenStyle"
    >
      <li v-for="{ event } in allDay" :key="event.id">
        <!-- In an element: Vue can't tell its text from the space after it in the
             HTML of a server. -->
        <span
          ><SlotContent
            :render="allDaySlot"
            :values="{ event }"
            :text="event.title" /></span
        >{{ ' ' }}<span>{{ text.allDayDates(event, format) }}</span>
      </li>
    </ul>
    <!-- Firefox makes an element that scrolls a Tab stop. A row or an event is the
         stop, and without them the view is. -->
    <div
      ref="surface"
      v-bind="
        view.surfaceAttrs(...(models.length === 0 ? [idOf('empty')] : []))
      "
      :role="state.hasGroups.value ? 'treegrid' : 'grid'"
      data-part="timeline"
      data-view="rows"
      :tabindex="models.length === 0 ? 0 : -1"
      :aria-rowcount="Math.max(1, models.length)"
      :aria-colcount="columnCount + 1"
      :aria-multiselectable="
        scheduler.selectable.value && root.selectionMode === 'multiple'
          ? 'true'
          : undefined
      "
      :style="surfaceStyle"
      @keydown="focus.onKeydown"
      @focusin="focus.onFocusin"
      @focusout="focus.onFocusout"
      @pointerdown="onPointerdown"
      @touchmove="gestures.onTouchmove"
      @contextmenu="gestures.onContextmenu"
      @pointerover="details.onPointerover"
      @pointerleave="details.onPointerleave"
    >
      <!-- As wide as the range. The recipe adds the headings at its start. -->
      <div
        ref="content"
        :style="{
          boxSizing: 'content-box',
          inlineSize: `${String(timeline.length * axis.zoom.value)}px`,
        }"
      >
        <div ref="header" aria-hidden="true" data-part="time-header">
          <!-- The corner over the headings. -->
          <div data-part="resource-heading" />
          <div v-for="(cells, name) in ticks" :key="name" aria-hidden="true">
            <TimeMarks :marks="cells" />
          </div>
          <div
            v-for="{ event, attrs } in banners.shown"
            :key="event.id"
            v-bind="attrs"
            data-part="all-day-event"
          >
            <div data-part="title">
              <SlotContent
                :render="allDaySlot"
                :values="{ event }"
                :text="event.title"
              />
            </div>
          </div>
        </div>
        <!-- Behind the rows. -->
        <div aria-hidden="true">
          <TimeMarks :marks="marks" />
        </div>
        <!-- As high as a row without lanes, and as one with one lane. -->
        <div
          ref="probes"
          aria-hidden="true"
          style="position: absolute; visibility: hidden"
        >
          <div
            v-for="lanes in [0, 1]"
            :key="lanes"
            v-bind="spaceOf([{ lanes }])"
          />
        </div>
        <div v-for="{ key, rows } in rowsWindow.blocks.value" :key="key">
          <template v-if="rows.some(rowsWindow.isMounted)">
            <div
              v-for="row in rows"
              :key="row.id"
              v-bind="rowsWindow.isMounted(row) ? {} : spaceOf([row])"
            >
              <SchedulerRowsRow
                v-if="rowsWindow.isMounted(row)"
                :row="row"
                :grid="grid"
                :event-slot="eventSlot"
                :resource-slot="resourceSlot"
              />
            </div>
          </template>
          <div v-else v-bind="spaceOf(rows)" />
        </div>
        <div v-if="models.length === 0" role="row" aria-rowindex="1">
          <div :id="idOf('empty')" role="gridcell" data-part="empty">
            <slot />
          </div>
        </div>
      </div>
    </div>
  </template>
</template>
