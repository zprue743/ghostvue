import {
  classifyTypedTime,
  toZoned,
  type SchedulerEntry,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerLayout,
  type SchedulerResourceId,
} from '@ghostvue/core/scheduler'
import type { Timeline, ZonedDateTime } from '@ghostvue/core/timeline'
import { fromAbsolute, toCalendarDate, toTime } from '@internationalized/date'

import type { SchedulerResource } from './ghost-scheduler'
import {
  dragBounds,
  endInRange,
  instantMs,
  snapNear,
  startInRange,
} from './scheduler-model'

/*
 * The rows of GhostSchedulerRows as plain data (docs/components/
 * scheduler-spec.md#scheduler-0-12-rows): the groups of resources, the lanes of
 * each row, whole days when zoomed out, and which rows are mounted. Times are
 * elapsed minutes from the start of `range`, as in the timeline, so a day with a
 * clock change is 23 or 25 hours long.
 *
 * Pure functions of their inputs, like `scheduler-model.ts`.
 */

const MINUTES_PER_DAY = 1440
const MINUTE = 60_000

/** A resource in its group. */
export interface ResourceNode {
  readonly resource: SchedulerResource
  /** Its place in `resources`, for IDs that server and client agree on. */
  readonly ordinal: number
  /** From 1. */
  readonly level: number
  readonly parent: ResourceNode | undefined
  /** What is in the same group, with this one. */
  readonly siblings: readonly ResourceNode[]
  readonly children: readonly ResourceNode[]
}

export interface ResourceTree {
  /** Each group followed by what is in it. */
  readonly nodes: readonly ResourceNode[]
  readonly byId: ReadonlyMap<SchedulerResourceId, ResourceNode>
  /** Resources whose `parentId` counts as none: it is missing or makes a circle. */
  readonly strays: readonly SchedulerResourceId[]
}

/** The groups that `parentId` makes, in the order of `resources`. */
export function arrangeResources(
  resources: readonly SchedulerResource[],
): ResourceTree {
  const records = new Map<SchedulerResourceId, SchedulerResource>()
  const ordinals = new Map<SchedulerResourceId, number>()
  resources.forEach((resource, ordinal) => {
    if (records.has(resource.id)) return
    records.set(resource.id, resource)
    ordinals.set(resource.id, ordinal)
  })

  const strays: SchedulerResourceId[] = []
  /** Whether the way up from a resource comes back to it. */
  function isInCircle(id: SchedulerResourceId): boolean {
    const passed = new Set<SchedulerResourceId>()
    let next = records.get(id)?.parentId
    while (next != null && !passed.has(next)) {
      if (next === id) return true
      passed.add(next)
      next = records.get(next)?.parentId
    }
    return false
  }

  const below = new Map<SchedulerResourceId | null, SchedulerResource[]>()
  for (const resource of records.values()) {
    let parentId = resource.parentId ?? null
    if (
      parentId !== null &&
      (!records.has(parentId) || isInCircle(resource.id))
    ) {
      strays.push(resource.id)
      parentId = null
    }
    const siblings = below.get(parentId)
    if (siblings) siblings.push(resource)
    else below.set(parentId, [resource])
  }

  const nodes: ResourceNode[] = []
  const byId = new Map<SchedulerResourceId, ResourceNode>()
  const add = (parent?: ResourceNode): ResourceNode[] => {
    const siblings: ResourceNode[] = []
    for (const resource of below.get(parent?.resource.id ?? null) ?? []) {
      const node = {
        resource,
        ordinal: ordinals.get(resource.id) ?? 0,
        level: (parent?.level ?? 0) + 1,
        parent,
        siblings,
        children: [] as ResourceNode[],
      }
      siblings.push(node)
      nodes.push(node)
      byId.set(resource.id, node)
      node.children = add(node)
    }
    return siblings
  }
  add()
  return { nodes, byId, strays }
}

/** What is not in a closed group, in order. */
export function openNodes(
  { nodes }: ResourceTree,
  isOpen: (id: SchedulerResourceId) => boolean,
): ResourceNode[] {
  const shown = new Set<ResourceNode>()
  for (const node of nodes) {
    const { parent } = node
    if (!parent || (shown.has(parent) && isOpen(parent.resource.id)))
      shown.add(node)
  }
  return [...shown]
}

/** A stretch of the axis. */
export interface RowBand {
  readonly from: number
  readonly to: number
}

/** A band that shares its lane only with bands at other times. */
export interface LaneBand extends RowBand {
  /** From 0. */
  readonly lane: number
  /** Free minutes after it, to the next one in its lane or the end. */
  readonly room: number
}

/** Where a row draws an event. */
export interface PlacedEvent<
  TEvent extends SchedulerEvent = SchedulerEvent,
> extends LaneBand {
  readonly entry: SchedulerEntry<TEvent>
}

/**
 * Gives each band, in the order of their starts, the first lane that is free. So
 * there are as many lanes as at the busiest moment.
 */
export function inLanes<Item>(
  items: readonly (Item & RowBand)[],
  rangeMinutes: number,
): { readonly lanes: number; readonly bands: (Item & LaneBand)[] } {
  /** The last one of each lane. */
  const lasts: { to: number; room: number }[] = []
  const bands = items.map((item) => {
    let lane = lasts.findIndex((last) => last.to <= item.from)
    if (lane < 0) lane = lasts.length
    const last = lasts[lane]
    if (last) last.room = item.from - last.to
    const band = { ...item, lane, room: rangeMinutes - item.to }
    lasts[lane] = band
    return band
  })
  return { lanes: lasts.length, bands }
}

/** Where the days of the axis start, and the end of the last one. */
export function dayBounds(timeline: Timeline<ZonedDateTime>): number[] {
  // Positions are fractions of a day, and entries whole milliseconds.
  const toMinutes = (days: number) =>
    Math.round(days * MINUTES_PER_DAY * MINUTE) / MINUTE
  const days = timeline.ticks('day', 0, timeline.length)
  return [
    ...days.map(({ from }) => toMinutes(from)),
    toMinutes(timeline.length),
  ]
}

/** Index of the last bound at or before `minutes`. */
function boundBefore(bounds: readonly number[], minutes: number): number {
  // Days that a clock change makes shorter begin up to a day early.
  let at = Math.min(bounds.length, Math.floor(minutes / MINUTES_PER_DAY) + 2)
  do at -= 1
  while (at > 0 && (bounds[at] ?? 0) > minutes)
  return at
}

/**
 * Where an event is on the axis. With `bounds` it covers every day that it
 * touches, but not the one at whose midnight it ends.
 */
export function coverDays(
  { offset, length }: { readonly offset: number; readonly length: number },
  bounds: readonly number[] | undefined,
): RowBand {
  const to = offset + length
  if (!bounds) return { from: offset, to }
  const end = boundBefore(bounds, to)
  return {
    from: bounds[boundBefore(bounds, offset)] ?? offset,
    to: (bounds[end] === to ? to : bounds[end + 1]) ?? to,
  }
}

/**
 * The places of the events of one row, which are in time order.
 *
 * What shares time never shares a lane, whatever `countsAsOverlap` says.
 */
export function placeEvents<TEvent extends SchedulerEvent>(
  entries: readonly SchedulerEntry<TEvent>[],
  rangeMinutes: number,
  bounds?: readonly number[],
): { readonly lanes: number; readonly events: PlacedEvent<TEvent>[] } {
  const places = entries.map((entry) => ({
    entry,
    ...coverDays(entry, bounds),
  }))
  const { lanes, bands } = inLanes(places, rangeMinutes)
  return { lanes: Math.max(1, lanes), events: bands }
}

/** The stretches that any of `bands` covers. */
export function mergeBands(bands: readonly RowBand[]): RowBand[] {
  const merged: { from: number; to: number }[] = []
  for (const { from, to } of [...bands].sort((a, b) => a.from - b.from)) {
    const last = merged.at(-1)
    if (last && from <= last.to) last.to = Math.max(last.to, to)
    else merged.push({ from, to })
  }
  return merged
}

/** The event that starts nearest to an instant, the earlier one of two. */
export function nearestInTime<TEvent extends SchedulerEvent>(
  events: readonly PlacedEvent<TEvent>[],
  ms: number,
): PlacedEvent<TEvent> | undefined {
  let nearest: PlacedEvent<TEvent> | undefined
  let distance = Infinity
  for (const placed of events) {
    const away = Math.abs(placed.entry.startMs - ms)
    if (away >= distance) continue
    nearest = placed
    distance = away
  }
  return nearest
}

// ---- Changing events -----------------------------------------------------------------------

/** The least width of a step in pixels. */
const STEP_SIZE = 4

/**
 * The minutes between two places of a dragged event: `snapMinutes` where that is
 * wide enough at `zoom` pixels for a day, and else a multiple of it that is.
 */
export function stepAt(zoom: number, snapMinutes: number): number {
  const isWide = (minutes: number) =>
    (minutes * zoom) / MINUTES_PER_DAY >= STEP_SIZE
  return (
    [snapMinutes, 10, 15, 30, 60].find(
      (minutes) => minutes % snapMinutes === 0 && isWide(minutes),
    ) ?? 60
  )
}

/** The end that a gesture changes, and its first and last instant. */
export function dragLimits(
  layout: SchedulerLayout<SchedulerEvent>,
  {
    gesture,
    startMs,
    endMs,
  }: {
    readonly gesture: 'move' | 'start' | 'end'
    readonly startMs: number
    readonly endMs: number
  },
): readonly [own: number, lowest: number, highest: number] | undefined {
  if (gesture === 'start')
    return startInRange(layout, startMs)
      ? [startMs, layout.startMs, Math.min(endMs, layout.endMs) - 1]
      : undefined
  if (gesture === 'end')
    return endInRange(layout, endMs)
      ? [endMs, Math.max(startMs, layout.startMs) + 1, layout.endMs]
      : undefined
  const bounds = dragBounds(layout, startMs, endMs)
  return bounds && [startMs, startMs + bounds.min, startMs + bounds.max]
}

/** Moves an instant by days and keeps its clock time. */
function addDays(ms: number, days: number, timeZone: string): number {
  const own = fromAbsolute(ms, timeZone)
  const typed = classifyTypedTime(
    toCalendarDate(own).add({ days }),
    toTime(own),
    timeZone,
  )
  // The first time after a gap, and the first of two.
  return instantMs(
    typed.kind === 'unique'
      ? typed.instant
      : typed.kind === 'repeated'
        ? typed.first
        : toZoned(typed.gap.gapEnd, timeZone),
  )
}

/**
 * Where a drag over `minutes` takes the end that it changes. With `bounds` by
 * whole days: to the day whose start is nearest, or as far towards it as the
 * range allows.
 */
export function snapInRow(
  layout: SchedulerLayout<SchedulerEvent>,
  times: Parameters<typeof dragLimits>[1],
  minutes: number,
  step: number,
  timeZone: string,
  bounds?: readonly number[],
): number | undefined {
  const limits = dragLimits(layout, times)
  if (!limits) return undefined
  const [own, lowest, highest] = limits
  if (!bounds)
    return snapNear(
      layout,
      own,
      minutes * MINUTE,
      lowest,
      highest,
      step,
      timeZone,
    )
  const offset = Math.max(0, (own - layout.startMs) / MINUTE)
  const from = boundBefore(bounds, offset)
  const target = Math.max(0, (bounds[from] ?? 0) + minutes)
  const before = boundBefore(bounds, target)
  const [start = 0, next = Infinity] = bounds.slice(before, before + 2)
  let days = before - from + (target - start > next - target ? 1 : 0)
  for (; days !== 0; days -= Math.sign(days)) {
    const ms = addDays(own, days, timeZone)
    if (ms >= lowest && ms <= highest) return ms
  }
  return own
}

/** The days from one instant to another, both included, as a span. */
export function spanOfDays(
  { startMs, endMs }: SchedulerLayout<SchedulerEvent>,
  fromMs: number,
  toMs: number,
  bounds: readonly number[],
): { readonly startMs: number; readonly endMs: number } {
  const dayAt = (ms: number) =>
    Math.min(
      bounds.length - 2,
      boundBefore(bounds, Math.max(0, (ms - startMs) / MINUTE)),
    )
  const first = bounds[dayAt(Math.min(fromMs, toMs))] ?? 0
  const last = bounds[dayAt(Math.max(fromMs, toMs)) + 1] ?? 0
  return {
    startMs: startMs + Math.max(0, first) * MINUTE,
    endMs: Math.min(endMs, startMs + last * MINUTE),
  }
}

/** The lanes and events of a row. */
export interface RowLanes {
  readonly lanes: number
  readonly events: readonly PlacedEvent[]
}

/**
 * A row in which an event is dragged to a place: the others have the lanes that
 * they get with it. The event itself, if it is of this row, keeps its own lane,
 * from where it follows the pointer.
 */
export function makeRoom(
  { events }: RowLanes,
  id: SchedulerEventId,
  place: RowBand & { readonly startMs: number; readonly endMs: number },
  rangeMinutes: number,
): RowLanes & { readonly place: LaneBand } {
  const own = events.findIndex(({ entry }) => entry.id === id)
  const others = events.map(({ entry, from, to }, at) => ({
    from,
    to,
    at,
    startMs: entry.startMs,
    endMs: entry.endMs,
  }))
  const at = own < 0 ? events.length : own
  others.splice(at, 1, { ...place, at })
  // In the order that a layout has.
  others.sort(
    (a, b) => a.startMs - b.startMs || a.endMs - b.endMs || a.at - b.at,
  )
  const { lanes, bands } = inLanes(others, rangeMinutes)
  const byPlace = new Map(bands.map((band) => [band.at, band]))
  return {
    lanes,
    events: events.map((placed, index) => {
      const { lane, room } =
        (index === own ? undefined : byPlace.get(index)) ?? placed
      return { ...placed, lane, room }
    }),
    place: byPlace.get(at) ?? { ...place, lane: 0, room: 0 },
  }
}

/** Rows that share an element, which is there also while none is mounted. */
export interface RowBlock<Row> {
  readonly key: string
  readonly rows: Row[]
}

const BLOCK_ROWS = 16

/**
 * Splits the rows into blocks. Each group begins one, so that the rows after it
 * stay in theirs when it opens or closes.
 *
 * With rules like `a + b` in a stylesheet, Chromium works out the style of all
 * that is in an element again when a child comes or goes before another one.
 * With the themes that took two frames for all mounted rows (measured 2027-01
 * with 1,000 rows). So nothing comes or goes beside them while people scroll.
 */
export function rowBlocks<
  Row extends {
    readonly id: SchedulerResourceId
    readonly node: Pick<ResourceNode, 'level'>
    readonly expanded: boolean | undefined
  },
>(rows: readonly Row[]): RowBlock<Row>[] {
  const blocks: RowBlock<Row>[] = []
  let section = ''
  let isInGroup = false
  let count = 0
  for (const row of rows) {
    const isGroup = row.expanded !== undefined
    if (row.node.level === 1 && (isGroup || isInGroup)) {
      section = row.id
      isInGroup = isGroup
      count = 0
    }
    if (count % BLOCK_ROWS === 0)
      blocks.push({ key: `${section}-${String(count)}`, rows: [] })
    blocks.at(-1)?.rows.push(row)
    count += 1
  }
  return blocks
}
