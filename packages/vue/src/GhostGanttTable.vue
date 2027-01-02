<script setup lang="ts">
import type { GanttRowEntry } from '@ghostvue/core/gantt'
import { computed, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import { flag, GanttDrawing, useGanttContext } from './gantt-context'
import type {
  GanttColumn,
  GanttTaskId,
  GhostGanttTableSlots,
} from './ghost-gantt'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGanttTableScroll } from './use-gantt-table-scroll'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * The chart in words, and the part that holds the focus: a `treegrid` with Task,
 * Dates and `columns`. It stays at the inline start of the view while the timeline
 * scrolls. The attributes of the root end up here.
 *
 * With only the timeline in view it has no width, but it is never hidden: its rows
 * are what people reach by keyboard and hear.
 *
 * The Edit dates button carries the class and attributes of a small neutral themed
 * button, so a theme scope styles it like that component. It stays a plain
 * `<button>` rather than the headless GhostButton, which would add
 * `data-part="root"` beside the documented part names.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const slots = defineSlots<GhostGanttTableSlots>()

const {
  gantt,
  hooks,
  props,
  baseId,
  tableId,
  treegridAttrs,
  rowAttrs,
  warnOnce,
} = useGanttContext('GhostGanttTable')
/* A table of a feature. It has the cells, and the rows stay those of the chart. */
const table = hooks.value.find((hook) => hook.table)?.table
const text = gantt.messages

const {
  scroller,
  width: scrollWidth,
  onScroll: moveColumns,
  onFocusin: revealCell,
  listeners,
} = useGanttTableScroll(gantt.treegridElement)

/*
 * The columns after Dates. Dependencies describes each row, so when it is left
 * out it is still rendered, last and visually hidden.
 */
const listColumns = computed(() => {
  const shown = new Map<string, 'dependencies' | GanttColumn>()
  const leftOut: string[] = []
  for (const column of props.columns) {
    const isOwn = column === 'dependencies'
    const id = isOwn ? column : column.id
    if (shown.has(id) || (!isOwn && id === 'dependencies')) leftOut.push(id)
    else shown.set(id, column)
  }
  const hidesDependencies = !shown.has('dependencies')
  return {
    all: [
      ...shown.values(),
      ...(hidesDependencies ? (['dependencies'] as const) : []),
    ],
    hidesDependencies,
    leftOut,
  }
})

const dependenciesStyle = computed(() =>
  listColumns.value.hidesDependencies ? visuallyHiddenStyle : undefined,
)

const emptyId = computed(() => `${baseId.value}-empty`)

const mergedAttrs = computed(() => {
  const empty = gantt.visibleRows.value.length === 0
  // The empty chart is the Tab stop and describes itself with its content.
  const described = treegridAttrs.value['aria-describedby']
  return {
    ...treegridAttrs.value,
    ...(empty && {
      'aria-describedby':
        typeof described === 'string' && described.length > 0
          ? `${described} ${emptyId.value}`
          : emptyId.value,
    }),
    id: tableId.value,
    role: 'treegrid',
    tabindex: empty ? 0 : undefined,
    // The header is a row too.
    'aria-rowcount':
      gantt.usedWindow.value && !empty
        ? gantt.visibleRows.value.length + 1
        : undefined,
    'aria-multiselectable':
      gantt.selectable.value && props.selectionMode === 'multiple'
        ? true
        : undefined,
    'data-part': 'treegrid',
    // For a stylesheet that needs the width of the list: how many columns there
    // are besides the default ones.
    style: {
      '--ghost-gantt-columns':
        listColumns.value.all.length > 1
          ? String(listColumns.value.all.length - 1)
          : undefined,
      '--ghost-gantt-dependencies': listColumns.value.hidesDependencies
        ? '0'
        : undefined,
      // Or the browser would take a sideways swipe for the timeline.
      touchAction: scrollWidth.value > 0 ? 'pan-y pinch-zoom' : undefined,
    },
    ...table?.tableAttrs?.(),
  }
})

/* SSR-stable IDs from the task's position in the full hierarchy. */
function idFor(id: GanttTaskId, part: string): string {
  return `${baseId.value}-${String(gantt.hierarchyIndex.value.get(id) ?? 'x')}-${part}`
}

/* Rows are only numbered when some of them are not mounted. */
const rowIndex = (index: number) =>
  gantt.usedWindow.value ? index + 2 : undefined

/* The first space marks where the rows start. */
const setWindowStart = (element: unknown): void => {
  const list = gantt.usedWindow.value
  if (list) list.start.value = element as HTMLElement | null
}

/* What a row is, then what it waits for, then what went wrong. */
const descriptionIds = (id: GanttTaskId) =>
  [
    gantt.getDetailsText(id) !== '' && idFor(id, 'details'),
    idFor(id, 'dependencies'),
    gantt.getError(id) !== undefined && idFor(id, 'error'),
  ]
    .filter(Boolean)
    .join(' ')

/* In one object, because a feature can take any of them away. */
const rowProps = (entry: GanttRowEntry, index: number) => ({
  ...rowAttrs.value.get(entry.id),
  role: 'row',
  'data-part': 'row',
  'aria-rowindex': rowIndex(index),
  tabindex: gantt.tabTargetId.value === entry.id ? 0 : -1,
  'aria-level': entry.level,
  'aria-setsize': entry.setSize,
  'aria-posinset': entry.posInSet,
  'aria-expanded': gantt.isExpanded(entry),
  'aria-selected': gantt.isSelected(entry.id),
  'aria-labelledby': `${idFor(entry.id, 'title')} ${idFor(entry.id, 'dates')}`,
  'aria-describedby': descriptionIds(entry.id),
  onKeydown: (event: KeyboardEvent) => {
    gantt.onRowKeydown(entry, event)
  },
  onFocus: (event: FocusEvent) => {
    gantt.onRowFocus(entry.id, event)
  },
  ...table?.rowAttrs?.(entry),
})

// ---- Development diagnostics ----------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => listColumns.value.leftOut,
    (ids) => {
      for (const id of ids) {
        warnOnce(`column:${id}`, () => {
          logGhostCode('GHOST084', { id })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () => props.tasks.length === 0 && !slots.empty,
    (missing) => {
      if (missing) {
        warnOnce('empty', () => {
          logGhostCode('GHOST050')
        })
      }
    },
    { immediate: true },
  )
}
</script>

<template>
  <div
    :ref="gantt.treegridRef"
    v-bind="mergedAttrs"
    @focusin="revealCell"
    v-on="scrollWidth > 0 ? listeners : {}"
  >
    <div role="row" data-part="header" :aria-rowindex="rowIndex(-1)">
      <GanttDrawing v-if="table" :draw="table.header" />
      <template v-else>
        <div role="columnheader" data-part="title">{{ text.columnTask }}</div>
        <div role="columnheader" data-part="dates">{{ text.columnDates }}</div>
        <template
          v-for="column in listColumns.all"
          :key="column === 'dependencies' ? column : column.id"
        >
          <div
            v-if="column === 'dependencies'"
            role="columnheader"
            data-part="dependencies"
            :style="dependenciesStyle"
          >
            {{ text.columnDependencies }}
          </div>
          <div
            v-else
            role="columnheader"
            data-part="cell"
            :data-column-id="column.id"
          >
            {{ column.header }}
          </div>
        </template>
      </template>
    </div>
    <template v-if="gantt.visibleRows.value.length > 0">
      <template
        v-for="({ key, entry, index, size }, at) in gantt.mountedRows.value"
        :key="key"
      >
        <div
          v-if="entry"
          :ref="gantt.rowRef(entry.id)"
          v-bind="rowProps(entry, index)"
        >
          <GanttDrawing v-if="table" :draw="() => table?.cells(entry, slots)" />
          <template v-else>
            <div
              :id="idFor(entry.id, 'title')"
              role="rowheader"
              data-part="title"
            >
              <span
                v-if="entry.hasChildren"
                aria-hidden="true"
                data-part="toggle"
                :data-expanded="flag(gantt.isExpanded(entry))"
                @click="gantt.onToggleClick(entry, $event)"
              />
              <!-- An element, so that CSS can end a long title with an ellipsis. Its own
                 direction decides at which side that is. -->
              <slot name="task" v-bind="gantt.getSlotProps(entry)"
                ><span dir="auto">{{ entry.task.title }}</span></slot
              >
            </div>
            <div
              role="gridcell"
              data-part="dates"
              :aria-readonly="
                gantt.canEditDates(entry.task) ? undefined : 'true'
              "
            >
              <span :id="idFor(entry.id, 'dates')">{{
                gantt.getDatesText(entry.task)
              }}</span>
              <span
                v-if="gantt.getDetailsText(entry.id) !== ''"
                :id="idFor(entry.id, 'details')"
                data-part="details"
                >{{ gantt.getDetailsText(entry.id) }}</span
              >
              <button
                v-if="gantt.canEditDates(entry.task)"
                type="button"
                tabindex="-1"
                class="ghost-button"
                data-part="edit-button"
                data-tone="neutral"
                data-size="sm"
                :aria-label="text.editDatesButton(entry.task)"
                @click="gantt.onEditButtonClick(entry.id)"
              >
                <!-- Short visible text so the button does not wrap in a narrow
                 Dates cell; the aria-label carries the task title and
                 starts with this text (WCAG 2.5.3 Label in Name). -->
                {{ text.editDatesButtonLabel }}
              </button>
              <span
                v-if="gantt.getError(entry.id) !== undefined"
                :id="idFor(entry.id, 'error')"
                data-part="error"
                >{{ gantt.getError(entry.id) }}</span
              >
            </div>
            <template
              v-for="column in listColumns.all"
              :key="column === 'dependencies' ? column : column.id"
            >
              <div
                v-if="column === 'dependencies'"
                :id="idFor(entry.id, 'dependencies')"
                role="gridcell"
                data-part="dependencies"
                :style="dependenciesStyle"
              >
                <template
                  v-for="(line, nth) in gantt.getDependencyLines(entry.id)"
                  :key="line.dependency.id + line.direction"
                >
                  <template v-if="nth > 0">{{ ' ' }}</template>
                  <span :data-dangling="flag(line.dangling)">{{
                    gantt.getDependencyText(line)
                  }}</span>
                </template>
              </div>
              <div
                v-else
                role="gridcell"
                data-part="cell"
                :data-column-id="column.id"
              >
                <slot
                  name="cell"
                  v-bind="gantt.getSlotProps(entry)"
                  :column="column"
                  >{{ column.text(entry.task) }}</slot
                >
              </div>
            </template>
          </template>
        </div>
        <div
          v-else
          :ref="at === 0 ? setWindowStart : undefined"
          aria-hidden="true"
          data-virtual-spacer
          :style="{ blockSize: `${size}px` }"
        />
      </template>
    </template>
    <div v-else role="row" data-part="row">
      <div :id="emptyId" role="gridcell" data-part="empty">
        <span v-if="gantt.getError(null) !== undefined" data-part="error">{{
          gantt.getError(null)
        }}</span>
        <slot v-else name="empty" />
      </div>
    </div>
    <div
      v-if="scrollWidth > 0"
      ref="scroller"
      aria-hidden="true"
      tabindex="-1"
      data-part="table-scrollbar"
      @scroll.passive="moveColumns"
    >
      <div :style="{ blockSize: '1px', inlineSize: `${scrollWidth}px` }" />
    </div>
  </div>
</template>
