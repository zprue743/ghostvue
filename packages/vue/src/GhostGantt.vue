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
import { rangeDays } from './gantt-model'
import type {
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
  useGanttController,
  type GanttEditorField,
} from './use-gantt-controller'
import { useGhostId } from './use-ghost-id'

/*
 * Headless GhostGantt (docs/components/gantt-spec.md): a `treegrid` whose
 * rows hold the task list (Task, Dates, Dependencies) and an `aria-hidden`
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
    expanded: undefined,
    defaultExpanded: 'all',
    selected: undefined,
    defaultSelected: undefined,
    selectionMode: 'single',
    taskErrors: () => [],
    taskAttrs: undefined,
    today: undefined,
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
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
    tabindex: empty ? 0 : undefined,
    'aria-multiselectable':
      gantt.selectable.value && props.selectionMode === 'multiple'
        ? true
        : undefined,
    'data-part': 'treegrid',
    // Inherited by every timeline element: day columns in `range`.
    style: { '--ghost-gantt-range-days': String(rangeDays(props.range)) },
  }
})

/* SSR-stable IDs from the task's position in the full hierarchy. */
function idFor(id: GanttTaskId, part: string): string {
  return `${baseId.value}-${String(gantt.hierarchyIndex.value.get(id) ?? 'x')}-${part}`
}

const flag = (value: boolean | undefined) => (value ? '' : undefined)

/* The chart's own `data-*` names, on any part, which `taskAttrs` cannot set. */
const PROTECTED_DATA =
  /^data-(?:(?:ghost|gantt)-|(?:part|kind|level|expanded|selected|editable|state|invalid|clipped-start|clipped-finish|dangling)$)/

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

const dayCount = computed(() => rangeDays(props.range))

const dayLabels = computed(() => {
  const labels: { key: string; offset: number; label: string }[] = []
  for (let offset = 0; offset < dayCount.value; offset += 1) {
    const date = props.range.start.add({ days: offset })
    labels.push({ key: date.toString(), offset, label: String(date.day) })
  }
  return labels
})

const monthLabels = computed(() => {
  const formatter = new Intl.DateTimeFormat(resolvedLocale.value, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const months: { key: string; offset: number; days: number; label: string }[] =
    []
  for (const day of dayLabels.value) {
    const date = props.range.start.add({ days: day.offset })
    const last = months[months.length - 1]
    const key = `${String(date.year)}-${String(date.month)}`
    if (last?.key === key) {
      last.days += 1
    } else {
      months.push({
        key,
        offset: day.offset,
        days: 1,
        label: formatter.format(date.toDate('UTC')),
      })
    }
  }
  return months
})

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

// ---- Gestures -----------------------------------------------------------------------

/*
 * Listeners of an editable bar or milestone. Read-only bars get none, so
 * touch over them stays passive. The body's press is a move; an edge's
 * press stops before it reaches the body.
 */
function gestureListeners(task: GanttTask): Record<string, unknown> {
  if (!task.editable) return {}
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
    ([hierarchy, duplicateDependencies]) => {
      for (const id of hierarchy.problems.duplicateIds) {
        warnOnce(`task:${id}`, () => {
          logGhostCode('GHOST046', { kind: 'task', id })
        })
      }
      for (const id of duplicateDependencies) {
        warnOnce(`dependency:${id}`, () => {
          logGhostCode('GHOST046', { kind: 'dependency', id })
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
        const schedule = entry.task.schedule
        if (
          schedule.kind === 'span' &&
          schedule.finish.compare(schedule.start) < 0
        ) {
          warnOnce(`span:${entry.id}`, () => {
            logGhostCode('GHOST048', { id: entry.id })
          })
        }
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
  <div v-bind="rootAttrs" class="ghost-gantt" data-part="root" data-ghost-gantt>
    <div :ref="gantt.treegridRef" v-bind="treegridAttrs">
      <div role="row" data-part="header">
        <div role="columnheader" data-part="title">{{ text.columnTask }}</div>
        <div role="columnheader" data-part="dates">{{ text.columnDates }}</div>
        <div role="columnheader" data-part="dependencies">
          {{ text.columnDependencies }}
        </div>
        <div
          v-if="gantt.hasTimeline.value"
          aria-hidden="true"
          data-part="timeline"
        >
          <span
            v-for="month in monthLabels"
            :key="month.key"
            data-gantt-month
            :style="position(month.offset, month.days)"
            >{{ month.label }}</span
          >
          <span
            v-for="day in dayLabels"
            :key="day.key"
            data-gantt-day
            :style="position(day.offset, 1)"
            >{{ day.label }}</span
          >
        </div>
      </div>
      <template v-if="gantt.visibleRows.value.length > 0">
        <div
          v-for="entry in gantt.visibleRows.value"
          :key="entry.id"
          v-bind="consumerAttrs(entry.task)"
          :ref="gantt.rowRef(entry.id)"
          role="row"
          data-part="row"
          :tabindex="gantt.tabTargetId.value === entry.id ? 0 : -1"
          :aria-level="entry.level"
          :aria-setsize="entry.setSize"
          :aria-posinset="entry.posInSet"
          :aria-expanded="gantt.isExpanded(entry)"
          :aria-selected="gantt.isSelected(entry.id)"
          :aria-labelledby="`${idFor(entry.id, 'title')} ${idFor(entry.id, 'dates')}`"
          :aria-describedby="
            gantt.getError(entry.id) !== undefined
              ? `${idFor(entry.id, 'dependencies')} ${idFor(entry.id, 'error')}`
              : idFor(entry.id, 'dependencies')
          "
          :data-level="entry.level"
          :data-kind="
            gantt.getBar(entry.task)?.kind ?? entry.task.schedule.kind
          "
          :data-expanded="flag(gantt.isExpanded(entry))"
          :data-selected="flag(gantt.isSelected(entry.id))"
          :data-editable="flag(entry.task.editable)"
          :data-invalid="flag(gantt.getError(entry.id) !== undefined)"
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
            <slot name="task" v-bind="gantt.getSlotProps(entry)">{{
              entry.task.title
            }}</slot>
          </div>
          <div
            role="gridcell"
            data-part="dates"
            :aria-readonly="entry.task.editable ? undefined : 'true'"
          >
            <span :id="idFor(entry.id, 'dates')">{{
              gantt.getDatesText(entry.task)
            }}</span>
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
          <div
            :id="idFor(entry.id, 'dependencies')"
            role="gridcell"
            data-part="dependencies"
          >
            <template
              v-for="(line, index) in gantt.getDependencyLines(entry.id)"
              :key="line.dependency.id + line.direction"
            >
              <template v-if="index > 0">{{ ' ' }}</template>
              <span :data-dangling="flag(line.dangling)">{{
                gantt.getDependencyText(line)
              }}</span>
            </template>
          </div>
          <div
            v-if="gantt.hasTimeline.value"
            aria-hidden="true"
            data-part="timeline"
          >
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
                  v-if="
                    gantt.getGestureTargets(entry.task).start &&
                    !bar.clippedStart
                  "
                  data-part="start-edge"
                  @pointerdown="
                    gantt.onGesturePointerDown(entry.id, 'change-start', $event)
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
            </template>
          </div>
        </div>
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
          v-if="todayOffset !== undefined"
          data-part="today"
          :style="position(todayOffset, 1)"
        />
        <span
          v-for="connector in gantt.connectors.value"
          :key="connector.dependency.id"
          data-part="connector"
          :style="{
            '--ghost-gantt-from-day': String(connector.fromDay),
            '--ghost-gantt-from-row': String(connector.fromRow),
            '--ghost-gantt-to-day': String(connector.toDay),
            '--ghost-gantt-to-row': String(connector.toRow),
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
                <GhostDatePickerInput
                  :id="fieldId(field)"
                  :aria-describedby="fieldDescription(field)"
                  :data-gantt-unparsed="
                    hasUnparsedText(picker) ? '' : undefined
                  "
                />
                <GhostDatePickerTrigger />
                <GhostDatePickerContent :portal-to="portalTo" />
              </template>
            </GhostDatePicker>
            <span
              v-if="gantt.fieldErrors.value[field] !== undefined"
              :id="fieldErrorId(field)"
              data-part="field-error"
              >{{ gantt.fieldErrors.value[field] }}</span
            >
          </div>
          <button type="submit" class="ghost-button" data-part="save">
            {{ text.save }}
          </button>
          <button
            type="button"
            class="ghost-button"
            data-part="cancel"
            data-tone="neutral"
            @click="gantt.cancelEditor()"
          >
            {{ text.cancel }}
          </button>
        </form>
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>
