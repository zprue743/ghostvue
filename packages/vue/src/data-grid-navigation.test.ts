import { describe, expect, it } from 'vitest'

import {
  countFullyVisibleDataGridRows,
  getDataGridNavigationTarget,
  getDataGridPageStep,
  intersectDataGridRanges,
  type DataGridNavigationContext,
  type DataGridPosition,
} from './data-grid-navigation'

const press = (
  key: string,
  modifiers: Partial<
    Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>
  > = {},
) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...modifiers,
})

// Three rows (Design, Build, Test) by three columns (Task, Owner, Estimate).
const ltr: DataGridNavigationContext = {
  rowCount: 3,
  columnCount: 3,
  firstRow: 0,
  hasTotal: false,
  direction: 'ltr',
  pageStep: 1,
}
const rtl: DataGridNavigationContext = { ...ltr, direction: 'rtl' }

const at = (row: number, column: number): DataGridPosition => ({ row, column })

describe('getDataGridNavigationTarget', () => {
  it('moves one cell with each arrow in LTR', () => {
    expect(
      getDataGridNavigationTarget(press('ArrowRight'), at(1, 1), ltr),
    ).toEqual(at(1, 2))
    expect(
      getDataGridNavigationTarget(press('ArrowLeft'), at(1, 1), ltr),
    ).toEqual(at(1, 0))
    expect(
      getDataGridNavigationTarget(press('ArrowDown'), at(1, 1), ltr),
    ).toEqual(at(2, 1))
    expect(
      getDataGridNavigationTarget(press('ArrowUp'), at(1, 1), ltr),
    ).toEqual(at(0, 1))
  })

  it('follows the physical neighbor in RTL', () => {
    // In RTL the right-hand neighbor is the previous cell in reading order.
    expect(
      getDataGridNavigationTarget(press('ArrowRight'), at(1, 1), rtl),
    ).toEqual(at(1, 0))
    expect(
      getDataGridNavigationTarget(press('ArrowLeft'), at(1, 1), rtl),
    ).toEqual(at(1, 2))
  })

  it('stops at all four boundaries without wrapping', () => {
    // Build's Estimate is the last LTR column: ArrowRight keeps it.
    expect(
      getDataGridNavigationTarget(press('ArrowRight'), at(1, 2), ltr),
    ).toEqual(at(1, 2))
    expect(
      getDataGridNavigationTarget(press('ArrowLeft'), at(1, 0), ltr),
    ).toEqual(at(1, 0))
    expect(
      getDataGridNavigationTarget(press('ArrowUp'), at(0, 1), ltr),
    ).toEqual(at(0, 1))
    expect(
      getDataGridNavigationTarget(press('ArrowDown'), at(2, 1), ltr),
    ).toEqual(at(2, 1))
    expect(
      getDataGridNavigationTarget(press('ArrowLeft'), at(1, 2), rtl),
    ).toEqual(at(1, 2))
    expect(
      getDataGridNavigationTarget(press('ArrowRight'), at(1, 0), rtl),
    ).toEqual(at(1, 0))
  })

  it('maps Home and End to reading order in both directions', () => {
    for (const context of [ltr, rtl]) {
      expect(
        getDataGridNavigationTarget(press('Home'), at(1, 1), context),
      ).toEqual(at(1, 0))
      expect(
        getDataGridNavigationTarget(press('End'), at(1, 1), context),
      ).toEqual(at(1, 2))
    }
  })

  it('handles Ctrl+Home and Ctrl+End but leaves Meta chords to the platform', () => {
    expect(
      getDataGridNavigationTarget(
        press('Home', { ctrlKey: true }),
        at(2, 2),
        ltr,
      ),
    ).toEqual(at(0, 0))
    expect(
      getDataGridNavigationTarget(
        press('End', { ctrlKey: true }),
        at(0, 0),
        ltr,
      ),
    ).toEqual(at(2, 2))
    for (const key of ['Home', 'End', 'ArrowUp', 'ArrowDown']) {
      expect(
        getDataGridNavigationTarget(
          press(key, { metaKey: true }),
          at(1, 1),
          ltr,
        ),
      ).toBeNull()
    }
    expect(
      getDataGridNavigationTarget(
        press('ArrowDown', { ctrlKey: true }),
        at(1, 1),
        ltr,
      ),
    ).toBeNull()
  })

  it('pages by the step and clamps to the first and last row', () => {
    const tall = { ...ltr, rowCount: 10, pageStep: 3 }
    expect(
      getDataGridNavigationTarget(press('PageDown'), at(2, 1), tall),
    ).toEqual(at(5, 1))
    expect(
      getDataGridNavigationTarget(press('PageDown'), at(8, 1), tall),
    ).toEqual(at(9, 1))
    expect(
      getDataGridNavigationTarget(press('PageUp'), at(5, 1), tall),
    ).toEqual(at(2, 1))
    expect(
      getDataGridNavigationTarget(press('PageUp'), at(1, 1), tall),
    ).toEqual(at(0, 1))
  })

  it('leaves unlisted keys and Shift or Alt chords unhandled', () => {
    for (const key of [
      ' ',
      'a',
      'Delete',
      'Backspace',
      'Escape',
      'Tab',
      'Enter',
      'F2',
    ]) {
      expect(getDataGridNavigationTarget(press(key), at(1, 1), ltr)).toBeNull()
    }
    expect(
      getDataGridNavigationTarget(
        press('ArrowDown', { shiftKey: true }),
        at(1, 1),
        ltr,
      ),
    ).toBeNull()
    expect(
      getDataGridNavigationTarget(
        press('ArrowDown', { altKey: true }),
        at(1, 1),
        ltr,
      ),
    ).toBeNull()
  })

  it('goes up to the header only when it takes part', () => {
    const header: DataGridNavigationContext = { ...ltr, firstRow: -1 }
    const go = (key: string, row: number, context = header, ctrlKey = false) =>
      getDataGridNavigationTarget(press(key, { ctrlKey }), at(row, 1), context)
    expect(go('ArrowUp', 0)).toEqual(at(-1, 1))
    expect(go('ArrowUp', -1)).toEqual(at(-1, 1))
    expect(go('ArrowDown', -1)).toEqual(at(0, 1))
    expect(go('ArrowRight', -1)).toEqual(at(-1, 2))
    expect(go('Home', -1)).toEqual(at(-1, 0))
    expect(go('End', -1)).toEqual(at(-1, 2))
    // The other keys stay among the data rows.
    expect(go('PageUp', 0)).toEqual(at(0, 1))
    expect(go('PageUp', -1)).toEqual(at(-1, 1))
    expect(go('PageDown', -1, { ...header, pageStep: 2 })).toEqual(at(1, 1))
    expect(go('Home', -1, header, true)).toEqual(at(0, 0))
    expect(go('Home', 2, header, true)).toEqual(at(0, 0))
    expect(go('End', -1, header, true)).toEqual(at(2, 2))
  })

  it('reaches the header from the empty grid, which is row 0', () => {
    const empty: DataGridNavigationContext = {
      ...ltr,
      rowCount: 0,
      firstRow: -1,
    }
    expect(
      getDataGridNavigationTarget(press('ArrowUp'), at(0, 1), empty),
    ).toEqual(at(-1, 1))
    expect(
      getDataGridNavigationTarget(press('ArrowDown'), at(-1, 1), empty),
    ).toEqual(at(0, 1))
    expect(
      getDataGridNavigationTarget(
        press('End', { ctrlKey: true }),
        at(-1, 1),
        empty,
      ),
    ).toEqual(at(0, 2))
  })

  it('handles nothing when either axis is empty', () => {
    expect(
      getDataGridNavigationTarget(press('ArrowDown'), at(0, 0), {
        ...ltr,
        rowCount: 0,
      }),
    ).toBeNull()
    expect(
      getDataGridNavigationTarget(press('Home', { ctrlKey: true }), at(0, 0), {
        ...ltr,
        columnCount: 0,
      }),
    ).toBeNull()
  })
})

describe('getDataGridPageStep', () => {
  it('is max(1, count - 1) fully visible rows', () => {
    expect(getDataGridPageStep(0)).toBe(1)
    expect(getDataGridPageStep(1)).toBe(1)
    expect(getDataGridPageStep(2)).toBe(1)
    expect(getDataGridPageStep(3)).toBe(2)
    expect(getDataGridPageStep(12)).toBe(11)
  })
})

describe('countFullyVisibleDataGridRows', () => {
  // 20 rows, 40px each, starting at y = 100.
  const rows = (index: number) => ({
    top: 100 + index * 40,
    bottom: 140 + index * 40,
  })

  it('counts only rows entirely inside the visible range', () => {
    // 100..300 holds rows 0-4 exactly.
    expect(
      countFullyVisibleDataGridRows(20, rows, { top: 100, bottom: 300 }),
    ).toBe(5)
  })

  it('excludes partly visible rows and slivers at both edges', () => {
    // 110..310: row 0 is clipped at the top and row 5 is a sliver at the bottom.
    expect(
      countFullyVisibleDataGridRows(20, rows, { top: 110, bottom: 310 }),
    ).toBe(4)
  })

  it('returns 0 for a row taller than the visible range', () => {
    const tall = (index: number) => ({
      top: index * 500,
      bottom: (index + 1) * 500,
    })
    expect(
      countFullyVisibleDataGridRows(3, tall, { top: 100, bottom: 400 }),
    ).toBe(0)
  })

  it('returns 0 for an empty or fully clipped range', () => {
    expect(
      countFullyVisibleDataGridRows(20, rows, { top: 300, bottom: 300 }),
    ).toBe(0)
    expect(
      countFullyVisibleDataGridRows(0, rows, { top: 0, bottom: 1000 }),
    ).toBe(0)
  })

  it('measures only rows near the visible range', () => {
    const measured: number[] = []
    const measure = (index: number) => {
      measured.push(index)
      return rows(index)
    }
    countFullyVisibleDataGridRows(1000, measure, {
      top: 20_100,
      bottom: 20_300,
    })
    expect(measured.length).toBeLessThan(30)
  })
})

describe('intersectDataGridRanges', () => {
  it('narrows by the grid scroller, an enclosing scroller, and the viewport', () => {
    expect(
      intersectDataGridRanges({ top: -Infinity, bottom: Infinity }, [
        { top: 50, bottom: 600 },
        { top: 120, bottom: 900 },
        { top: 0, bottom: 500 },
      ]),
    ).toEqual({ top: 120, bottom: 500 })
  })
})
