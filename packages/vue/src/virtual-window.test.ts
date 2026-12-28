/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  computeVirtualWindow,
  createFixedSizeIndex,
  createPrefixSizeIndex,
  createVirtualSizeCache,
  getAnchorAdjustment,
  getOffsetForPlace,
  getScrollOffsetForIndex,
  normalizeItemSize,
  normalizeVirtualCount,
  type VirtualSizeIndex,
  type VirtualWindow,
} from './virtual-window'

function spacerSum(window: VirtualWindow): number {
  return window.spacers.reduce((sum, spacer) => sum + spacer.size, 0)
}

function mountedSize(index: VirtualSizeIndex, window: VirtualWindow): number {
  let size = index.offsetOf(window.end) - index.offsetOf(window.start)
  for (const pinned of window.pinned) {
    size += index.offsetOf(pinned + 1) - index.offsetOf(pinned)
  }
  return size
}

/** Measured-mode index built the way the DataTable layer will build it. */
function measuredIndex(
  keys: readonly string[],
  estimate: number,
  measured: ReadonlyMap<string, number>,
): VirtualSizeIndex {
  return createPrefixSizeIndex(
    keys.length,
    (index) => measured.get(keys[index] ?? '') ?? estimate,
  )
}

describe('normalizeVirtualCount', () => {
  it('floors, applies the minimum, and uses the default only when omitted', () => {
    expect(normalizeVirtualCount(undefined, 5, 1)).toBe(5)
    expect(normalizeVirtualCount(0, 5, 1)).toBe(1)
    expect(normalizeVirtualCount(-3, 5, 1)).toBe(1)
    expect(normalizeVirtualCount(2.7, 5, 1)).toBe(2)
    expect(normalizeVirtualCount(Number.NaN, 5, 1)).toBe(1)
    expect(normalizeVirtualCount(Number.POSITIVE_INFINITY, 5, 1)).toBe(1)
    expect(normalizeVirtualCount(-1, 0, 0)).toBe(0)
  })
})

describe('normalizeItemSize', () => {
  it('replaces non-finite and sub-pixel sizes with 1 and reports it', () => {
    expect(normalizeItemSize(40)).toEqual({ size: 40, replaced: false })
    expect(normalizeItemSize(40.5)).toEqual({ size: 40.5, replaced: false })
    expect(normalizeItemSize(0.5)).toEqual({ size: 1, replaced: true })
    expect(normalizeItemSize(Number.NaN)).toEqual({ size: 1, replaced: true })
    expect(normalizeItemSize(-10)).toEqual({ size: 1, replaced: true })
  })
})

describe('createFixedSizeIndex', () => {
  it('maps offsets and indices for uniform items', () => {
    const index = createFixedSizeIndex(100, 40)
    expect(index.totalSize).toBe(4000)
    expect(index.offsetOf(0)).toBe(0)
    expect(index.offsetOf(10)).toBe(400)
    expect(index.offsetOf(100)).toBe(4000)
    expect(index.offsetOf(500)).toBe(4000)
    expect(index.indexAt(0)).toBe(0)
    expect(index.indexAt(39.9)).toBe(0)
    expect(index.indexAt(40)).toBe(1)
    expect(index.indexAt(-5)).toBe(0)
    expect(index.indexAt(99_999)).toBe(99)
  })

  it('adds sparse extras (open detail rows) after their item', () => {
    const index = createFixedSizeIndex(
      10,
      40,
      new Map([
        [2, 100],
        [5, 60],
      ]),
    )
    expect(index.totalSize).toBe(400 + 160)
    expect(index.offsetOf(2)).toBe(80)
    expect(index.offsetOf(3)).toBe(220)
    expect(index.offsetOf(6)).toBe(240 + 160)
    expect(index.indexAt(219)).toBe(2)
    expect(index.indexAt(220)).toBe(3)
  })

  it('ignores invalid extras', () => {
    const index = createFixedSizeIndex(
      3,
      10,
      new Map([
        [-1, 50],
        [1, Number.NaN],
        [2, -4],
        [9, 50],
      ]),
    )
    expect(index.totalSize).toBe(30)
  })

  it('reports -1 for an empty set', () => {
    const index = createFixedSizeIndex(0, 40)
    expect(index.totalSize).toBe(0)
    expect(index.indexAt(0)).toBe(-1)
  })
})

describe('createPrefixSizeIndex', () => {
  it('sums mixed measured and estimated items', () => {
    const keys = ['a', 'b', 'c', 'd', 'e']
    const index = measuredIndex(
      keys,
      40,
      new Map([
        ['b', 72.5],
        ['d', 20],
      ]),
    )
    expect(index.offsetOf(1)).toBe(40)
    expect(index.offsetOf(2)).toBe(112.5)
    expect(index.offsetOf(4)).toBe(172.5)
    expect(index.totalSize).toBe(212.5)
    expect(index.indexAt(112.4)).toBe(1)
    expect(index.indexAt(112.5)).toBe(2)
  })

  it('treats bad sizes as zero and skips zero-size items in lookups', () => {
    const sizes = [10, Number.NaN, -5, 0, 10]
    const index = createPrefixSizeIndex(sizes.length, (i) => sizes[i] ?? 0)
    expect(index.totalSize).toBe(20)
    // Items 1–3 occupy no space, so offset 10 belongs to item 4.
    expect(index.indexAt(10)).toBe(4)
  })

  it('matches the fixed index when every item uses the estimate', () => {
    const fixed = createFixedSizeIndex(1000, 33)
    const prefix = createPrefixSizeIndex(1000, () => 33)
    for (const offset of [0, 1, 32.9, 33, 16_500, 32_999]) {
      expect(prefix.indexAt(offset)).toBe(fixed.indexAt(offset))
    }
  })
})

describe('computeVirtualWindow (fixed mode)', () => {
  const index = createFixedSizeIndex(1000, 40)

  it('mounts the top of the set plus overscan below', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 0,
      viewportSize: 400,
      overscan: 5,
    })
    expect(window).toMatchObject({
      start: 0,
      end: 15,
      visibleStart: 0,
      visibleEnd: 10,
      pinned: [],
      count: 1000,
    })
    expect(window.spacers).toEqual([{ position: 'after', size: 985 * 40 }])
  })

  it('mounts the middle with spacers on both sides', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 4000,
      viewportSize: 400,
      overscan: 5,
    })
    expect(window).toMatchObject({
      start: 95,
      end: 115,
      visibleStart: 100,
      visibleEnd: 110,
    })
    expect(window.spacers).toEqual([
      { position: 'before', size: 95 * 40 },
      { position: 'after', size: 885 * 40 },
    ])
    expect(spacerSum(window) + mountedSize(index, window)).toBe(index.totalSize)
  })

  it('mounts the bottom without an after spacer', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 40_000 - 400,
      viewportSize: 400,
      overscan: 5,
    })
    expect(window).toMatchObject({
      start: 985,
      end: 1000,
      visibleStart: 990,
      visibleEnd: 1000,
    })
    expect(window.spacers).toEqual([{ position: 'before', size: 985 * 40 }])
  })

  it('stays at the end when scrolled past it', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 50_000,
      viewportSize: 400,
      overscan: 5,
    })
    expect(window).toMatchObject({
      start: 995,
      end: 1000,
      visibleStart: 1000,
      visibleEnd: 1000,
    })
  })

  it('counts only the body part of the viewport while the header is in view', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: -100,
      viewportSize: 400,
      overscan: 1,
    })
    // 300px of body is visible: rows 0–7 (row 7 starts at 280).
    expect(window).toMatchObject({ visibleStart: 0, visibleEnd: 8, end: 9 })
  })

  it('mounts only overscan for a viewport with no size', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 0,
      viewportSize: 0,
      overscan: 3,
    })
    expect(window).toMatchObject({ start: 0, end: 3, visibleEnd: 0 })
  })

  it('stays within the deterministic mounted-row budget at a non-aligned offset', () => {
    // Spec budget: ceil(400 / 40) + 1 intersecting rows + 2 × overscan + 1 pinned.
    for (const offset of [0, 13, 4020, 39_000.5]) {
      const window = computeVirtualWindow({
        index,
        bodyOffset: offset,
        viewportSize: 400,
        overscan: 5,
        pinned: 500,
      })
      const mounted = window.end - window.start + window.pinned.length
      expect(mounted).toBeLessThanOrEqual(11 + 2 * 5 + 1)
    }
    const nonAligned = computeVirtualWindow({
      index,
      bodyOffset: 4020,
      viewportSize: 400,
      overscan: 5,
    })
    expect(nonAligned.visibleEnd - nonAligned.visibleStart).toBe(11)
  })

  it('mounts more or fewer items after a resize and keeps the place', () => {
    const at = (viewportSize: number) =>
      computeVirtualWindow({
        index,
        bodyOffset: 4000,
        viewportSize,
        overscan: 5,
      })
    expect(at(400)).toMatchObject({ start: 95, visibleStart: 100, end: 115 })
    expect(at(800)).toMatchObject({ start: 95, visibleStart: 100, end: 125 })
    expect(at(120)).toMatchObject({ start: 95, visibleStart: 100, end: 108 })
  })

  it('returns an empty window for an empty set', () => {
    expect(
      computeVirtualWindow({
        index: createFixedSizeIndex(0, 40),
        bodyOffset: 100,
        viewportSize: 400,
        overscan: 5,
      }),
    ).toEqual({
      start: 0,
      end: 0,
      pinned: [],
      visibleStart: 0,
      visibleEnd: 0,
      count: 0,
      spacers: [],
    })
  })
})

describe('computeVirtualWindow pinned items', () => {
  const index = createFixedSizeIndex(1000, 40)

  it('splits the gap above the window around a pinned item', () => {
    // Spec example: focus row 5, scroll to row 100.
    const window = computeVirtualWindow({
      index,
      bodyOffset: 4000,
      viewportSize: 400,
      overscan: 5,
      pinned: 5,
    })
    expect(window.pinned).toEqual([5])
    expect(window.start).toBe(95)
    expect(window.end).toBe(115)
    expect(window.spacers).toEqual([
      { position: 'before', size: 5 * 40 },
      { position: 'between', size: (95 - 6) * 40 },
      { position: 'after', size: 885 * 40 },
    ])
    expect(spacerSum(window) + mountedSize(index, window)).toBe(index.totalSize)
  })

  it('splits the gap below the window around a pinned item', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 0,
      viewportSize: 400,
      overscan: 5,
      pinned: 900,
    })
    expect(window.pinned).toEqual([900])
    expect(window.spacers).toEqual([
      { position: 'between', size: (900 - 15) * 40 },
      { position: 'after', size: 99 * 40 },
    ])
    expect(spacerSum(window) + mountedSize(index, window)).toBe(index.totalSize)
  })

  it('reports no pinned item when it is inside the window or out of range', () => {
    for (const pinned of [100, -1, 1000, 2.5]) {
      const window = computeVirtualWindow({
        index,
        bodyOffset: 4000,
        viewportSize: 400,
        overscan: 5,
        pinned,
      })
      expect(window.pinned).toEqual([])
      expect(window.spacers.map((spacer) => spacer.position)).toEqual([
        'before',
        'after',
      ])
    }
  })

  it('omits a zero-size between spacer next to the window', () => {
    const window = computeVirtualWindow({
      index,
      bodyOffset: 4000,
      viewportSize: 400,
      overscan: 5,
      pinned: 94,
    })
    expect(window.pinned).toEqual([94])
    expect(window.spacers.map((spacer) => spacer.position)).toEqual([
      'before',
      'after',
    ])
  })
})

describe('measured mode', () => {
  const keys = Array.from({ length: 200 }, (_, i) => `row-${String(i)}`)

  it('keeps measured sizes attached to keys across a reorder', () => {
    const cache = createVirtualSizeCache<string>()
    const objects = new Map(keys.map((key) => [key, { key }]))
    const sizes = new Map<string, number>()
    for (const key of ['row-3', 'row-150']) {
      const source = objects.get(key)
      if (!source) throw new Error('missing row')
      cache.set(key, source, 90)
      sizes.set(key, 90)
    }
    const reversed = [...keys].reverse()
    const lookup = (order: readonly string[]) =>
      createPrefixSizeIndex(order.length, (i) => {
        const key = order[i] ?? ''
        const source = objects.get(key)
        return (source && cache.get(key, source)) ?? 40
      })
    const before = lookup(keys)
    const after = lookup(reversed)
    expect(before.totalSize).toBe(after.totalSize)
    // row-150 is display index 49 after reversing.
    expect(after.offsetOf(50) - after.offsetOf(49)).toBe(90)
    expect(after.offsetOf(197) - after.offsetOf(196)).toBe(90)
  })

  for (const mode of ['fixed', 'measured'] as const) {
    for (const insertAt of [0, 10]) {
      it(`shifts later offsets by the estimate when an item is inserted at ${String(insertAt)} (${mode})`, () => {
        const measured = new Map(
          mode === 'measured'
            ? [
                ['row-5', 64],
                ['row-12', 80],
              ]
            : [],
        )
        const nextKeys = [...keys]
        nextKeys.splice(insertAt, 0, 'inserted')
        const build = (order: readonly string[]) =>
          mode === 'fixed'
            ? createFixedSizeIndex(order.length, 40)
            : measuredIndex(order, 40, measured)
        const oldIndex = build(keys)
        const newIndex = build(nextKeys)

        expect(newIndex.totalSize).toBe(oldIndex.totalSize + 40)
        for (let i = 0; i < keys.length; i += 1) {
          const shifted = i >= insertAt ? i + 1 : i
          expect(newIndex.offsetOf(shifted)).toBe(
            oldIndex.offsetOf(i) + (i >= insertAt ? 40 : 0),
          )
        }
        if (mode === 'measured') {
          // Measured heights stay with their keys.
          const at = nextKeys.indexOf('row-12')
          expect(newIndex.offsetOf(at + 1) - newIndex.offsetOf(at)).toBe(80)
        }

        // The window over the new set equals a fresh computation, and the
        // scroll target of a row below the insertion grows by the estimate.
        const bodyOffset = 2000
        const fresh = computeVirtualWindow({
          index: build(nextKeys),
          bodyOffset,
          viewportSize: 400,
          overscan: 5,
        })
        expect(
          computeVirtualWindow({
            index: newIndex,
            bodyOffset,
            viewportSize: 400,
            overscan: 5,
          }),
        ).toEqual(fresh)
        const target = keys.indexOf('row-150')
        expect(
          getScrollOffsetForIndex(newIndex, target + 1, 400, 0, 'start'),
        ).toBe(
          (getScrollOffsetForIndex(oldIndex, target, 400, 0, 'start') ?? 0) +
            40,
        )
        if (insertAt > 0) {
          expect(getScrollOffsetForIndex(newIndex, 2, 400, 0, 'start')).toBe(
            getScrollOffsetForIndex(oldIndex, 2, 400, 0, 'start'),
          )
        }
      })
    }
  }
})

describe('getAnchorAdjustment', () => {
  it('corrects only for items above the first visible item', () => {
    expect(
      getAnchorAdjustment(10, [
        { index: 3, previousSize: 40, nextSize: 120 },
        { index: 10, previousSize: 40, nextSize: 400 },
        { index: 20, previousSize: 40, nextSize: 10 },
      ]),
    ).toBe(80)
  })

  it('shrinks the offset when an item above shrinks', () => {
    expect(
      getAnchorAdjustment(5, [{ index: 0, previousSize: 120, nextSize: 40 }]),
    ).toBe(-80)
  })

  it('treats a non-finite previous size as a newly measured item', () => {
    expect(
      getAnchorAdjustment(5, [
        { index: 1, previousSize: Number.NaN, nextSize: 30 },
      ]),
    ).toBe(30)
  })
})

describe('getScrollOffsetForIndex', () => {
  const index = createFixedSizeIndex(100, 40)

  it('aligns start, center, and end, clamped to the scrollable range', () => {
    expect(getScrollOffsetForIndex(index, 50, 400, 0, 'start')).toBe(2000)
    expect(getScrollOffsetForIndex(index, 50, 400, 0, 'end')).toBe(1640)
    expect(getScrollOffsetForIndex(index, 50, 400, 0, 'center')).toBe(1820)
    expect(getScrollOffsetForIndex(index, 99, 400, 0, 'start')).toBe(3600)
    expect(getScrollOffsetForIndex(index, 0, 400, 900, 'end')).toBe(0)
  })

  it('keeps the offset for nearest when the item is fully visible', () => {
    expect(getScrollOffsetForIndex(index, 12, 400, 400)).toBe(400)
    expect(getScrollOffsetForIndex(index, 20, 400, 400)).toBe(440)
    expect(getScrollOffsetForIndex(index, 5, 400, 400)).toBe(200)
  })

  it('aligns an item taller than the viewport to its start', () => {
    const tall = createFixedSizeIndex(10, 40, new Map([[4, 600]]))
    expect(getScrollOffsetForIndex(tall, 4, 400, 0)).toBe(160)
  })

  it('returns undefined for an index outside the set', () => {
    expect(getScrollOffsetForIndex(index, 100, 400, 0)).toBeUndefined()
    expect(getScrollOffsetForIndex(index, -1, 400, 0)).toBeUndefined()
    expect(getScrollOffsetForIndex(index, 1.5, 400, 0)).toBeUndefined()
  })
})

describe('getOffsetForPlace', () => {
  // Heights follow from the key, so an item keeps its own when it moves.
  const heights: Readonly<Record<string, number>> = {
    a: 40,
    b: 60,
    c: 40,
    d: 100,
    e: 40,
    f: 40,
    x: 30,
    y: 70,
  }
  const build = (
    keys: string,
    changed: Readonly<Record<string, number>> = {},
  ) =>
    createPrefixSizeIndex(keys.length, (at) => {
      const key = keys[at] ?? ''
      return changed[key] ?? heights[key] ?? 0
    })

  /** The new offset after the list `from` became `to`. */
  function move(
    from: string,
    bodyOffset: number,
    to: string,
    changed?: Readonly<Record<string, number>>,
    viewportSize = 100,
  ): number | undefined {
    return getOffsetForPlace(
      { keys: from.split(''), index: build(from), bodyOffset, viewportSize },
      (key) => to.indexOf(key),
      build(to, changed),
    )
  }

  it('keeps an unclipped first item where it is', () => {
    // c starts at 100, exactly at the top.
    expect(move('abcdef', 100, 'abcdef')).toBe(100)
    expect(move('abcdef', 100, 'xyabcdef')).toBe(200)
    expect(move('abcdef', 100, 'bcdef')).toBe(60)
    expect(move('abcdef', 100, 'fedcba')).toBe(180)
  })

  it('keeps the clipped part of a clipped first item', () => {
    // b starts at 40 and is clipped by 25.
    expect(move('abcdef', 65, 'abcdef')).toBe(65)
    expect(move('abcdef', 65, 'xyabcdef')).toBe(165)
    expect(move('abcdef', 65, 'bcdef')).toBe(25)
  })

  it('leaves the next visible item in place when the first one is removed', () => {
    // b is clipped by 25, so c is 35 below the top.
    expect(move('abcdef', 65, 'acdef')).toBe(40 - 35)
    expect(move('abcdef', 65, 'xyacdef')).toBe(140 - 35)
  })

  it('puts the next survivor on top when no visible item is left', () => {
    // b and c fill the viewport together with a part of d.
    expect(move('abcdef', 40, 'aef')).toBe(40)
    expect(move('abcdef', 40, 'aefx')).toBe(40)
  })

  it('falls back to the last survivor before, and then to nothing', () => {
    expect(move('abcdef', 240, 'xab')).toBe(70)
    expect(move('abcdef', 240, 'xy')).toBeUndefined()
    expect(move('abcdef', 240, '')).toBeUndefined()
  })

  it('leaves 1px of an item that is now shorter than its clipped part', () => {
    // d starts at 140 and is clipped by 80.
    expect(move('abcdef', 220, 'abcdef', { d: 50 })).toBe(140 + 49)
    expect(move('abcdef', 220, 'abcdef', { d: 90 })).toBe(220)
  })

  it('does not move what is beside a list that is out of view', () => {
    // The list starts below the viewport, so its start stays.
    expect(move('abc', -150, 'xyabc')).toBe(-150)
    // The list ended 10 above the viewport, so its end stays.
    expect(move('abc', 150, 'xyabc')).toBe(250)
    expect(move('abc', 150, '')).toBe(10)
  })

  it('handles a list that starts inside the viewport', () => {
    // a is 30 below the top.
    expect(move('abc', -30, 'xabc')).toBe(0)
    expect(move('abc', -30, 'bc')).toBe(-70)
  })
})

describe('createVirtualSizeCache', () => {
  it('returns a size only for the object it was measured from', () => {
    const cache = createVirtualSizeCache<string>()
    const original = { id: 'a' }
    expect(cache.set('a', original, 50)).toBe(true)
    expect(cache.set('a', original, 50)).toBe(false)
    expect(cache.get('a', original)).toBe(50)
    expect(cache.get('a', { id: 'a' })).toBeUndefined()
    expect(cache.set('a', original, Number.NaN)).toBe(false)
  })

  it('prunes removed keys and replaced objects on a data change', () => {
    const cache = createVirtualSizeCache<string>()
    const kept = { id: 'kept' }
    const replaced = { id: 'replaced' }
    cache.set('kept', kept, 50)
    cache.set('replaced', replaced, 60)
    cache.set('removed', { id: 'removed' }, 70)
    const refreshed = { id: 'replaced' }
    cache.prune([
      ['kept', kept],
      ['replaced', refreshed],
    ])
    expect(cache.size).toBe(1)
    expect(cache.get('kept', kept)).toBe(50)
    expect(cache.get('replaced', refreshed)).toBeUndefined()
    cache.clear()
    expect(cache.size).toBe(0)
  })

  it('changes the measured index when a replaced row falls back to the estimate', () => {
    const cache = createVirtualSizeCache<string>()
    const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    for (const row of rows) cache.set(row.id, row, 100)
    const build = (current: readonly { id: string }[]) =>
      createPrefixSizeIndex(current.length, (i) => {
        const row = current[i]
        return (row && cache.get(row.id, row)) ?? 40
      })
    expect(build(rows).offsetOf(2)).toBe(200)
    const next = [rows[0] ?? { id: 'a' }, { id: 'b' }, rows[2] ?? { id: 'c' }]
    cache.prune(next.map((row) => [row.id, row] as const))
    const index = build(next)
    expect(index.offsetOf(2)).toBe(140)
    expect(getScrollOffsetForIndex(index, 2, 50, 0, 'start')).toBe(140)
  })
})
