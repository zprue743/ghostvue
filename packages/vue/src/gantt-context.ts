import {
  computed,
  inject,
  type ComputedRef,
  type FunctionalComponent,
  type InjectionKey,
  type Ref,
  type VNodeChild,
} from 'vue'

import type { GanttRowEntry } from '@ghostvue/core/gantt'

import { readConsumerDataAttrs } from './consumer-data-attrs'
import { logGhostCode } from './dev-codes'
import type { GanttFeatureHooks } from './gantt-features'
import type { GanttTaskId, GhostGanttProps } from './ghost-gantt'
import type { GanttController } from './use-gantt-controller'
import type { GanttSplit } from './use-gantt-split'

/** The props of the root with the defaults that it fills in. */
export type GanttRootProps = Readonly<
  GhostGanttProps &
    Required<
      Pick<
        GhostGanttProps,
        'columns' | 'dependencies' | 'selectionMode' | 'timeScale'
      >
    >
>

/** What the parts of one chart share. Not public: own parts use `useGhostGantt`. */
export interface GanttContext {
  readonly gantt: GanttController
  /** Of the features. Empty until the root is set up. */
  readonly hooks: Readonly<Ref<readonly GanttFeatureHooks[]>>
  readonly split: GanttSplit
  readonly props: GanttRootProps
  /** From the root, for the treegrid: no listeners, `class` or `style`. */
  readonly treegridAttrs: ComputedRef<Readonly<Record<string, unknown>>>
  /** From the root, for the view. */
  readonly viewListeners: ComputedRef<Readonly<Record<string, unknown>>>
  readonly baseId: Ref<string>
  /** ID of the treegrid, for the divider. */
  readonly tableId: ComputedRef<string>
  readonly locale: Ref<string>
  /** Development only: reports once for each chart. */
  readonly warnOnce: (key: string, report: () => void) => void
  /** What a row and its lane have in common, by task. */
  readonly rowAttrs: ComputedRef<
    ReadonlyMap<GanttTaskId, Readonly<Record<string, unknown>>>
  >
}

export const ganttContextKey: InjectionKey<GanttContext> = Symbol('ghost-gantt')

export function useGanttContext(part: string): GanttContext {
  const context = inject(ganttContextKey, undefined)
  if (!context) throw new Error(`${part} must be used inside GhostGanttRoot`)
  return context
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'not an Error'

/** What a hook draws. One component for all, so that a change does not mount it again. */
export const GanttDrawing: FunctionalComponent<{
  draw: (() => VNodeChild) | undefined
}> = ({ draw }) => draw?.()
GanttDrawing.props = ['draw']

/** An attribute without a value, or none. */
export const flag = (value: boolean | undefined) => (value ? '' : undefined)

/** A place on the timeline, which CSS multiplies by the width of a day. */
export const position = (offset: number, days?: number) => ({
  '--ghost-gantt-offset': String(offset),
  ...(days !== undefined && { '--ghost-gantt-days': String(days) }),
})

/** Drawings that a press must reach the bar through, also without a stylesheet. */
export const PRESS_THROUGH = { 'pointer-events': 'none' } as const

/* The chart's own `data-*` names, on any part, which `taskAttrs` cannot set. */
const PROTECTED_DATA =
  /^data-(?:(?:ghost|gantt)-|(?:part|time-scale|kind|level|expanded|selected|editable|state|invalid|clipped-start|clipped-finish|dangling|column-id|link-target)$)/

/**
 * The attributes of each mounted row and of its lane. Bars are not in their row,
 * so CSS for a bar starts at the lane.
 */
export function useGanttRowAttrs(
  gantt: GanttController,
  hooks: GanttContext['hooks'],
  props: GanttRootProps,
  warnOnce: GanttContext['warnOnce'],
): GanttContext['rowAttrs'] {
  /* It gets the task as supplied, so a drag or a rejection does not change it. */
  const fromApp = (entry: GanttRowEntry) =>
    readConsumerDataAttrs(
      () => props.taskAttrs?.(entry.task),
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
                logGhostCode('GHOST078', {
                  id: entry.id,
                  error: errorText(error),
                })
              })
            },
          },
    )

  return computed(
    () =>
      new Map(
        gantt.mountedRows.value.flatMap(({ entry }) =>
          entry
            ? [
                [
                  entry.id,
                  {
                    ...fromApp(entry),
                    ...Object.assign(
                      {},
                      ...hooks.value.map((hook) => hook.rowAttrs?.(entry)),
                    ),
                    'data-level': entry.level,
                    'data-kind':
                      gantt.getBar(entry.task)?.kind ??
                      entry.task.schedule.kind,
                    'data-gantt-parent': flag(entry.hasChildren),
                    'data-expanded': flag(gantt.isExpanded(entry)),
                    'data-selected': flag(gantt.isSelected(entry.id)),
                    'data-editable': flag(gantt.canEditDates(entry.task)),
                    'data-gantt-pending': flag(
                      gantt.requests.pendingIds.value.has(entry.id),
                    ),
                    'data-invalid': flag(
                      gantt.getError(entry.id) !== undefined,
                    ),
                    'data-link-target': gantt.getLinkTarget(entry.id),
                  },
                ] as const,
              ]
            : [],
        ),
      ),
  )
}
