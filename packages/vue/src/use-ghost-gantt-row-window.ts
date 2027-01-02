import type { GanttRowEntry, GanttTaskId } from '@ghostvue/core/gantt'
import { computed, onScopeDispose, toValue, watch, type ComputedRef } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GanttRowWindow, GanttRowWindowOptions } from './ghost-gantt'
import type { GanttMountedRow } from './use-gantt-controller'
import { useVirtualList, type VirtualList } from './use-virtual-list'

/** Rows in the server HTML and the first client render. */
const INITIAL_ROWS = 20

/** More rows than fit on a screen, for the warning below. */
const TOO_MANY_ROWS = 200

/** How long a stylesheet that limits the height may take before the warning. */
const WARNING_DELAY = 1000

/** Rows that share a wrapper. */
const BLOCK_ROWS = 16
/** The same with rows that came between them later. */
const MAX_ROWS = 2 * BLOCK_ROWS

/** What the chart tells its row window. */
export interface GanttRowWindowHost {
  /** Or every row is mounted, because the application took the window away. */
  isUsed: () => boolean
  /** The rows that are not collapsed, in display order. */
  entries: () => readonly GanttRowEntry[]
  /** Their IDs. */
  rows: () => readonly GanttTaskId[]
  /** The row that is always mounted. */
  active: () => GanttTaskId | undefined
  /** The row that takes the place of a collapsed one. */
  getStandIn: (id: GanttTaskId) => GanttTaskId | undefined
  /** Height of the header while it covers the rows. */
  getInset: () => number
}

/**
 * What {@link useGhostGanttRowWindow} really returns. The chart calls `connect`
 * in its setup, so a chart without a window does not load this code.
 */
export interface ConnectableGanttRowWindow extends GanttRowWindow {
  connect: (chart: GanttRowWindowHost) => VirtualList & {
    /** The rows that are mounted. */
    readonly mounted: ComputedRef<readonly GanttMountedRow[]>
    /** What to render: the wrappers of all rows. */
    readonly places: ComputedRef<readonly GanttMountedRow[]>
  }
}

interface RowBlock {
  readonly key: number
  readonly ids: readonly GanttTaskId[]
}

/**
 * Splits the rows into blocks, each with a wrapper that is always in the page.
 *
 * With rules like `a + b` in a stylesheet, Chromium works out the style of all that
 * is in an element again when a child comes or goes beside another one. With the
 * themes that was half of a frame for each row that a scroll mounts (measured
 * 2027-01 with 6,000 tasks). So nothing comes or goes beside the rows then.
 *
 * Rows stay in the block that they were in, because another one would mount them
 * again. New rows can come between them and make the block too long. Then its end
 * goes to new blocks, but never the active row, which may have the focus.
 */
export function splitGanttRows(
  ids: readonly GanttTaskId[],
  last: readonly RowBlock[] = [],
  active?: GanttTaskId,
): readonly RowBlock[] {
  const homes = new Map<GanttTaskId, number>()
  let next = 0
  for (const { key, ids } of last) {
    next = Math.max(next, key + 1)
    for (const id of ids) homes.set(id, key)
  }

  // The block of the active row starts as far before it as it can.
  const activeAt = active === undefined ? -1 : ids.indexOf(active)
  const activeHome = homes.get(ids[activeAt] ?? '')
  let activeStart = activeAt
  for (let at = activeAt - 1; at > activeAt - MAX_ROWS && at >= 0; at -= 1) {
    const home = homes.get(ids[at] ?? '')
    if (home === activeHome) activeStart = at
    else if (home !== undefined) break
  }

  const blocks: { home: number | undefined; ids: GanttTaskId[] }[] = []
  const used = new Set<number>()
  for (const [at, id] of ids.entries()) {
    const block = blocks.at(-1)
    const isFull =
      !block ||
      block.ids.length >= (block.home === undefined ? BLOCK_ROWS : MAX_ROWS)
    let home = homes.get(id)
    if (
      home !== undefined &&
      (home === block?.home
        ? isFull
        : used.has(home) || (home === activeHome && at < activeStart))
    ) {
      home = undefined
    }
    if (!isFull && (home === undefined || home === block.home))
      block.ids.push(id)
    else {
      blocks.push({ home, ids: [id] })
      if (home !== undefined) used.add(home)
    }
  }
  return blocks.map(({ home, ids }) => ({ key: home ?? next++, ids }))
}

/**
 * Mounts only the rows of a {@link GhostGantt} that are near the visible ones,
 * for charts with hundreds of tasks or more. Pass the result to the `rowWindow`
 * prop and give the treegrid a limited height. Finding text in the page and
 * printing reach only the mounted rows.
 */
export function useGhostGanttRowWindow(
  options: GanttRowWindowOptions = {},
): GanttRowWindow {
  const rowWindow: Omit<ConnectableGanttRowWindow, keyof GanttRowWindow> = {
    connect(chart) {
      const list = useVirtualList({
        keys: chart.rows,
        enabled: () => true,
        overscan: () => toValue(options.overscan),
        active: chart.active,
        initialCount: options.initialRowCount ?? INITIAL_ROWS,
        getStandIn: chart.getStandIn,
        getInset: chart.getInset,
      })
      if (process.env.NODE_ENV !== 'production') {
        let warning: ReturnType<typeof setTimeout> | undefined
        const stop = watch(
          list.rows,
          (rows) => {
            clearTimeout(warning)
            // Every row is mounted without a layout too, as in jsdom.
            if (
              rows.length <= TOO_MANY_ROWS ||
              document.documentElement.clientHeight === 0
            )
              return
            warning = setTimeout(() => {
              stop()
              logGhostCode('GHOST085', { count: String(rows.length - 1) })
            }, WARNING_DELAY)
          },
          { flush: 'post' },
        )
        onScopeDispose(() => {
          clearTimeout(warning)
        })
      }

      let ids: readonly GanttTaskId[] = []
      const blocks = computed<readonly RowBlock[]>((last) => {
        const before = ids
        ids = chart.rows()
        return last &&
          ids.length === before.length &&
          ids.every((id, at) => id === before[at])
          ? last
          : splitGanttRows(ids, last, chart.active())
      })
      /* A row that stays is the same object, which spares rendering it again. */
      const mounted = computed<readonly GanttMountedRow[]>((last) => {
        const before = new Map(last?.map((row) => [row.entry, row]))
        const entries = chart.entries()
        const indexes = chart.isUsed()
          ? list.rows.value.flatMap((row) =>
              row.type === 'item' ? row.index : [],
            )
          : entries.keys()
        return Array.from(indexes, (index) => {
          const entry = entries[index]
          const row = before.get(entry)
          return row?.index === index ? row : { key: 'row', index, entry }
        })
      })
      /*
       * A block without mounted rows stays the same object while its height does,
       * which spares the chart rendering it again.
       */
      const empty = computed<ReadonlyMap<number, GanttMountedRow>>((last) => {
        let from = 0
        return new Map(
          blocks.value.map(({ key, ids }) => {
            const size = list.offsetOf(from + ids.length) - list.offsetOf(from)
            from += ids.length
            const before = last?.get(key)
            return [
              key,
              before?.size === size
                ? before
                : { key: `block:${String(key)}`, index: -1, size },
            ]
          }),
        )
      })
      const places = computed((): readonly GanttMountedRow[] => {
        const rows = new Map(mounted.value.map((row) => [row.index, row]))
        const starts = mounted.value
          .map(({ index }) => index)
          .sort((a, b) => a - b)
        let from = 0
        let nth = 0
        return blocks.value.flatMap(({ key, ids }) => {
          const first = from
          from += ids.length
          const block = empty.value.get(key)
          if (!block) return []
          if ((starts[nth] ?? Infinity) >= from) return block
          while ((starts[nth] ?? Infinity) < from) nth += 1
          return {
            key: block.key,
            index: -1,
            rows: ids.map((id, at): GanttMountedRow => {
              const index = first + at
              const row = rows.get(index)
              return {
                key: id,
                index: -1,
                ...(row
                  ? { rows: [row] }
                  : { size: list.offsetOf(index + 1) - list.offsetOf(index) }),
              }
            }),
          }
        })
      })
      return { ...list, mounted, places }
    },
  }
  return rowWindow as ConnectableGanttRowWindow
}
