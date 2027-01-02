import type {
  SchedulerEvent,
  SchedulerEventId,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import type { Timeline } from '@ghostvue/core/timeline'
import type { ZonedDateTime } from '@internationalized/date'
import {
  h,
  type ComputedRef,
  type FunctionalComponent,
  type InjectionKey,
  type ShallowRef,
  type Slot,
} from 'vue'

import type {
  GhostSchedulerRowsMessages,
  SchedulerVisible,
} from './ghost-scheduler-rows'
import type { SchedulerContext } from './scheduler-context'
import type {
  LaneBand,
  ResourceNode,
  RowBand,
  RowLanes,
} from './scheduler-rows'
import type { TimelineAxis } from './use-ghost-timeline'
import type { SchedulerRowsDetails } from './use-scheduler-rows-details'
import type { SchedulerRowsFocus } from './use-scheduler-rows-focus'
import type { SchedulerRowsGestures } from './use-scheduler-rows-gestures'
import type { SchedulerView } from './use-scheduler-view'

/*
 * What `useGhostSchedulerRows` hands to GhostSchedulerRows. The feature provides
 * it in the root, so a view without the feature finds nothing.
 */

/** A row as it is drawn. */
export interface RowModel extends RowLanes {
  readonly node: ResourceNode
  readonly id: SchedulerResourceId
  /** Among the rows that are not in a closed group. */
  readonly index: number
  /** `undefined` without children. */
  readonly expanded: boolean | undefined
  /** What a closed group hides. */
  readonly hidden:
    | {
        readonly events: number
        readonly rows: number
        readonly bands: readonly RowBand[]
      }
    | undefined
}

/** In pixels, read from the page. 0 without a stylesheet. */
export interface RowSizes {
  readonly lane: number
  /** What a row has besides its lanes: the heading in the narrow layout. */
  readonly head: number
  /** What covers the inline start: the headings in the wide layout. */
  readonly inset: number
}

export interface SchedulerRowsState {
  readonly timeline: ComputedRef<Timeline<ZonedDateTime>>
  readonly axis: TimelineAxis<ZonedDateTime>
  /** The width of a day where events begin to cover whole days. */
  readonly wholeDays: ComputedRef<boolean>
  /** Where the days start, while events cover whole days. */
  readonly dayBounds: ComputedRef<readonly number[] | undefined>
  /** The rows as the events say. */
  readonly resting: ComputedRef<readonly RowModel[]>
  /** During a drag, with room for the event where it would go. */
  readonly arranged: ShallowRef<readonly RowModel[] | undefined>
  /** The rows as they are shown. */
  readonly models: ComputedRef<readonly RowModel[]>
  readonly rowById: ComputedRef<ReadonlyMap<SchedulerResourceId, RowModel>>
  /** All resources, also those in a closed group. */
  readonly nodeById: ComputedRef<ReadonlyMap<SchedulerResourceId, ResourceNode>>
  readonly hasGroups: ComputedRef<boolean>
  readonly resourceIdOf: (
    id: SchedulerEventId,
  ) => SchedulerResourceId | undefined
  readonly setOpen: (id: SchedulerResourceId, open: boolean) => void
  /** Opens the groups around a row. */
  readonly reveal: (id: SchedulerResourceId) => void
  readonly surface: ShallowRef<HTMLElement | null>
  readonly sizes: ShallowRef<RowSizes>
  readonly messages: ComputedRef<GhostSchedulerRowsMessages>
  readonly isZoomable: () => boolean
  readonly createMinutes: number
  readonly onVisibleChange: ((visible: SchedulerVisible) => void) | undefined
  /** Set by the view. Does nothing without a surface. */
  focusResource: ((id: SchedulerResourceId) => boolean) | undefined
}

export const schedulerRowsKey: InjectionKey<SchedulerRowsState> = Symbol(
  'ghost-scheduler-rows',
)

/** What the grid hands to each of its rows. */
export interface SchedulerRowsGrid {
  readonly scheduler: SchedulerContext<SchedulerEvent>
  readonly state: SchedulerRowsState
  readonly view: SchedulerView<SchedulerEvent>
  readonly focus: SchedulerRowsFocus
  readonly details: SchedulerRowsDetails
  readonly gestures: SchedulerRowsGestures
  /** The part of the time whose events are mounted, in minutes. */
  readonly shownTime: ComputedRef<RowBand>
  /** Not while people scroll or zoom, and for a moment after it. */
  readonly isSettled: (row: RowModel) => boolean
  /** The variables of a place on the axis, in minutes. */
  readonly position: (from: number, length?: number) => Record<string, string>
  /** The same with the lane, for a bar. */
  readonly laneStyle: (band: LaneBand) => Record<string, string>
  /** The shaded and selected times of one row, or of all rows. */
  readonly bandsOf: (
    resourceId: SchedulerResourceId | undefined,
  ) => readonly TimeMark[]
}

/** A date in the header, a line or a band. For the eye only. */
export interface TimeMark {
  readonly key: string
  /** Its place on the axis. */
  readonly style: Record<string, string>
  readonly part?: string
  readonly label?: string | undefined
  /** Of a clock change. */
  readonly direction?: string
  /** A dragged event can't go there. */
  readonly refused?: string | undefined
}

export const TimeMarks: FunctionalComponent<{
  marks: readonly TimeMark[]
}> = ({ marks }) =>
  marks.map(({ key, style, part, label, direction, refused }) =>
    h(
      'span',
      {
        key,
        style,
        'data-part': part,
        'data-direction': direction,
        'data-refused': refused,
      },
      label && h('span', label),
    ),
  )
TimeMarks.props = ['marks']

/**
 * A slot of the application, or a text without one. A component of its own,
 * which is the same in every render, so that Vue keeps what is in it.
 */
export const SlotContent: FunctionalComponent<{
  render: Slot | undefined
  values: Record<string, unknown>
  text: string
}> = ({ render, values, text }) => render?.(values) ?? text
SlotContent.props = ['render', 'values', 'text']
