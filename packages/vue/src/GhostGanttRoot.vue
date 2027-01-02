<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useAttrs,
  watch,
} from 'vue'

import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { logGhostCode } from './dev-codes'
import {
  errorText,
  GanttDrawing,
  flag,
  ganttContextKey,
  useGanttRowAttrs,
  type GanttContext,
} from './gantt-context'
import { ganttFeatures, type GanttFeatureHooks } from './gantt-features'
import { readBaseline, readProgress } from './gantt-model'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type {
  GanttExposed,
  GanttProject,
  GhostGanttEmits,
  GhostGanttProps,
} from './ghost-gantt'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGanttController } from './use-gantt-controller'
import { useGanttSplit } from './use-gantt-split'
import { useGhostId } from './use-ghost-id'

/*
 * The state of one chart, for the parts inside it
 * (docs/components/gantt-spec.md#gantt-0-12-parts), with the status element, which
 * every arrangement needs.
 *
 * `class` and `style` go to the root element and listeners to the view, where events
 * from both sides pass. Every other fallthrough attribute goes to the treegrid, and
 * the name also to the view.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostGanttProps & /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    dependencies: () => [],
    requestChange: undefined,
    features: () => [],
    linkHandles: undefined,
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
    split: undefined,
    defaultSplit: undefined,
    zoom: undefined,
    defaultZoom: undefined,
    minZoom: 0.2,
    maxZoom: 120,
    zoomable: true,
    isNonWorkingDay: undefined,
    calendars: () => [],
    resources: () => [],
    assignments: () => [],
    today: undefined,
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
    rowWindow: undefined,
    messages: undefined,
  },
)

/** Milliseconds for an editor that loads after the chart. */
const EDITOR_WARNING_DELAY = 1000

const emit = defineEmits<GhostGanttEmits>()

defineSlots<{
  /** A `GhostGanttView`, and anything else, such as a toolbar. */
  default?(): unknown
}>()

const attrs = useAttrs()
const configMessages = useConfigMessages('gantt', () => props.messages)
const locale = useConfigLocale(props)
const baseId = useGhostId('ghost-gantt')

// Development warnings, once per chart each.
const warned = new Set<string>()
function warnOnce(key: string, report: () => void): void {
  if (warned.has(key)) return
  warned.add(key)
  report()
}

/* Filled below, because a feature gets what is made from it. */
const hooks = shallowRef<readonly GanttFeatureHooks[]>([])

const project = computed<GanttProject>(() => ({
  tasks: props.tasks,
  dependencies: props.dependencies,
  calendars: props.calendars,
  resources: props.resources,
  assignments: props.assignments,
  ...(props.isNonWorkingDay && { isNonWorkingDay: props.isNonWorkingDay }),
}))

const gantt = useGanttController({
  project: () => project.value,
  requestChange: () => props.requestChange,
  features: () => hooks.value,
  linkHandles: () => props.linkHandles,
  range: () => props.range,
  timeScale: () => props.timeScale,
  zoom: () => props.zoom,
  defaultZoom: () => props.defaultZoom,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  zoomable: () => props.zoomable,
  onUpdateZoom: (zoom) => {
    emit('update:zoom', zoom)
  },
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
  locale: () => locale.value,
  dir: () => props.dir,
  messages: () => configMessages.value,
  onEditRequest: (request) => {
    emit('editRequest', request)
  },
  rowWindow: () => props.rowWindow,
  startDependency: () => props.startDependency,
  onLinkDrawn: () => {
    if (process.env.NODE_ENV === 'production') return
    if (
      props.linkHandles === true &&
      !hooks.value.some((hook) => hook.hasLinkColumn?.())
    ) {
      // The chart can't see if the app has a form, so this waits for a drawn link.
      warnOnce('link-handles', () => {
        logGhostCode('GHOST312')
      })
    }
  },
  onNoEditor: () => {
    if (process.env.NODE_ENV !== 'production') warnWithoutEditor()
  },
  onUpdateExpanded: (expanded) => {
    emit('update:expanded', expanded)
  },
  onUpdateSelected: (selected) => {
    emit('update:selected', selected)
  },
})

const split = useGanttSplit({
  gantt,
  split: () => props.split,
  defaultSplit: () => props.defaultSplit,
  onUpdate: (next) => {
    emit('update:split', next)
  },
  onEnd: (next) => {
    emit('splitEnd', next)
  },
})

const sharedAttrs = computed(() => {
  // Reading `class` also tracks attributes that are added later.
  const { class: className, style, ...rest } = attrs
  const pick = (listeners: boolean) =>
    Object.fromEntries(
      Object.entries(rest).filter(
        ([name]) => /^on[^a-z]/.test(name) === listeners,
      ),
    )
  return {
    root: { class: className, style },
    treegrid: pick(false),
    view: pick(true),
  }
})

const context: GanttContext = {
  gantt,
  hooks,
  split,
  props,
  treegridAttrs: computed(() => sharedAttrs.value.treegrid),
  viewListeners: computed(() =>
    mergeProps(
      sharedAttrs.value.view,
      ...hooks.value.map((hook) => hook.viewListeners ?? {}),
    ),
  ),
  baseId,
  tableId: computed(() =>
    typeof attrs['id'] === 'string' ? attrs['id'] : `${baseId.value}-table`,
  ),
  locale,
  warnOnce,
  rowAttrs: useGanttRowAttrs(gantt, hooks, props, warnOnce),
}
provide(ganttContextKey, context)
hooks.value = ganttFeatures.use(props.features, context)

// ---- Development diagnostics ----------------------------------------------------------

/** Dates that can only be dragged have no way by keyboard. */
function warnWithoutEditor(): void {
  if (
    gantt.reads.editing ||
    hooks.value.some((hook) => hook.editsDates?.()) ||
    !gantt.hierarchy.value.rows.some(({ task }) => gantt.canEditDates(task))
  ) {
    return
  }
  warnOnce('editor', () => {
    logGhostCode('GHOST316')
  })
}

if (process.env.NODE_ENV !== 'production') {
  // An editor and the tasks may load after the chart.
  let editorCheck: ReturnType<typeof setTimeout> | undefined
  onMounted(() => {
    watch(
      gantt.hierarchy,
      () => {
        clearTimeout(editorCheck)
        editorCheck = setTimeout(warnWithoutEditor, EDITOR_WARNING_DELAY)
      },
      { immediate: true },
    )
  })
  onBeforeUnmount(() => {
    clearTimeout(editorCheck)
  })
  onMounted(() => {
    if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
      warnOnce('name', () => {
        logGhostCode('GHOST045')
      })
    }
    if (!gantt.treegridElement.value) {
      warnOnce('table', () => {
        logGhostCode('GHOST310')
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
  watch(
    () => props.requestChange !== undefined,
    (isOn) => {
      for (const { needsRequestChange: feature } of hooks.value) {
        if (feature && !isOn) {
          warnOnce(`request-change:${feature}`, () => {
            logGhostCode('GHOST311', { feature })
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
}

defineExpose<GanttExposed>({
  focusTask: gantt.focusTask,
  announce: gantt.announce,
  request: (action, changes) => gantt.requests.request(action, changes),
  zoomIn: gantt.axis.timeline.zoomIn,
  zoomOut: gantt.axis.timeline.zoomOut,
  zoomToFit: gantt.axis.zoomToFit,
  scrollToDate: gantt.axis.timeline.scrollTo,
})
</script>

<template>
  <div
    :class="sharedAttrs.root.class"
    :style="sharedAttrs.root.style"
    :dir="dir"
    class="ghost-gantt"
    data-part="root"
    data-ghost-gantt
    :data-time-scale="timeScale"
    :data-gantt-split="split.only.value"
    :data-gantt-pending="flag(gantt.requests.pending.value !== null)"
  >
    <slot />
    <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">
      {{ gantt.statusMessage.value }}
    </GhostVisuallyHidden>
    <template v-for="(hook, nth) in hooks" :key="nth">
      <GanttDrawing v-if="hook.root" :draw="hook.root" />
    </template>
  </div>
</template>
