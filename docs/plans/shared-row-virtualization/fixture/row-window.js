/* global document, requestAnimationFrame */

/*
 * Prototype row window for the shared row virtualization exploration
 * (docs/plans/shared-row-virtualization.md). It is NOT production code and is
 * not part of any package: it exists so the Grid and Gantt prototypes can be
 * traced in a real browser.
 *
 * The point of the prototype is to test whether the shipped, DataTable-agnostic
 * math in `packages/vue/src/virtual-window.ts` serves a cell-focused grid and a
 * Gantt task list unchanged, so it imports that module directly (Vite serves
 * the TypeScript source) instead of copying it. Everything else in this file
 * is host glue that a real component would own: which row is pinned, how
 * rows render, and when focus moves.
 *
 * Offsets: the scroll element contains only body rows (each prototype keeps
 * its header outside the scroller), so the pre-body size the DataTable
 * subtracts is 0 here and `scrollTop` is the body offset.
 */

import {
  computeVirtualWindow,
  createFixedSizeIndex,
  createPrefixSizeIndex,
  createVirtualSizeCache,
  getAnchorAdjustment,
  getScrollOffsetForIndex,
} from '../../../../packages/vue/src/virtual-window.ts'

/**
 * @typedef {{ id: string }} PrototypeRow
 * @typedef {{
 *   viewport: HTMLElement,
 *   content: HTMLElement,
 *   rows: PrototypeRow[],
 *   mode: 'fixed' | 'measured',
 *   rowHeight: number,
 *   overscan: number,
 *   windowed: boolean,
 *   anchorOnInsert: boolean,
 *   renderRow: (row: PrototypeRow, index: number) => HTMLElement,
 *   updateRow: (element: HTMLElement, row: PrototypeRow, index: number) => void,
 *   afterRender?: () => void,
 * }} RowWindowOptions
 */

/** @param {RowWindowOptions} options */
export function createRowWindow(options) {
  const { viewport, content } = options
  let rows = options.rows
  /** @type {Map<string, number>} */
  let indexById = new Map()
  // Measured sizes keyed by row ID and checked against the row object, the
  // same cache contract the DataTable uses ("Cache lifetime").
  const sizes = createVirtualSizeCache()
  /** @type {import('../../../../packages/vue/src/virtual-window.ts').VirtualSizeIndex} */
  let sizeIndex
  /** @type {import('../../../../packages/vue/src/virtual-window.ts').VirtualWindow | undefined} */
  let current
  /** Row that must stay mounted: the host decides (focus or active row). */
  let pinnedId
  /** @type {Map<string, HTMLElement>} */
  const elements = new Map()
  const spacers = {
    before: spacer('before'),
    between: spacer('between'),
    after: spacer('after'),
  }
  /** Size changes seen by the last measurement pass, for the trace. */
  let lastAnchorDelta = 0

  function spacer(position) {
    const element = document.createElement('div')
    element.setAttribute('aria-hidden', 'true')
    element.dataset.virtualSpacer = position
    return element
  }

  function rebuild() {
    indexById = new Map(rows.map((row, index) => [row.id, index]))
    sizeIndex =
      options.mode === 'fixed'
        ? createFixedSizeIndex(rows.length, options.rowHeight)
        : createPrefixSizeIndex(
            rows.length,
            (index) =>
              sizes.get(rows[index].id, rows[index]) ?? options.rowHeight,
          )
  }

  function compute() {
    const pinned = pinnedId === undefined ? undefined : indexById.get(pinnedId)
    current = options.windowed
      ? computeVirtualWindow({
          index: sizeIndex,
          bodyOffset: viewport.scrollTop,
          viewportSize: viewport.clientHeight,
          overscan: options.overscan,
          pinned,
        })
      : {
          start: 0,
          end: rows.length,
          pinned: [],
          visibleStart: 0,
          visibleEnd: rows.length,
          count: rows.length,
          spacers: [],
        }
    return current
  }

  function rowElement(index) {
    const row = rows[index]
    let element = elements.get(row.id)
    if (!element) {
      element = options.renderRow(row, index)
      element.dataset.rowId = row.id
      elements.set(row.id, element)
    }
    options.updateRow(element, row, index)
    return element
  }

  /*
   * Keyed reconciliation that never moves a row that stays mounted: moving
   * the focused row (remove plus insert) would blur it, which is exactly the
   * failure the pinned row exists to prevent. Nodes that leave are removed
   * first; the rows that stay are already in display order, so new nodes are
   * only ever inserted around them.
   */
  function place(desired) {
    const keep = new Set(desired)
    for (const node of [...content.childNodes]) {
      if (!keep.has(node)) content.removeChild(node)
    }
    let cursor = content.firstChild
    for (const node of desired) {
      if (node === cursor) {
        cursor = cursor.nextSibling
      } else {
        content.insertBefore(node, cursor)
      }
    }
    for (const [id, element] of elements) {
      if (!keep.has(element)) elements.delete(id)
    }
  }

  function paint() {
    const window = compute()
    const spacerSize = (position) =>
      window.spacers.find((entry) => entry.position === position)?.size ?? 0
    const withSpacer = (position) => {
      const size = spacerSize(position)
      if (size <= 0) return []
      spacers[position].style.blockSize = `${String(size)}px`
      return [spacers[position]]
    }
    const windowRows = []
    for (let index = window.start; index < window.end; index += 1) {
      windowRows.push(rowElement(index))
    }
    const pinned = window.pinned[0]
    const desired =
      pinned === undefined
        ? [...withSpacer('before'), ...windowRows, ...withSpacer('after')]
        : pinned < window.start
          ? [
              ...withSpacer('before'),
              rowElement(pinned),
              ...withSpacer('between'),
              ...windowRows,
              ...withSpacer('after'),
            ]
          : [
              ...withSpacer('before'),
              ...windowRows,
              ...withSpacer('between'),
              rowElement(pinned),
              ...withSpacer('after'),
            ]
    place(desired)
  }

  /*
   * Measured mode: read every mounted row's height after layout, cache it by
   * ID, and correct `scrollTop` for size changes above the first visible row
   * with the shipped `getAnchorAdjustment`. The DataTable does this from a
   * ResizeObserver and `nextTick`; the prototype measures synchronously so
   * each trace step is settled before it is read.
   */
  function measure() {
    if (options.mode !== 'measured') return false
    const changes = []
    for (const [id, element] of elements) {
      const index = indexById.get(id)
      if (index === undefined) continue
      const size = element.getBoundingClientRect().height
      if (!(size > 0)) continue
      const previous = sizeIndex.offsetOf(index + 1) - sizeIndex.offsetOf(index)
      sizes.set(id, rows[index], size)
      if (Math.abs(previous - size) > 0.01) {
        changes.push({ index, previousSize: previous, nextSize: size })
      }
    }
    if (changes.length === 0) return false
    const delta = getAnchorAdjustment(current?.visibleStart ?? 0, changes)
    rebuild()
    // Spacers must have their new sizes before scrollTop can move past the
    // old scroll height.
    paint()
    if (delta !== 0) {
      viewport.scrollTop += delta
      lastAnchorDelta += delta
    }
    return true
  }

  /** Renders, measures, and re-renders until the window is stable. */
  function render() {
    paint()
    for (let pass = 0; pass < 8 && measure(); pass += 1) paint()
    options.afterRender?.()
  }

  let frame
  viewport.addEventListener('scroll', () => {
    if (frame !== undefined) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      render()
    })
  })

  /**
   * Scrolls the minimum distance that fully reveals the row (`'nearest'`) and
   * mounts it in the same task, so the caller can focus it right away. In
   * measured mode the target may only have an estimate until it mounts, so
   * the reveal repeats once the measurement has settled.
   */
  function reveal(id) {
    for (let pass = 0; pass < 4; pass += 1) {
      const index = indexById.get(id)
      if (index === undefined) return false
      const offset = getScrollOffsetForIndex(
        sizeIndex,
        index,
        viewport.clientHeight,
        viewport.scrollTop,
        'nearest',
      )
      if (offset === undefined) return false
      if (Math.abs(offset - viewport.scrollTop) < 0.5 && pass > 0) break
      viewport.scrollTop = offset
      render()
    }
    return true
  }

  /*
   * Insertion with an ID anchor (approved exploration decision 1): remember
   * the first visible row by ID and its pixel offset from the viewport top,
   * which is negative when its top edge is clipped, then restore both after
   * the row set changes. The shipped `getAnchorAdjustment` only covers size
   * changes at stable indices, so this is the one calculation the prototype
   * adds.
   */
  function replaceRows(nextRows) {
    const window = current ?? compute()
    const anchorRow = rows[window.visibleStart]
    const anchorOffset =
      anchorRow === undefined
        ? 0
        : sizeIndex.offsetOf(window.visibleStart) - viewport.scrollTop
    rows = nextRows
    rebuild()
    paint()
    const nextIndex =
      anchorRow === undefined ? undefined : indexById.get(anchorRow.id)
    if (options.anchorOnInsert && nextIndex !== undefined) {
      viewport.scrollTop = sizeIndex.offsetOf(nextIndex) - anchorOffset
    }
    render()
    return {
      anchorId: anchorRow?.id,
      anchorOffset,
    }
  }

  rebuild()

  return {
    get rows() {
      return rows
    },
    get window() {
      return current
    },
    get sizeIndex() {
      return sizeIndex
    },
    indexOf: (id) => indexById.get(id),
    elementFor: (id) => elements.get(id),
    setPinned(id) {
      pinnedId = id
    },
    get pinnedId() {
      return pinnedId
    },
    takeAnchorDelta() {
      const delta = lastAnchorDelta
      lastAnchorDelta = 0
      return delta
    },
    render,
    reveal,
    replaceRows,
    /** Puts a row's top edge `offset` px from the viewport top (negative clips it). */
    placeRow(id, offset) {
      for (let pass = 0; pass < 6; pass += 1) {
        const index = indexById.get(id)
        if (index === undefined) return
        const target = sizeIndex.offsetOf(index) - offset
        if (Math.abs(viewport.scrollTop - target) < 0.5 && pass > 0) break
        viewport.scrollTop = target
        render()
      }
    },
  }
}
