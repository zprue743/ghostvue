<script setup lang="ts">
import type { SchedulerEventId } from '@ghostvue/core/scheduler'
import { toCalendarDate } from '@internationalized/date'
import { computed, type Ref, type Slot } from 'vue'

import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { DRAG_STYLE } from './scheduler-gesture'
import { inZone } from './scheduler-model'
import { OffsetText } from './scheduler-offset-text'
import type { PlacedEvent, RowBand } from './scheduler-rows'
import {
  SlotContent,
  TimeMarks,
  type RowModel,
  type SchedulerRowsGrid,
} from './scheduler-rows-state'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import type { RowTarget } from './use-scheduler-rows-focus'
import { flag } from './use-scheduler-view'

/*
 * One row of GhostSchedulerRows: the heading of a resource and its events. A
 * component of its own, so scrolling mounts new rows and leaves the others alone.
 */
const props = defineProps<{
  row: RowModel
  grid: SchedulerRowsGrid
  eventSlot: Slot | undefined
  resourceSlot: Slot | undefined
}>()

// The same object for the life of the view.
const {
  scheduler,
  state,
  view,
  focus,
  details,
  gestures,
  shownTime,
  isSettled,
  position,
  laneStyle,
  bandsOf,
} = props.grid
const { messages: text, format, idOf } = scheduler

const resource = computed(() => props.row.node.resource)
const headingId = (part: string) =>
  idOf(`resource-${String(props.row.node.ordinal)}-${part}`)

/* An ID of this row, or nothing, so that the others don't render for it. */
const ownId = (getId: () => string | null | undefined) =>
  computed(() => {
    const id = getId()
    return id != null && props.row.events.some(({ entry }) => entry.id === id)
      ? id
      : undefined
  })
const eventIn = ({ value: target }: Readonly<Ref<RowTarget | undefined>>) =>
  target?.kind === 'event' ? target.id : undefined
const stopId = ownId(() => eventIn(focus.tabStop))
const focusedId = ownId(() => eventIn(focus.focused))
const openId = ownId(() => details.openId.value)
const isStop = computed(() => {
  const { value: stop } = focus.tabStop
  return stop?.kind === 'heading' && stop.id === props.row.id
})

/* The same list while it has the same things, so that a scroll renders only the
 * rows where something comes or goes. */
const unlessSame = <Item,>(
  last: readonly Item[] = [],
  next: readonly Item[],
) =>
  last.length === next.length && next.every((item, at) => item === last[at])
    ? last
    : next

const isNear = ({ from, to }: RowBand) =>
  from < shownTime.value.to && to > shownTime.value.from

interface EventCell {
  readonly placed: PlacedEvent
  readonly id: SchedulerEventId
  /** Among the events of the row. */
  readonly at: number
  /**
   * With its details. An event that comes into view while people scroll has them
   * when the scroll has come to rest, because they are more than half of it.
   */
  readonly isWhole: boolean
}
/* The events near the visible time, and the one with the focus. */
const cells = computed<readonly EventCell[]>((last) =>
  unlessSame(
    last,
    props.row.events.flatMap((placed, at) => {
      const { id } = placed.entry
      const isKept = id === stopId.value || id === focusedId.value
      if (!isKept && !isNear(placed)) return []
      // It keeps its details in another lane, as while a row makes room.
      const old = last?.find((cell) => cell.id === id)
      const isWhole = old?.isWhole === true || isKept || isSettled(props.row)
      return old?.placed === placed && old.isWhole === isWhole
        ? [old]
        : [{ placed, id, at, isWhole }]
    }),
  ),
)
const hiddenBands = computed<readonly RowBand[]>((last) =>
  unlessSame(last, (props.row.hidden?.bands ?? []).filter(isNear)),
)

/* What is closed or chosen in this row only. */
const bands = computed(() => bandsOf(props.row.id))
/* The place of a dragged event, or a time that is drawn. */
const mark = computed(() => gestures.markIn(props.row.id))

// ---- Dragging ------------------------------------------------------------------------------

const { drag } = gestures
const draggedId = ownId(() => drag.preview.value?.id)
const previewOf = ({ entry }: PlacedEvent) =>
  draggedId.value === entry.id ? drag.preview.value : undefined

/* Whether each cell has a start edge and an end edge. */
const edges = computed<readonly boolean[]>((last) =>
  unlessSame(
    last,
    cells.value.flatMap(({ placed: { entry } }) => [
      drag.hasEdge(entry, 'start'),
      drag.hasEdge(entry, 'end'),
    ]),
  ),
)
/* In the order of a cell, so that the end edge is over the start edge. */
const edgesAt = (cell: number) =>
  (['start', 'end'] as const).filter((_, at) => edges.value[cell * 2 + at])

const rowAttrs = computed(() => {
  const { node, index, expanded, lanes } = props.row
  return {
    'aria-rowindex': index + 1,
    ...(state.hasGroups.value
      ? {
          'aria-level': node.level,
          'aria-expanded': expanded,
          'aria-setsize': node.siblings.length,
          'aria-posinset': node.siblings.indexOf(node) + 1,
        }
      : {}),
    style: {
      '--ghost-scheduler-lanes': String(lanes),
      ...(state.hasGroups.value && {
        '--ghost-scheduler-level': String(node.level),
      }),
    },
  }
})

/* What a heading says after its title. */
const note = computed(() => {
  const { hidden, events } = props.row
  if (hidden)
    return state.messages.value.groupSummary(hidden.events, hidden.rows)
  return events.length === 0 && resource.value.acceptsEvents !== false
    ? state.messages.value.emptyRow
    : undefined
})

/* The times of an event, or those of its place while it is dragged. */
const timesOf = (placed: PlacedEvent) =>
  previewOf(placed)?.interval ?? placed.entry.event
const startOf = (placed: PlacedEvent) =>
  inZone(timesOf(placed).start, scheduler.timeZone.value)
const overlapsOf = (placed: PlacedEvent) =>
  previewOf(placed)?.overlaps ?? placed.entry.overlaps
const isEditable = ({ entry }: PlacedEvent) => scheduler.isEditable(entry.event)
const statusOf = ({ entry }: PlacedEvent) => scheduler.statusText(entry.id)
const idOfPart = ({ entry }: PlacedEvent, part: string) =>
  view.idFor(entry, part)

const slotProps = (placed: PlacedEvent) => {
  const preview = previewOf(placed)
  return {
    ...view.slotProps(placed.entry),
    view: 'rows' as const,
    ...(preview && {
      preview: preview.interval,
      resource: preview.resource,
      overlaps: preview.overlaps,
    }),
  }
}

const cellAttrs = (placed: PlacedEvent, at: number, cell: number) => {
  const { entry } = placed
  const isHeld = draggedId.value === entry.id
  return {
    ...view.consumerAttrs(entry),
    ...view.stateAttrs(entry, overlapsOf(placed)),
    'data-state': isHeld ? 'previewing' : undefined,
    'data-resizable': flag(edgesAt(cell).length > 0),
    'data-gesture': drag.previewGesture(entry.id),
    role: 'gridcell',
    'data-part': 'event-cell',
    'aria-colindex': at + 2,
    'aria-selected': scheduler.isSelected(entry.id),
    'aria-readonly': isEditable(placed) ? undefined : ('true' as const),
    // What the bar shows comes first and in one piece, as people say it who
    // speak to their device.
    'aria-labelledby': ['title', 'time', 'date', 'overlaps']
      .map((part) => idOfPart(placed, part))
      .join(' '),
    'aria-describedby':
      headingId('title') +
      (statusOf(placed) === undefined ? '' : ` ${idOfPart(placed, 'status')}`),
    tabindex: stopId.value === entry.id ? 0 : -1,
    style: {
      ...laneStyle(
        isHeld ? { ...placed, ...gestures.heldBand(placed) } : placed,
      ),
      ...(isHeld && { translate: `0 ${String(gestures.heldY())}px` }),
      ...(drag.hasDragTarget(entry) ? DRAG_STYLE : {}),
    },
  }
}
</script>

<template>
  <div v-bind="rowAttrs" role="row" data-part="resource-row">
    <div
      role="rowheader"
      data-part="resource-heading"
      aria-colindex="1"
      :aria-expanded="row.expanded"
      :tabindex="isStop ? 0 : -1"
      :aria-labelledby="
        note === undefined
          ? headingId('title')
          : `${headingId('title')} ${headingId('note')}`
      "
    >
      <button
        v-if="row.expanded !== undefined"
        type="button"
        tabindex="-1"
        data-part="group-toggle"
        :data-state="row.expanded ? 'open' : 'closed'"
        :aria-label="
          row.expanded
            ? state.messages.value.closeGroup(resource)
            : state.messages.value.openGroup(resource)
        "
        @click="focus.toggle(row)"
      />
      <span :id="headingId('title')" data-part="title"
        ><SlotContent
          :render="resourceSlot"
          :values="{
            resource,
            level: row.node.level,
            expanded: row.expanded,
          }"
          :text="resource.title" /></span
      >{{ ' '
      }}<span
        v-if="note !== undefined"
        :id="headingId('note')"
        :data-part="row.hidden && 'group-summary'"
        :style="row.hidden ? undefined : visuallyHiddenStyle"
        >{{ note }}</span
      >
    </div>
    <div v-if="bands.length > 0 || mark" aria-hidden="true">
      <TimeMarks :marks="mark ? [...bands, mark] : bands" />
    </div>
    <!-- Where the rows of a closed group have events. -->
    <div v-if="row.hidden" aria-hidden="true" data-part="group-summary">
      <TimeMarks
        :marks="
          hiddenBands.map(({ from, to }) => ({
            key: String(from),
            style: position(from, to - from),
          }))
        "
      />
    </div>
    <div
      v-for="({ placed, at, id, isWhole }, cell) in cells"
      :key="id"
      v-bind="cellAttrs(placed, at, cell)"
    >
      <div data-part="event">
        <div data-part="title">
          <span :id="idOfPart(placed, 'title')"
            ><SlotContent
              :render="eventSlot"
              :values="slotProps(placed)"
              :text="placed.entry.event.title" /></span
          >{{ ' '
          }}<span aria-hidden="true">{{ format.time(startOf(placed)) }}</span>
        </div>
        <!-- In the page while it is closed too, for the name of the event and
             for people who reach its buttons without a keyboard. -->
        <div
          v-if="isWhole || openId === id"
          data-part="event-details"
          :data-state="openId === id ? 'open' : 'closed'"
          :style="
            openId === id
              ? { translate: details.shift.value }
              : visuallyHiddenStyle
          "
        >
          <!-- All of it, for a bar that is too narrow for its title. -->
          <strong v-if="openId === id" aria-hidden="true" data-part="title">{{
            placed.entry.event.title
          }}</strong>
          <div :id="idOfPart(placed, 'date')">
            {{ format.date(startOf(placed)) }}
          </div>
          <!-- In the same places as in the timeline, for the same styles. -->
          <div data-part="time">
            <span :id="idOfPart(placed, 'time')"
              ><OffsetText
                :text="
                  scheduler.timeText(
                    timesOf(placed),
                    toCalendarDate(startOf(placed)),
                  )
                "
            /></span>
            <template v-if="statusOf(placed) !== undefined"
              >{{ ' '
              }}<span
                :id="idOfPart(placed, 'status')"
                data-part="event-status"
                >{{ statusOf(placed) }}</span
              ></template
            >
            <button
              v-if="isEditable(placed)"
              type="button"
              tabindex="-1"
              class="ghost-button"
              data-part="reschedule-button"
              data-tone="neutral"
              data-size="sm"
              @click="scheduler.openReschedule(id)"
            >
              {{ text.rescheduleButton
              }}<GhostVisuallyHidden>{{
                ' ' + text.rescheduleButtonContext(placed.entry.event)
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
              :aria-pressed="scheduler.isSelected(id) ? 'true' : 'false'"
              :aria-label="text.selectButton(placed.entry.event)"
              @click="scheduler.toggleSelection(id)"
            >
              {{ text.selectButtonLabel }}
            </button>
          </div>
          <div :id="idOfPart(placed, 'overlaps')" data-part="overlaps">
            {{ text.overlaps(overlapsOf(placed)) }}
          </div>
        </div>
      </div>
      <!-- For a pointer only: the editor has the start and the duration. -->
      <div
        v-for="edge in edgesAt(cell)"
        :key="edge"
        aria-hidden="true"
        :data-part="`${edge}-edge`"
      />
    </div>
  </div>
</template>
