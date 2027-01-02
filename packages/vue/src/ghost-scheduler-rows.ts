import type {
  SchedulerEvent,
  SchedulerEventId,
  SchedulerInterval,
  SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import type { ZonedDateTime } from '@internationalized/date'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

import type {
  GhostSchedulerTimelineSlots,
  SchedulerFeature,
  SchedulerFormat,
  SchedulerResource,
} from './ghost-scheduler'
import type { UseGhostTimelineReturn } from './ghost-timeline'

/*
 * Public contracts of the view `rows` (docs/components/
 * scheduler-spec.md#scheduler-0-12-api).
 */

/** The texts that only the view `rows` needs. */
export interface GhostSchedulerRowsMessages {
  /** Name of the button of a closed group. "Open Rooms" */
  openGroup: (group: SchedulerResource) => string
  /** Name of the button of an open group. "Close Rooms" */
  closeGroup: (group: SchedulerResource) => string
  /** What a closed group hides, in its heading. "12 events in 5 rows" */
  groupSummary: (events: number, rows: number) => string
  /** Said after the heading of a row that has no events. "No events" */
  emptyRow: string
  /**
   * Said after a zoom with a key. "Showing Tuesday, June 8 at 9:00 AM to
   * Wednesday, June 9 at 5:00 PM."
   */
  zoomed: (visible: SchedulerInterval, format: SchedulerFormat) => string
}

/** What is in view. */
export interface SchedulerVisible {
  readonly interval: SchedulerInterval
  /** The rows, from the top. */
  readonly resourceIds: readonly SchedulerResourceId[]
}

/** Options for {@link useGhostSchedulerRows}. */
export interface UseGhostSchedulerRowsOptions {
  /** Width of a day in pixels, `v-model` style. */
  zoom?: Ref<number>
  /**
   * The first width of a day, without `zoom`. 960 is 40 pixels for an hour.
   * @default 960
   */
  defaultZoom?: number
  /**
   * The smallest width of a day, for every way to zoom.
   * @default 24
   */
  minZoom?: number
  /**
   * The largest width of a day.
   * @default 2880
   */
  maxZoom?: number
  /**
   * `false` leaves the wheel, two fingers and the `Alt` keys alone. The
   * functions of `timeline` still zoom.
   * @default true
   */
  zoomable?: MaybeRefOrGetter<boolean | undefined>
  /** The open groups, `v-model` style. */
  expanded?: Ref<readonly SchedulerResourceId[]>
  /**
   * The groups that are open at first, without `expanded`. Read once. With
   * `'all'`, a group that comes later is open too.
   * @default 'all'
   */
  defaultExpanded?: readonly SchedulerResourceId[] | 'all'
  /**
   * Length in minutes of an event that is added with a key.
   * @default 60
   */
  createMinutes?: number
  /**
   * What is in view: once for the first view in the page, then whenever
   * scrolling or zoom has come to rest. To load events as they are needed.
   */
  onVisibleChange?: (visible: SchedulerVisible) => void
  /** Overrides for the texts of this view. */
  messages?: MaybeRefOrGetter<Partial<GhostSchedulerRowsMessages> | undefined>
}

/** One row of the view `rows`. */
export interface SchedulerRow {
  /** The app's record, unchanged. */
  readonly resource: SchedulerResource
  /** From 1. */
  readonly level: number
  /** `undefined` without children. */
  readonly expanded: boolean | undefined
  /** Lanes at the busiest moment, at this zoom. At least 1. */
  readonly lanes: number
  /**
   * Its events in time order, each with its lane from 0. `timeline.xOf` gives
   * the place in time.
   */
  readonly events: readonly {
    readonly id: SchedulerEventId
    readonly lane: number
  }[]
  /**
   * In pixels, from the top of the first row. `null` until the page has been
   * measured.
   */
  readonly top: number | null
  readonly height: number | null
}

/** What {@link useGhostSchedulerRows} returns. Put it in `features`. */
export interface UseGhostSchedulerRowsReturn extends SchedulerFeature {
  /** The time axis: zoom, what is visible, and where a time is. */
  readonly timeline: UseGhostTimelineReturn<ZonedDateTime>
  /** Rows that are not in a closed group, in order. */
  readonly rows: ComputedRef<readonly SchedulerRow[]>
  /** Focuses the heading of a row. `false` when it is not shown. */
  readonly focusResource: (id: SchedulerResourceId) => boolean
}

/** Slots of {@link GhostSchedulerRows}. */
export type GhostSchedulerRowsSlots<
  TEvent extends SchedulerEvent = SchedulerEvent,
> = GhostSchedulerTimelineSlots<TEvent>
