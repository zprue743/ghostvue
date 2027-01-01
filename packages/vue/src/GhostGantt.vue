<script setup lang="ts">
import { computed, nextTick, onMounted, useAttrs, watch } from 'vue'

import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { readConsumerDataAttrs } from './consumer-data-attrs'
import { logGhostCode } from './dev-codes'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import {
  rangeDays,
  readBaseline,
  readProgress,
  timelineLabels,
} from './gantt-model'
import type {
  GanttColumn,
  GanttExposed,
  GanttTask,
  GanttTaskId,
  GhostGanttEmits,
  GhostGanttProps,
  GhostGanttSlots,
} from './ghost-gantt'
import type {
  GhostDatePickerErrorCode,
  GhostDatePickerSlotProps,
} from './ghost-date-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  GESTURE_STYLE,
  useGanttController,
  type GanttEditorField,
} from './use-gantt-controller'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'

/*
 * Headless GhostGantt (docs/components/gantt-spec.md): a `treegrid` whose
 * rows hold the task list (Task, Dates and `columns`) and an `aria-hidden`
 * timeline cell, followed by a polite status element and the Edit dates
 * dialog. The treegrid is the single scroll surface, so rows and bars align
 * without scroll synchronization; it is also the named widget that holds the
 * row Tab stop.
 *
 * `class` and `style` go to the root element; every other fallthrough
 * attribute, including `aria-label` and `aria-labelledby`, goes to the
 * treegrid.
 *
 * Layout is left to CSS: bars, markers, connectors, and day labels carry
 * integer day offsets as custom properties (`--ghost-gantt-offset`,
 * `--ghost-gantt-days`, …) that a stylesheet multiplies by
 * `--ghost-gantt-day-width`, so markup contains no measured pixels and is
 * identical on the server and the client.
 *
 * Built-in controls carry the class and attributes of their standalone
 * themed component, so a theme scope styles them like that component: the
 * Edit dates button is a small neutral `ghost-button` (it sits in a row),
 * Save the default solid one and Cancel a neutral one. They stay plain
 * `<button>` elements rather than the headless GhostButton, which would add
 * `data-part="root"` beside the documented part names and nothing else they
 * need. The editor's headless dialog parts already carry
 * `ghost-dialog-overlay` and `ghost-dialog-content`; none of these sets
 * `data-themed`, which would theme them on unthemed pages too.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostGanttProps & /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    dependencies: () => [],
    startDependency: undefined,
    columns: () => ['dependencies'],
    expanded: undefined,
    defaultExpanded: 'all',
    selected: undefined,
    defaultSelected: undefined,
    selectionMode: 'single',
    taskErrors: () => [],
    taskAttrs: undefined,
    timeScale: 'day',
    isNonWorkingDay: undefined,
    today: undefined,
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
    rowWindow: undefined,
    messages: undefined,
  },
)

const configMessages = useConfigMessages('gantt', () => props.messages)

const emit = defineEmits<GhostGanttEmits>()

const slots = defineSlots<GhostGanttSlots>()

const attrs = useAttrs()
const resolvedLocale = useConfigLocale(props)

const baseId = useGhostId('ghost-gantt')

const gantt = useGanttController({
  tasks: () => props.tasks,
  dependencies: () => props.dependencies,
  range: () => props.range,
  timeScale: () => props.timeScale,
  isNonWorkingDay: () => props.isNonWorkingDay,
  onNonWorkingDayError: (error) => {
    if (process.env.NODE_ENV === 'production') return
    warnOnce('non-working-day', () => {
      logGhostCode('GHOST081', { error: errorText(error) })
    })
  },
  expanded: () => props.expanded,
  defaultExpanded: () => props.defaultExpanded,
  selected: () => props.selected,
  defaultSelected: () => props.defaultSelected,
  selectionMode: () => props.selectionMode,
  taskErrors: () => props.taskErrors,
  locale: () => resolvedLocale.value,
  dir: () => props.dir,
  messages: () => configMessages.value,
  editorKey: () => baseId.value,
  onEditRequest: (request) => {
    emit('editRequest', request)
  },
  rowWindow: () => props.rowWindow,
  startDependency: () => props.startDependency,
  onUpdateExpanded: (expanded) => {
    emit('update:expanded', expanded)
  },
  onUpdateSelected: (selected) => {
    emit('update:selected', selected)
  },
})

const text = gantt.messages

// ---- Development warnings, once per chart each ------------------------------------

const warned = new Set<string>()
function warnOnce(key: string, report: () => void): void {
  if (warned.has(key)) return
  warned.add(key)
  report()
}
const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'not an Error'

// ---- Columns ---------------------------------------------------------------------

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

// ---- Attributes ------------------------------------------------------------------

const rootAttrs = computed(() => ({
  class: attrs.class,
  style: attrs.style,
  dir: props.dir,
}))

const emptyId = computed(() => `${baseId.value}-empty`)

const treegridAttrs = computed(() => {
  const merged: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'class' && key !== 'style') merged[key] = value
  }
  const empty = gantt.visibleRows.value.length === 0
  if (empty) {
    // The empty chart is the Tab stop and describes itself with its content.
    const described = attrs['aria-describedby']
    merged['aria-describedby'] =
      typeof described === 'string' && described.length > 0
        ? `${described} ${emptyId.value}`
        : emptyId.value
  }
  return {
    ...merged,
    role: 'treegrid',
    // Firefox makes an element that scrolls a Tab stop, beside the active row.
    tabindex: empty ? 0 : gantt.usedWindow.value ? -1 : undefined,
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
    // Inherited by every timeline element: day columns in `range`, and what
    // comes between them and the Dates column when that is not the default.
    style: {
      '--ghost-gantt-range-days': String(rangeDays(props.range)),
      '--ghost-gantt-columns':
        listColumns.value.all.length > 1
          ? String(listColumns.value.all.length - 1)
          : undefined,
      '--ghost-gantt-dependencies': listColumns.value.hidesDependencies
        ? '0'
        : undefined,
    },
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

const flag = (value: boolean | undefined) => (value ? '' : undefined)

/* What a row is, then what it waits for, then what went wrong. */
const descriptionIds = (id: GanttTaskId) =>
  [
    gantt.getDetailsText(id) !== '' && idFor(id, 'details'),
    idFor(id, 'dependencies'),
    gantt.getError(id) !== undefined && idFor(id, 'error'),
  ]
    .filter(Boolean)
    .join(' ')

/* The chart's own `data-*` names, on any part, which `taskAttrs` cannot set. */
const PROTECTED_DATA =
  /^data-(?:(?:ghost|gantt)-|(?:part|time-scale|kind|level|expanded|selected|editable|state|invalid|clipped-start|clipped-finish|dangling|column-id|link-target)$)/

/*
 * `taskAttrs` for a task's row. It gets the task as supplied, so a drag
 * preview or a rejection does not change it.
 */
function consumerAttrs(task: GanttTask): Record<string, unknown> {
  return readConsumerDataAttrs(
    () => props.taskAttrs?.(task),
    PROTECTED_DATA,
    process.env.NODE_ENV === 'production'
      ? undefined
      : {
          dropped: (name, stored) => {
            warnOnce(`attrs:${stored}`, () => {
              logGhostCode('GHOST077', { name })
            })
          },
          threw: (error) => {
            warnOnce('attrs-threw', () => {
              logGhostCode('GHOST078', { id: task.id, error: errorText(error) })
            })
          },
        },
  )
}

// ---- Timeline header ---------------------------------------------------------------

const timeline = computed(() =>
  timelineLabels(
    props.range,
    props.timeScale,
    resolvedLocale.value,
    text.value.quarter,
  ),
)

const todayOffset = computed(() => {
  const today = props.today
  if (!today || !gantt.hasTimeline.value) return undefined
  if (
    today.compare(props.range.start) < 0 ||
    today.compare(props.range.finish) > 0
  ) {
    return undefined
  }
  return today.compare(props.range.start)
})

const position = (offset: number, days?: number) =>
  days === undefined
    ? { '--ghost-gantt-offset': String(offset) }
    : {
        '--ghost-gantt-offset': String(offset),
        '--ghost-gantt-days': String(days),
      }

/* Drawings that a press must reach the bar through, also without a stylesheet. */
const PRESS_THROUGH = { 'pointer-events': 'none' } as const

// ---- Gestures -----------------------------------------------------------------------

/*
 * Listeners of a bar or milestone that can be dragged. Others get none, so
 * touch over them stays passive. The body's press is a move; an edge's
 * press stops before it reaches the body.
 */
function gestureListeners(task: GanttTask): Record<string, unknown> {
  if (!gantt.canDrag(task)) return {}
  return {
    pointerdown: (event: PointerEvent) => {
      gantt.onGesturePointerDown(task.id, 'move', event)
    },
    touchmove: gantt.onGestureTouchMove,
    contextmenu: gantt.onGestureContextMenu,
  }
}

// ---- Editor -------------------------------------------------------------------------

const editorOpen = computed(() => gantt.editor.value !== null)

function onEditorOpenChange(open: boolean): void {
  if (!open) gantt.cancelEditor()
}

const fieldId = (field: GanttEditorField) => `${baseId.value}-field-${field}`
const fieldErrorId = (field: GanttEditorField) =>
  `${baseId.value}-field-${field}-error`
const editorErrorId = computed(() => `${baseId.value}-editor-error`)
const editorNoticeId = computed(() => `${baseId.value}-editor-notice`)

const editorError = computed(() => {
  const state = gantt.editor.value
  return state ? gantt.getError(state.taskId) : undefined
})

const editorFields = computed<GanttEditorField[]>(() =>
  gantt.editor.value?.fields === 'milestone' ? ['date'] : ['start', 'finish'],
)

const fieldLabel = (field: GanttEditorField) =>
  field === 'start'
    ? text.value.fieldStart
    : field === 'finish'
      ? text.value.fieldFinish
      : text.value.fieldDate

const fieldValue = (field: GanttEditorField) =>
  field === 'start'
    ? gantt.draftStart.value
    : field === 'finish'
      ? gantt.draftFinish.value
      : gantt.draftDate.value

function fieldDescription(field: GanttEditorField): string | undefined {
  const ids: string[] = []
  if (gantt.fieldErrors.value[field] !== undefined)
    ids.push(fieldErrorId(field))
  if (editorError.value !== undefined) ids.push(editorErrorId.value)
  if (gantt.editorNotice.value) ids.push(editorNoticeId.value)
  return ids.length > 0 ? ids.join(' ') : undefined
}

/*
 * Save reads committed dates only. Text a picker could not parse keeps the
 * previous committed value, so saving then would propose dates other than
 * the ones shown. The picker reports such text (its own error, or a pending
 * draft) and Save waits for the planner to fix it. The check runs after the
 * blur commit from pressing Save has rendered.
 */
/* Only text the picker could not turn into a committed date blocks Save. */
const UNPARSED_CODES: ReadonlySet<GhostDatePickerErrorCode> = new Set([
  'parse',
  'incomplete',
  'uncommitted',
])

function hasUnparsedText(picker: GhostDatePickerSlotProps): boolean {
  return (
    picker.pending ||
    picker.errors.some((error) => UNPARSED_CODES.has(error.code))
  )
}

async function onEditorSubmit(event: Event): Promise<void> {
  event.preventDefault()
  const form = event.currentTarget
  await nextTick()
  if (
    form instanceof HTMLFormElement &&
    form.querySelector('[data-gantt-unparsed]')
  ) {
    return
  }
  await gantt.saveEditor()
}

// ---- Development diagnostics ----------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  onMounted(() => {
    if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
      warnOnce('name', () => {
        logGhostCode('GHOST045')
      })
    }
  })
  watch(
    [gantt.hierarchy, gantt.dependencyProblems],
    ([hierarchy, dependencies]) => {
      for (const id of hierarchy.problems.duplicateIds) {
        warnOnce(`task:${id}`, () => {
          logGhostCode('GHOST046', { kind: 'task', id })
        })
      }
      for (const id of dependencies.duplicateIds) {
        warnOnce(`dependency:${id}`, () => {
          logGhostCode('GHOST046', { kind: 'dependency', id })
        })
      }
      for (const { id, type } of dependencies.unknownTypes) {
        warnOnce(`dependency-type:${id}`, () => {
          logGhostCode('GHOST079', { id, type })
        })
      }
      for (const { id, lagDays } of dependencies.badLags) {
        warnOnce(`dependency-lag:${id}`, () => {
          logGhostCode('GHOST080', { id, lagDays: String(lagDays) })
        })
      }
      for (const { id, parentId } of hierarchy.problems.missingParents) {
        warnOnce(`missing:${id}:${parentId}`, () => {
          logGhostCode('GHOST047', {
            id,
            parentId,
            problem: 'names no task in tasks',
          })
        })
      }
      for (const { id, parentId } of hierarchy.problems.cyclicParents) {
        warnOnce(`cycle:${id}:${parentId}`, () => {
          logGhostCode('GHOST047', {
            id,
            parentId,
            problem: 'forms a parent cycle',
          })
        })
      }
      for (const entry of hierarchy.rows) {
        const { task } = entry
        const { schedule } = task
        if (
          schedule.kind === 'span' &&
          schedule.finish.compare(schedule.start) < 0
        ) {
          warnOnce(`span:${entry.id}`, () => {
            logGhostCode('GHOST048', { id: entry.id })
          })
        }
        if (task.progress != null && readProgress(task) === undefined) {
          warnOnce(`progress:${entry.id}`, () => {
            logGhostCode('GHOST082', {
              id: entry.id,
              progress: String(task.progress),
            })
          })
        }
        if (task.baseline && !readBaseline(task)) {
          warnOnce(`baseline:${entry.id}`, () => {
            logGhostCode('GHOST083', { id: entry.id })
          })
        }
      }
    },
    { immediate: true },
  )
  watch(gantt.lateWindow, (isLate) => {
    if (isLate) {
      warnOnce('late-window', () => {
        logGhostCode('GHOST086')
      })
    }
  })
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
    () => props.range,
    (range) => {
      if (range.finish.compare(range.start) < 0) {
        warnOnce(
          `range:${range.start.toString()}:${range.finish.toString()}`,
          () => {
            logGhostCode('GHOST049', {
              start: range.start.toString(),
              finish: range.finish.toString(),
            })
          },
        )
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

defineExpose<GanttExposed>({
  focusTask: gantt.focusTask,
  announce: gantt.announce,
})
</script>

<template>
  <div
    v-bind="rootAttrs"
    class="ghost-gantt"
    data-part="root"
    data-ghost-gantt
    :data-time-scale="timeScale"
  >
    <div :ref="gantt.treegridRef" v-bind="treegridAttrs">
      <div role="row" data-part="header" :aria-rowindex="rowIndex(-1)">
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
        <div
          v-if="gantt.hasTimeline.value"
          aria-hidden="true"
          data-part="timeline"
        >
          <span
            v-for="unit in timeline.upper"
            :key="unit.offset"
            data-gantt-month
            :style="position(unit.offset, unit.days)"
            >{{ unit.label }}</span
          >
          <span
            v-for="unit in timeline.lower"
            :key="unit.offset"
            data-gantt-day
            :style="position(unit.offset, unit.days)"
            >{{ unit.label }}</span
          >
        </div>
      </div>
      <template v-if="gantt.visibleRows.value.length > 0">
        <template
          v-for="({ key, entry, index, size }, at) in gantt.mountedRows.value"
          :key="key"
        >
          <div
            v-if="entry"
            v-bind="consumerAttrs(entry.task)"
            :ref="gantt.rowRef(entry.id)"
            role="row"
            data-part="row"
            :aria-rowindex="rowIndex(index)"
            :tabindex="gantt.tabTargetId.value === entry.id ? 0 : -1"
            :aria-level="entry.level"
            :aria-setsize="entry.setSize"
            :aria-posinset="entry.posInSet"
            :aria-expanded="gantt.isExpanded(entry)"
            :aria-selected="gantt.isSelected(entry.id)"
            :aria-labelledby="`${idFor(entry.id, 'title')} ${idFor(entry.id, 'dates')}`"
            :aria-describedby="descriptionIds(entry.id)"
            :data-level="entry.level"
            :data-kind="
              gantt.getBar(entry.task)?.kind ?? entry.task.schedule.kind
            "
            :data-expanded="flag(gantt.isExpanded(entry))"
            :data-selected="flag(gantt.isSelected(entry.id))"
            :data-editable="flag(entry.task.editable)"
            :data-invalid="flag(gantt.getError(entry.id) !== undefined)"
            :data-link-target="gantt.getLinkTarget(entry.id)"
            @keydown="gantt.onRowKeydown(entry, $event)"
            @focus="gantt.onRowFocus(entry.id, $event)"
          >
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
              :aria-readonly="entry.task.editable ? undefined : 'true'"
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
                v-if="entry.task.editable"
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
            <div
              v-if="gantt.hasTimeline.value"
              aria-hidden="true"
              data-part="timeline"
              :style="
                gantt.canDraw(entry.task)
                  ? gantt.getGestureStyle(entry.task)
                  : undefined
              "
              v-on="
                gantt.canDraw(entry.task) ? gestureListeners(entry.task) : {}
              "
            >
              <template
                v-for="baseline in [gantt.getBaselineBar(entry.task)]"
                :key="baseline?.kind ?? 'none'"
              >
                <span
                  v-if="baseline"
                  data-part="baseline"
                  :data-kind="baseline.kind"
                  :data-clipped-start="
                    flag(baseline.kind === 'span' && baseline.clippedStart)
                  "
                  :data-clipped-finish="
                    flag(baseline.kind === 'span' && baseline.clippedFinish)
                  "
                  :style="[
                    position(
                      baseline.offset,
                      baseline.kind === 'span' ? baseline.days : undefined,
                    ),
                    PRESS_THROUGH,
                  ]"
                />
              </template>
              <template
                v-for="bar in [gantt.getBar(entry.task)]"
                :key="bar?.kind ?? 'none'"
              >
                <span
                  v-if="bar?.kind === 'span'"
                  :ref="gantt.barRef(entry.id)"
                  data-part="bar"
                  data-kind="span"
                  :data-clipped-start="flag(bar.clippedStart)"
                  :data-clipped-finish="flag(bar.clippedFinish)"
                  :data-editable="flag(entry.task.editable)"
                  :data-state="
                    gantt.isPreviewing(entry.id) ? 'previewing' : undefined
                  "
                  :style="[
                    position(bar.offset, bar.days),
                    gantt.getGestureStyle(entry.task),
                  ]"
                  v-on="gestureListeners(entry.task)"
                >
                  <span
                    v-if="gantt.getProgressFill(entry.task, bar) > 0"
                    data-part="progress"
                    :style="[
                      {
                        '--ghost-gantt-progress': String(
                          gantt.getProgressFill(entry.task, bar),
                        ),
                      },
                      PRESS_THROUGH,
                    ]"
                  />
                  <span
                    v-if="
                      gantt.getGestureTargets(entry.task).start &&
                      !bar.clippedStart
                    "
                    data-part="start-edge"
                    @pointerdown="
                      gantt.onGesturePointerDown(
                        entry.id,
                        'change-start',
                        $event,
                      )
                    "
                  />
                  <slot name="bar" v-bind="gantt.getSlotProps(entry)" />
                  <span
                    v-if="
                      gantt.getGestureTargets(entry.task).finish &&
                      !bar.clippedFinish
                    "
                    data-part="finish-edge"
                    @pointerdown="
                      gantt.onGesturePointerDown(
                        entry.id,
                        'change-finish',
                        $event,
                      )
                    "
                  />
                </span>
                <span
                  v-else-if="bar?.kind === 'milestone'"
                  :ref="gantt.barRef(entry.id)"
                  data-part="milestone"
                  data-kind="milestone"
                  :data-editable="flag(entry.task.editable)"
                  :data-state="
                    gantt.isPreviewing(entry.id) ? 'previewing' : undefined
                  "
                  :style="[
                    position(bar.offset),
                    gantt.getGestureStyle(entry.task),
                  ]"
                  v-on="gestureListeners(entry.task)"
                >
                  <slot name="bar" v-bind="gantt.getSlotProps(entry)" />
                </span>
                <!-- Beside the bar, not in it: a press here never moves the task. -->
                <template v-if="bar">
                  <span
                    v-for="edge in gantt.getLinkEdges(entry.task, bar)"
                    :key="edge"
                    :data-part="`link-${edge}`"
                    :data-kind="bar.kind"
                    :style="[
                      position(
                        bar.offset,
                        bar.kind === 'span' ? bar.days : undefined,
                      ),
                      GESTURE_STYLE,
                    ]"
                    @pointerdown="
                      gantt.onLinkPointerDown(entry.id, edge, $event)
                    "
                    @touchmove="gantt.onGestureTouchMove"
                    @contextmenu="gantt.onGestureContextMenu"
                  />
                </template>
              </template>
            </div>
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
          <slot name="empty" />
        </div>
      </div>
      <div
        v-if="gantt.hasTimeline.value"
        aria-hidden="true"
        data-gantt-layer
        :style="{
          '--ghost-gantt-rows': String(gantt.visibleRows.value.length),
        }"
      >
        <span
          v-for="run in gantt.shadedDays.value"
          :key="run.offset"
          data-part="non-working"
          :style="[position(run.offset, run.days), PRESS_THROUGH]"
        />
        <template v-if="timeScale !== 'day'">
          <span
            v-for="unit in timeline.lower"
            :key="unit.offset"
            data-part="unit-line"
            :style="position(unit.offset)"
          />
        </template>
        <span
          v-if="todayOffset !== undefined"
          data-part="today"
          :style="position(todayOffset, 1)"
        />
        <span
          v-for="connector in gantt.mountedConnectors.value"
          :key="connector.dependency.id"
          data-part="connector"
          :data-type="connector.dependency.type"
          :style="{
            '--ghost-gantt-from-day': String(connector.fromDay),
            '--ghost-gantt-from-row': String(connector.fromRow),
            '--ghost-gantt-to-day': String(connector.toDay),
            '--ghost-gantt-to-row': String(connector.toRow),
          }"
        />
        <span
          v-if="gantt.linkStart.value"
          :ref="gantt.linkRef"
          data-part="link-preview"
          :style="{
            '--ghost-gantt-from-day': String(gantt.linkStart.value.day),
            '--ghost-gantt-from-row': String(gantt.linkStart.value.row),
          }"
        />
      </div>
    </div>
    <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">
      {{ gantt.statusMessage.value }}
    </GhostVisuallyHidden>
    <GhostDialog :open="editorOpen" @update:open="onEditorOpenChange">
      <GhostDialogOverlay
        v-if="editorOpen"
        :portal-to="portalTo"
        data-ghost-gantt-editor-overlay
      />
      <GhostDialogContent
        v-if="editorOpen && gantt.editorTask.value"
        :portal-to="portalTo"
        :data-gantt-editor="baseId"
        data-ghost-gantt-editor
        :return-focus="gantt.editorReturnElement"
      >
        <GhostDialogTitle>{{
          text.editDates(gantt.editorTask.value)
        }}</GhostDialogTitle>
        <p
          v-if="gantt.editorNotice.value"
          :id="editorNoticeId"
          data-part="editor-notice"
        >
          {{ gantt.editorNotice.value }}
        </p>
        <p
          v-if="editorError !== undefined"
          :id="editorErrorId"
          data-part="error"
        >
          {{ editorError }}
        </p>
        <form
          novalidate
          data-part="editor-form"
          @submit="void onEditorSubmit($event)"
        >
          <div
            v-for="field in editorFields"
            :key="field"
            :data-gantt-field="field"
            data-part="field"
          >
            <label :for="fieldId(field)">{{ fieldLabel(field) }}</label>
            <GhostDatePicker
              :model-value="fieldValue(field)"
              :locale="resolvedLocale"
              :today="props.today"
              :invalid="gantt.fieldErrors.value[field] !== undefined"
              @update:model-value="gantt.setDraft(field, $event)"
            >
              <template #default="picker">
                <div class="ghost-input-group">
                  <GhostDatePickerInput
                    :id="fieldId(field)"
                    :aria-describedby="fieldDescription(field)"
                    :data-gantt-unparsed="
                      hasUnparsedText(picker) ? '' : undefined
                    "
                  />
                  <GhostDatePickerTrigger />
                </div>
                <GhostDatePickerContent
                  :offset="BUILT_IN_POPUP_OFFSET"
                  :portal-to="portalTo"
                />
              </template>
            </GhostDatePicker>
            <span
              v-if="gantt.fieldErrors.value[field] !== undefined"
              :id="fieldErrorId(field)"
              data-part="field-error"
              >{{ gantt.fieldErrors.value[field] }}</span
            >
          </div>
          <button
            type="button"
            class="ghost-button"
            data-part="cancel"
            data-tone="neutral"
            @click="gantt.cancelEditor()"
          >
            {{ text.cancel }}
          </button>
          <button type="submit" class="ghost-button" data-part="save">
            {{ text.save }}
          </button>
        </form>
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>
