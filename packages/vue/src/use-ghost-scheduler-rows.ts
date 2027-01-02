import type {
  SchedulerEntry,
  SchedulerEvent,
  SchedulerEventId,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import { createZonedTimeline } from '@ghostvue/core/timeline'
import { fromAbsolute } from '@internationalized/date'
import {
  computed,
  markRaw,
  onScopeDispose,
  provide,
  shallowRef,
  toValue,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostSchedulerRowsMessages,
  SchedulerRow,
  UseGhostSchedulerRowsOptions,
  UseGhostSchedulerRowsReturn,
} from './ghost-scheduler-rows'
import GhostSchedulerRows from './GhostSchedulerRows.vue'
import {
  rowsViewKey,
  schedulerFeatures,
  type SchedulerContext,
} from './scheduler-context'
import { withOverrides } from './scheduler-model'
import {
  arrangeResources,
  dayBounds,
  mergeBands,
  openNodes,
  placeEvents,
  type ResourceNode,
} from './scheduler-rows'
import {
  schedulerRowsKey,
  type RowModel,
  type RowSizes,
  type SchedulerRowsState,
} from './scheduler-rows-state'
import { useTimelineAxis } from './use-ghost-timeline'

/** Under this width of a day, events cover whole days. */
const WHOLE_DAYS_BELOW = 160

const count = (amount: number, one: string, many: string) =>
  `${String(amount)} ${amount === 1 ? one : many}`

const MESSAGES: GhostSchedulerRowsMessages = {
  openGroup: ({ title }) => `Open ${title}`,
  closeGroup: ({ title }) => `Close ${title}`,
  groupSummary: (events, rows) =>
    `${count(events, 'event', 'events')} in ${count(rows, 'row', 'rows')}`,
  emptyRow: 'No events',
  zoomed: (visible, format) => `Showing ${format.interval(visible)}.`,
}

/**
 * Adds the view `rows` to a {@link GhostScheduler}: a row for each of its
 * `resources` and time from left to right, with groups, zoom and very long
 * lists. Put the result in `features`.
 */
export function useGhostSchedulerRows(
  options: UseGhostSchedulerRowsOptions = {},
): UseGhostSchedulerRowsReturn {
  const scheduler = shallowRef<SchedulerContext<SchedulerEvent>>()
  const surface = shallowRef<HTMLElement | null>(null)
  const sizes = shallowRef<RowSizes>({ lane: 0, head: 0, inset: 0 })
  const arranged = shallowRef<readonly RowModel[]>()

  // ---- Time --------------------------------------------------------------------------

  const timeline = computed(() => {
    const context = scheduler.value
    // Nothing, until a scheduler has it.
    const nowhere = fromAbsolute(0, 'UTC')
    return createZonedTimeline({
      start: context?.props.range.start ?? nowhere,
      end: context?.props.range.end ?? nowhere,
      timeZone: context?.timeZone.value ?? 'UTC',
      locale: context?.locale() ?? 'en-US',
    })
  })
  const { zoom } = options
  const isZoomable = () => toValue(options.zoomable) !== false
  const axis = useTimelineAxis(
    {
      timeline,
      scroller: surface,
      zoom: () => zoom?.value,
      onZoomChange: (next) => {
        if (zoom) zoom.value = next
      },
      zoomable: isZoomable,
      defaultZoom: options.defaultZoom ?? 960,
      minZoom: options.minZoom ?? 24,
      maxZoom: options.maxZoom ?? 2880,
    },
    { inset: () => sizes.value.inset },
  )
  const wholeDays = computed(() => axis.zoom.value < WHOLE_DAYS_BELOW)
  const bounds = computed(() =>
    wholeDays.value ? dayBounds(timeline.value) : undefined,
  )

  // ---- Groups ------------------------------------------------------------------------

  const rangeMinutes = computed(
    () => scheduler.value?.schedule.value.layout.rangeMinutes ?? 0,
  )
  /** No rows when the range does not end after its start. */
  const tree = computed(() =>
    arrangeResources(
      rangeMinutes.value > 0 ? (scheduler.value?.resources.value ?? []) : [],
    ),
  )
  const { expanded, defaultExpanded = 'all' } = options
  /** The open groups, or the closed ones when all are open at first. */
  const own = shallowRef(
    new Set(defaultExpanded === 'all' ? [] : defaultExpanded),
  )
  const isOpen = (id: SchedulerResourceId) =>
    expanded
      ? expanded.value.includes(id)
      : own.value.has(id) !== (defaultExpanded === 'all')

  function setOpen(id: SchedulerResourceId, open: boolean): void {
    if (isOpen(id) === open) return
    if (expanded) {
      expanded.value = open
        ? [...expanded.value, id]
        : expanded.value.filter((other) => other !== id)
      return
    }
    const next = new Set(own.value)
    if (!next.delete(id)) next.add(id)
    own.value = next
  }

  function reveal(id: SchedulerResourceId): void {
    let node = tree.value.byId.get(id)?.parent
    for (; node; node = node.parent) setOpen(node.resource.id, true)
  }

  // ---- Rows --------------------------------------------------------------------------

  const resourceIdOf = (id: SchedulerEventId) => {
    const context = scheduler.value
    const event = context?.schedule.value.layout.entryById.get(id)?.event
    return event && context.resourceOf(event)?.id
  }

  /** The events of each resource with their lanes. Not again when a group opens. */
  const placed = computed(() => {
    const context = scheduler.value
    const entries = new Map<
      SchedulerResourceId | undefined,
      SchedulerEntry<SchedulerEvent>[]
    >()
    for (const entry of context?.schedule.value.layout.entries ?? []) {
      const id = context?.resourceOf(entry.event)?.id
      const row = entries.get(id)
      if (row) row.push(entry)
      else entries.set(id, [entry])
    }
    return new Map(
      tree.value.nodes.map(({ resource: { id } }) => [
        id,
        placeEvents(entries.get(id) ?? [], rangeMinutes.value, bounds.value),
      ]),
    )
  })
  const eventsOf = ({ resource }: ResourceNode) =>
    placed.value.get(resource.id)?.events ?? []

  const resting = computed<readonly RowModel[]>(() =>
    openNodes(tree.value, isOpen).map((node, index) => {
      const { id } = node.resource
      const expanded = node.children.length > 0 ? isOpen(id) : undefined
      let hidden: RowModel['hidden']
      if (expanded === false) {
        const below = (from: ResourceNode): ResourceNode[] =>
          from.children.flatMap((child) => [child, ...below(child)])
        const rows = below(node)
        const events = rows.flatMap(eventsOf)
        hidden = {
          rows: rows.length,
          events: events.length,
          bands: mergeBands(events),
        }
      }
      return {
        node,
        id,
        index,
        expanded,
        lanes: placed.value.get(id)?.lanes ?? 1,
        events: eventsOf(node),
        hidden,
      }
    }),
  )

  const models = computed(() => arranged.value ?? resting.value)

  const state: SchedulerRowsState = {
    timeline,
    axis,
    wholeDays,
    dayBounds: bounds,
    resting,
    arranged,
    models,
    rowById: computed(() => new Map(models.value.map((row) => [row.id, row]))),
    nodeById: computed(() => tree.value.byId),
    hasGroups: computed(() => tree.value.nodes.some(({ parent }) => parent)),
    resourceIdOf,
    setOpen,
    reveal,
    surface,
    sizes,
    messages: computed(() =>
      withOverrides(MESSAGES, toValue(options.messages)),
    ),
    isZoomable,
    createMinutes: options.createMinutes ?? 60,
    onVisibleChange: options.onVisibleChange,
    focusResource: undefined,
  }

  const api = {
    timeline: axis,
    rows: computed<readonly SchedulerRow[]>(() => {
      const { lane, head } = sizes.value
      let bottom = 0
      return models.value.map(({ node, expanded, lanes, events }) => {
        const height = head + lanes * lane
        const top = bottom
        bottom += height
        return {
          resource: node.resource,
          level: node.level,
          expanded,
          lanes,
          events: events.map(({ entry, lane }) => ({ id: entry.id, lane })),
          top: lane > 0 ? top : null,
          height: lane > 0 ? height : null,
        }
      })
    }),
    focusResource: (id: SchedulerResourceId) =>
      state.focusResource?.(id) ?? false,
    // GhostScheduler finds the view here, so it contains nothing of it.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- type-aware lint cannot resolve .vue modules; vue-tsc checks this assignment.
    [rowsViewKey]: markRaw(GhostSchedulerRows),
  }

  return schedulerFeatures.create('useGhostSchedulerRows', api, (context) => {
    scheduler.value = context
    onScopeDispose(() => {
      scheduler.value = undefined
    })
    provide(schedulerRowsKey, state)
    if (process.env.NODE_ENV !== 'production') {
      watch(
        () => tree.value.strays,
        (strays) => {
          for (const id of strays) {
            context.warnOnce(`parent:${id}`, () => {
              logGhostCode('GHOST323', { id })
            })
          }
        },
        { immediate: true },
      )
    }
    return {}
  })
}
