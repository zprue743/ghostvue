/*
 * Internal windowing math for virtualized lists (DataTable virtualization
 * spec, "Window computation" and "Row-height model"; approved V5 and V6).
 *
 * The module is DataTable-agnostic on purpose: it knows about items with a
 * block size, a scroll offset, and a viewport size, never about rows, ARIA,
 * or the DOM. It stays unexported (performance standard; ADR 0014 option E).
 * `useVirtualList` applies it to other long lists. The DataTable layer maps a row group (a data
 * row plus its open detail row) to one item, so a detail row always counts
 * as part of its data row here.
 *
 * Every offset below is a **body offset**: 0 is the block start of the first
 * item. Callers subtract the pre-body size (caption and header) from the
 * element's `scrollTop` before calling in, and add it back when scrolling.
 *
 * Nothing here reads, stores, or mutates consumer row objects except the
 * size cache, which keeps a raw reference only for an identity check.
 */

/** Item offsets and sizes over one ordered item set. */
export interface VirtualSizeIndex {
  /** Number of items. */
  readonly count: number
  /** Sum of every item's size. */
  readonly totalSize: number
  /**
   * Block-start offset of item `index`. `offsetOf(count)` is `totalSize`, so
   * `offsetOf(i + 1) - offsetOf(i)` is item `i`'s size. Out-of-range indices
   * are clamped to `[0, count]`.
   */
  offsetOf: (index: number) => number
  /**
   * Index of the item whose half-open span `[offsetOf(i), offsetOf(i + 1))`
   * contains `offset`, clamped to `[0, count - 1]`. `-1` when `count` is 0.
   * Zero-size items never contain an offset, so the lookup lands on the
   * next item with size.
   */
  indexAt: (offset: number) => number
}

/** Result of {@link computeVirtualWindow}: what to mount and how to fill gaps. */
export interface VirtualWindow {
  /** First mounted index of the scrolling window (inclusive), overscan included. */
  start: number
  /** One past the last mounted index of the scrolling window. */
  end: number
  /** Pinned indices mounted outside `[start, end)`, ascending. */
  pinned: number[]
  /** First index intersecting the visible area (inclusive). */
  visibleStart: number
  /** One past the last index intersecting the visible area. */
  visibleEnd: number
  /** Number of items in the set. */
  count: number
  /**
   * Spacer sizes in DOM order. A gap of zero is omitted, and `between` only
   * appears around a pinned item, so callers render one spacer per entry.
   */
  spacers: VirtualSpacer[]
}

/** One gap in the mounted items, filled by an empty block of `size`. */
export interface VirtualSpacer {
  position: 'before' | 'between' | 'after'
  size: number
}

/**
 * Normalizes a count option such as `overscan` or `initialRowCount`
 * (spec: "Normalized like `maxMultiSortColCount`"): `Math.floor`, then at
 * least `min`. An omitted value uses `fallback`, the option's default; a
 * non-finite one becomes `min`, as `maxMultiSortColCount` does, so `NaN`
 * cannot reach range math.
 */
export function normalizeVirtualCount(
  value: number | undefined,
  fallback: number,
  min: number,
): number {
  if (value === undefined) return fallback
  if (!Number.isFinite(value)) return min
  return Math.max(min, Math.floor(value))
}

/**
 * Normalizes `rowHeight`: non-finite values and values below 1 become 1, so a
 * bad estimate never produces zero-size items that would all fit in one
 * viewport and mount the whole set. Fractions are kept (measured heights are
 * fractional too). Returns whether the value was replaced, so the caller can
 * issue its dev warning.
 */
export function normalizeItemSize(value: number): {
  size: number
  replaced: boolean
} {
  if (!Number.isFinite(value) || value < 1) return { size: 1, replaced: true }
  return { size: value, replaced: false }
}

function clampIndex(index: number, count: number): number {
  if (!(index > 0)) return 0
  return index > count ? count : Math.floor(index)
}

/**
 * Size index for fixed mode: every item is `itemSize` except a sparse set of
 * items with extra size (open detail rows). Building is O(e log e) and every
 * lookup is O(log e) or O(log n · log e) for `e` extras, so a 100k-row set
 * with no detail rows open allocates nothing per item.
 *
 * `extras` maps an item index to the size added to `itemSize`. Negative or
 * non-finite extras are ignored: an item is never smaller than `itemSize` in
 * fixed mode, because the consumer's CSS sets data rows to exactly that.
 */
export function createFixedSizeIndex(
  count: number,
  itemSize: number,
  extras: ReadonlyMap<number, number> = new Map(),
): VirtualSizeIndex {
  const safeCount = Math.max(0, Math.floor(count))
  const entries = [...extras]
    .filter(
      ([index, extra]) =>
        Number.isInteger(index) &&
        index >= 0 &&
        index < safeCount &&
        Number.isFinite(extra) &&
        extra > 0,
    )
    .sort((left, right) => left[0] - right[0])
  const extraIndices = entries.map(([index]) => index)
  // extraBefore[k] = sum of the first k extras, so the extras strictly before
  // item i are extraBefore[number of extra indices < i].
  const extraBefore = new Float64Array(entries.length + 1)
  for (let k = 0; k < entries.length; k += 1) {
    extraBefore[k + 1] = (extraBefore[k] ?? 0) + (entries[k]?.[1] ?? 0)
  }

  function extrasBefore(index: number): number {
    let low = 0
    let high = extraIndices.length
    while (low < high) {
      const mid = (low + high) >>> 1
      if ((extraIndices[mid] ?? 0) < index) low = mid + 1
      else high = mid
    }
    return extraBefore[low] ?? 0
  }

  function offsetOf(index: number): number {
    const clamped = clampIndex(index, safeCount)
    return clamped * itemSize + extrasBefore(clamped)
  }

  return {
    count: safeCount,
    totalSize: offsetOf(safeCount),
    offsetOf,
    indexAt: (offset) => searchIndexAt(safeCount, offsetOf, offset),
  }
}

/**
 * Size index for measured mode: arbitrary per-item sizes held as prefix
 * sums. Building is O(n) and allocates one `Float64Array`; lookups are O(1)
 * for offsets and O(log n) for `indexAt` (spec: "Range lookup O(log n) over
 * prefix sums"). `sizeAt` is read once per item at build time, so the caller
 * rebuilds the index when a size, the item set, or its order changes.
 *
 * Non-finite or negative sizes count as 0 rather than corrupting every later
 * offset.
 */
export function createPrefixSizeIndex(
  count: number,
  sizeAt: (index: number) => number,
): VirtualSizeIndex {
  const safeCount = Math.max(0, Math.floor(count))
  const prefix = new Float64Array(safeCount + 1)
  for (let index = 0; index < safeCount; index += 1) {
    const size = sizeAt(index)
    prefix[index + 1] =
      (prefix[index] ?? 0) + (Number.isFinite(size) && size > 0 ? size : 0)
  }
  const offsetOf = (index: number): number =>
    prefix[clampIndex(index, safeCount)] ?? 0
  return {
    count: safeCount,
    totalSize: offsetOf(safeCount),
    offsetOf,
    indexAt: (offset) => searchIndexAt(safeCount, offsetOf, offset),
  }
}

/** Last index whose block start is at or before `offset` and has size there. */
function searchIndexAt(
  count: number,
  offsetOf: (index: number) => number,
  offset: number,
): number {
  if (count === 0) return -1
  if (!(offset > 0)) return firstSizedFrom(0, count, offsetOf)
  // Largest i with offsetOf(i) <= offset, in [0, count - 1].
  let low = 0
  let high = count - 1
  while (low < high) {
    const mid = (low + high + 1) >>> 1
    if (offsetOf(mid) <= offset) low = mid
    else high = mid - 1
  }
  // Several zero-size items can share one offset; the item that contains it
  // is the first sized one from there, if any remains.
  return firstSizedFrom(low, count, offsetOf)
}

function firstSizedFrom(
  index: number,
  count: number,
  offsetOf: (index: number) => number,
): number {
  let current = index
  while (current < count - 1 && offsetOf(current + 1) <= offsetOf(current)) {
    current += 1
  }
  return current
}

/** Inputs to {@link computeVirtualWindow}. */
export interface VirtualWindowInput {
  index: VirtualSizeIndex
  /** Body scroll offset: the element's scroll offset minus the pre-body size. */
  bodyOffset: number
  /** Block size of the scroll viewport in CSS pixels. */
  viewportSize: number
  /** Extra items on each side, already normalized (at least 1 for focus). */
  overscan: number
  /**
   * Index of the pinned item (the one holding focus), or `undefined`. It is
   * mounted even outside `[start, end)` so DOM order stays display order.
   */
  pinned?: number | undefined
}

/**
 * Computes the mounted window and spacers for one frame (spec "Window
 * computation", steps 2–5). Pure and allocation-light: it runs at most once
 * per animation frame and never touches the item data.
 *
 * Visible items are those intersecting the half-open range
 * `[bodyOffset, bodyOffset + viewportSize)`. When the body starts below the
 * viewport (`bodyOffset` negative, header in view) only the part of the body
 * inside the viewport counts; when the viewport has no size the visible range
 * is empty at the scroll position and only overscan is mounted.
 */
export function computeVirtualWindow(input: VirtualWindowInput): VirtualWindow {
  const { index } = input
  const count = index.count
  const overscan = Math.max(0, Math.floor(input.overscan))
  if (count === 0) {
    return {
      start: 0,
      end: 0,
      pinned: [],
      visibleStart: 0,
      visibleEnd: 0,
      count: 0,
      spacers: [],
    }
  }

  const viewportSize =
    Number.isFinite(input.viewportSize) && input.viewportSize > 0
      ? input.viewportSize
      : 0
  const bodyOffset = Number.isFinite(input.bodyOffset) ? input.bodyOffset : 0
  const top = Math.max(0, bodyOffset)
  const bottom = Math.max(0, bodyOffset + viewportSize)

  let visibleStart: number
  let visibleEnd: number
  if (top >= index.totalSize) {
    // Scrolled past the last item (a tall footer, or a stale offset).
    visibleStart = count
    visibleEnd = count
  } else {
    visibleStart = index.indexAt(top)
    if (bottom <= top) {
      visibleEnd = visibleStart
    } else {
      // One past the last item whose block start is before `bottom`.
      visibleEnd = Math.min(count, index.indexAt(bottom) + 1)
      if (index.offsetOf(visibleEnd - 1) >= bottom) visibleEnd -= 1
      visibleEnd = Math.max(visibleStart, visibleEnd)
    }
  }

  const start = Math.max(0, visibleStart - overscan)
  const end = Math.min(count, visibleEnd + overscan)

  const pinnedIndex =
    input.pinned !== undefined &&
    Number.isInteger(input.pinned) &&
    input.pinned >= 0 &&
    input.pinned < count &&
    (input.pinned < start || input.pinned >= end)
      ? input.pinned
      : undefined

  const spacers: VirtualSpacer[] = []
  const pushSpacer = (position: VirtualSpacer['position'], size: number) => {
    if (size > 0) spacers.push({ position, size })
  }
  if (pinnedIndex === undefined) {
    pushSpacer('before', index.offsetOf(start))
    pushSpacer('after', index.totalSize - index.offsetOf(end))
  } else if (pinnedIndex < start) {
    pushSpacer('before', index.offsetOf(pinnedIndex))
    pushSpacer(
      'between',
      index.offsetOf(start) - index.offsetOf(pinnedIndex + 1),
    )
    pushSpacer('after', index.totalSize - index.offsetOf(end))
  } else {
    pushSpacer('before', index.offsetOf(start))
    pushSpacer('between', index.offsetOf(pinnedIndex) - index.offsetOf(end))
    pushSpacer('after', index.totalSize - index.offsetOf(pinnedIndex + 1))
  }

  return {
    start,
    end,
    pinned: pinnedIndex === undefined ? [] : [pinnedIndex],
    visibleStart,
    visibleEnd,
    count,
    spacers,
  }
}

/** Item size changes reported by a measurement pass. */
export interface VirtualSizeChange {
  index: number
  previousSize: number
  nextSize: number
}

/**
 * Scroll anchoring (spec "Row-height model"): the scroll offset correction
 * that keeps the first visible item in place when items above it change
 * size. Only items strictly before `firstVisibleIndex` move it; a change to
 * the first visible item itself or anything after it grows downward and
 * needs no correction. The caller applies the delta to `scrollTop` in the
 * same frame and sets `overflow-anchor: none`, so the browser does not
 * correct a second time.
 */
export function getAnchorAdjustment(
  firstVisibleIndex: number,
  changes: readonly VirtualSizeChange[],
): number {
  let delta = 0
  for (const change of changes) {
    if (change.index >= firstVisibleIndex) continue
    const before = Number.isFinite(change.previousSize)
      ? change.previousSize
      : 0
    const after = Number.isFinite(change.nextSize) ? change.nextSize : 0
    delta += after - before
  }
  return delta
}

/** Alignment accepted by {@link getScrollOffsetForIndex}. */
export type VirtualScrollAlign = 'start' | 'center' | 'end' | 'nearest'

/**
 * Body offset that brings item `target` into view with `align`, clamped to
 * the body's scrollable range `[0, max(0, totalSize - viewportSize)]`.
 * `'nearest'` keeps the current offset when the item is already fully
 * visible, and otherwise aligns the edge it is closer to; an item taller
 * than the viewport aligns to its start. Returns `undefined` when `target`
 * is out of range, so `scrollToRow` can report `false` without scrolling.
 */
export function getScrollOffsetForIndex(
  index: VirtualSizeIndex,
  target: number,
  viewportSize: number,
  currentOffset: number,
  align: VirtualScrollAlign = 'nearest',
): number | undefined {
  if (!Number.isInteger(target) || target < 0 || target >= index.count) {
    return undefined
  }
  const size = Math.max(0, viewportSize)
  const itemStart = index.offsetOf(target)
  const itemEnd = index.offsetOf(target + 1)
  const maxOffset = Math.max(0, index.totalSize - size)
  const clamp = (offset: number): number =>
    Math.min(maxOffset, Math.max(0, offset))

  switch (align) {
    case 'start':
      return clamp(itemStart)
    case 'end':
      return clamp(itemEnd - size)
    case 'center':
      return clamp(itemStart - (size - (itemEnd - itemStart)) / 2)
    case 'nearest': {
      const current = clamp(currentOffset)
      if (itemStart >= current && itemEnd <= current + size) return current
      if (itemEnd - itemStart >= size || itemStart < current) {
        return clamp(itemStart)
      }
      return clamp(itemEnd - size)
    }
  }
}

/** A windowed list and its scroll position before its items changed. */
export interface VirtualPlaceInput<TKey> {
  keys: readonly TKey[]
  index: VirtualSizeIndex
  bodyOffset: number
  viewportSize: number
}

/**
 * Body offset that keeps the reader's place after items were added, removed,
 * moved or resized (docs/plans/shared-row-virtualization.md, rules 5 and 8).
 *
 * The first visible item that still exists keeps its distance to the top of the
 * viewport. If it is now shorter than its clipped part, 1px of it stays visible.
 * When no visible item survives, the next survivor in the old order goes to the
 * top, or else the last one before it. `undefined` means that nothing survived.
 *
 * A list that ends above the viewport keeps its end in place, and one that
 * starts below it keeps its start, so whatever is in view does not move.
 *
 * `nextIndexOf` returns the new index of a key, or -1.
 */
export function getOffsetForPlace<TKey>(
  previous: VirtualPlaceInput<TKey>,
  nextIndexOf: (key: TKey) => number,
  next: VirtualSizeIndex,
): number | undefined {
  const { keys, index, bodyOffset, viewportSize } = previous
  if (bodyOffset + viewportSize <= 0) return bodyOffset
  if (bodyOffset >= index.totalSize) {
    return bodyOffset + next.totalSize - index.totalSize
  }

  const first = index.indexAt(bodyOffset)
  for (let at = first; at < keys.length; at += 1) {
    const survivor = nextIndexOf(keys[at] as TKey)
    if (survivor < 0) continue
    const start = next.offsetOf(survivor)
    const distance = index.offsetOf(at) - bodyOffset
    if (distance >= viewportSize) return start
    const size = next.offsetOf(survivor + 1) - start
    return start - Math.max(distance, 1 - size)
  }
  for (let at = first - 1; at >= 0; at -= 1) {
    const survivor = nextIndexOf(keys[at] as TKey)
    if (survivor >= 0) return next.offsetOf(survivor)
  }
  return undefined
}

/**
 * Measured sizes cached by item key (spec "Cache lifetime"). Each entry keeps
 * the source object it was measured from, compared by identity only and
 * never read, so a refreshed object (a new row with the same id) falls back
 * to the estimate until it mounts and is measured again.
 *
 * The cache is a plain `Map`, deliberately outside Vue reactivity: consumer
 * objects stored here stay unobserved, and callers rebuild the size index
 * explicitly when measurements change instead of tracking every entry.
 */
export interface VirtualSizeCache<TKey> {
  /** Cached size for `key`, or `undefined` when missing or measured from another object. */
  get: (key: TKey, source: object) => number | undefined
  /** Records a measured size; returns whether the stored value changed. */
  set: (key: TKey, source: object, size: number) => boolean
  /**
   * Keeps only entries whose key is still present with the same source
   * object (`!==` drops it). Call on a `data` reference change.
   */
  prune: (current: Iterable<readonly [TKey, object]>) => void
  /** Forgets everything (column-set or viewport inline-size change). */
  clear: () => void
  readonly size: number
}

export function createVirtualSizeCache<TKey>(): VirtualSizeCache<TKey> {
  const entries = new Map<TKey, { source: object; size: number }>()
  return {
    get(key, source) {
      const entry = entries.get(key)
      return entry?.source === source ? entry.size : undefined
    },
    set(key, source, size) {
      if (!Number.isFinite(size) || size < 0) return false
      const entry = entries.get(key)
      if (entry?.source === source && entry.size === size) return false
      entries.set(key, { source, size })
      return true
    },
    prune(current) {
      const keep = new Map<TKey, object>()
      for (const [key, source] of current) keep.set(key, source)
      for (const [key, entry] of entries) {
        if (keep.get(key) !== entry.source) entries.delete(key)
      }
    },
    clear() {
      entries.clear()
    },
    get size() {
      return entries.size
    },
  }
}
