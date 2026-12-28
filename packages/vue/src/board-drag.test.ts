/** @vitest-environment node */

import {
  indexBoard,
  type BoardCard,
  type BoardColumn,
} from '@ghostvue/core/board'
import { describe, expect, it } from 'vitest'

import {
  pickLane,
  resolveDropTarget,
  sameDropTarget,
  visibleBox,
  type BoardDragBox,
  type BoardDropInput,
} from './board-drag'

/*
 * Drop target rules of a board pointer drag (docs/components/board-spec.md,
 * "Test plan", board model): target resolution from given boxes and the
 * visible zone, on the worked triage fixture.
 */

const COLUMNS: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const CARDS: readonly BoardCard[] = [
  { id: 'crash', columnId: 'triage', title: 'Crash on save' },
  { id: 'csv', columnId: 'triage', title: 'Add CSV export' },
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
]

const index = indexBoard(COLUMNS, CARDS)

const box = (
  left: number,
  top: number,
  right: number,
  bottom: number,
): BoardDragBox => ({ left, top, right, bottom })

const ZONE = box(0, 0, 1000, 800)

/*
 * Side by side: column i spans x 50 + 200i to 230 + 200i, cards stack from
 * y 100 at 50 px each (40 px tall). `rtl` mirrors the column order.
 */
function sideBySide(rtl = false) {
  const columnBox = (i: number) => {
    const slot = rtl ? COLUMNS.length - 1 - i : i
    return box(50 + 200 * slot, 50, 230 + 200 * slot, 650)
  }
  const cardBoxes = new Map<string, BoardDragBox>()
  COLUMNS.forEach((column, i) => {
    const columnArea = columnBox(i)
    index.cardsByColumn.get(column.id)?.forEach((card, j) => {
      cardBoxes.set(
        card.id,
        box(columnArea.left, 100 + 50 * j, columnArea.right, 140 + 50 * j),
      )
    })
  })
  return {
    columns: COLUMNS.map((column, i) => ({
      id: column.id,
      box: columnBox(i),
    })),
    cardBox: (id: string) => cardBoxes.get(id) ?? null,
  }
}

function input(
  draggedId: string,
  x: number,
  y: number,
  overrides: Partial<BoardDropInput> = {},
): BoardDropInput {
  return {
    x,
    y,
    zone: ZONE,
    draggedId,
    ordered: () => true,
    ...sideBySide(),
    ...overrides,
  }
}

describe('resolveDropTarget', () => {
  it('finds the column and a before placement by card midpoints (trace 1)', () => {
    expect(resolveDropTarget(index, input('login', 540, 110))).toEqual({
      columnId: 'doing',
      placement: { kind: 'before', cardId: 'vue' },
    })
    // Below the last midpoint: the end of the column.
    expect(resolveDropTarget(index, input('login', 540, 130))).toEqual({
      columnId: 'doing',
      placement: { kind: 'end' },
    })
  })

  it('skips the dragged card and treats its current position as no target (trace 2)', () => {
    expect(resolveDropTarget(index, input('auth', 340, 110))).toEqual({
      columnId: 'todo',
      placement: { kind: 'before', cardId: 'login' },
    })
    // Below Update docs: the end, where Refactor auth already is.
    expect(resolveDropTarget(index, input('auth', 340, 260))).toBeNull()
    // Before the card that already follows it is unchanged too.
    expect(resolveDropTarget(index, input('login', 340, 110))).toBeNull()
    expect(resolveDropTarget(index, input('login', 340, 150))).toBeNull()
    // Before its own box: still the card after it, so unchanged.
    expect(resolveDropTarget(index, input('docs', 340, 160))).toBeNull()
    expect(resolveDropTarget(index, input('docs', 340, 110))).toEqual({
      columnId: 'todo',
      placement: { kind: 'before', cardId: 'login' },
    })
  })

  it('offers only the end in an empty column and one holding only the dragged card (trace 3)', () => {
    expect(resolveDropTarget(index, input('vue', 740, 60))).toEqual({
      columnId: 'done',
      placement: { kind: 'end' },
    })
    expect(resolveDropTarget(index, input('vue', 540, 60))).toBeNull()
  })

  it('picks the nearest column in a gap and beyond the outer edges', () => {
    // Gap between To do (ends 430) and In progress (starts 450).
    expect(resolveDropTarget(index, input('crash', 445, 110))?.columnId).toBe(
      'doing',
    )
    expect(resolveDropTarget(index, input('crash', 435, 110))?.columnId).toBe(
      'todo',
    )
    expect(resolveDropTarget(index, input('vue', 990, 110))?.columnId).toBe(
      'done',
    )
    expect(resolveDropTarget(index, input('vue', 10, 110))?.columnId).toBe(
      'triage',
    )
    // Below every column, within the zone: the column containing x.
    expect(resolveDropTarget(index, input('crash', 340, 700))).toEqual({
      columnId: 'todo',
      placement: { kind: 'end' },
    })
  })

  it('resolves stacked columns by vertical extent and distance', () => {
    const stacked = COLUMNS.map((column, i) => ({
      id: column.id,
      box: box(50, 50 + 200 * i, 450, 230 + 200 * i),
    }))
    expect(
      resolveDropTarget(
        index,
        input('crash', 200, 470, { columns: stacked, cardBox: () => null }),
      )?.columnId,
    ).toBe('doing')
    // In the gap below To do: the nearest vertically.
    expect(
      resolveDropTarget(
        index,
        input('crash', 200, 244, { columns: stacked, cardBox: () => null }),
      )?.columnId,
    ).toBe('todo')
  })

  it('has no target outside the zone or without one', () => {
    expect(resolveDropTarget(index, input('login', 540, 900))).toBeNull()
    expect(resolveDropTarget(index, input('login', -5, 110))).toBeNull()
    expect(
      resolveDropTarget(index, input('login', 540, 110, { zone: null })),
    ).toBeNull()
  })

  it('never targets a hidden column', () => {
    const { columns } = sideBySide()
    const hidden = columns.map((column) =>
      column.id === 'doing'
        ? { ...column, box: box(0, 0, 0, 0) }
        : column.id === 'done'
          ? { ...column, box: null }
          : column,
    )
    expect(
      resolveDropTarget(index, input('crash', 540, 110, { columns: hidden }))
        ?.columnId,
    ).toBe('todo')
  })

  it('follows the boxes in RTL column order', () => {
    const rtl = sideBySide(true)
    // Done is rendered first (leftmost) in RTL.
    expect(resolveDropTarget(index, input('vue', 140, 60, rtl))?.columnId).toBe(
      'done',
    )
    expect(resolveDropTarget(index, input('login', 340, 110, rtl))).toEqual({
      columnId: 'doing',
      placement: { kind: 'before', cardId: 'vue' },
    })
  })

  it('scans in record order while a reorder animation runs in the column', () => {
    // Mid-animation boxes out of record order: Update docs drawn above Fix login.
    const crossing = new Map<string, BoardDragBox>([
      ['login', box(250, 150, 430, 190)],
      ['docs', box(250, 100, 430, 140)],
      ['auth', box(250, 200, 430, 240)],
    ])
    const cardBox = (id: string) => crossing.get(id) ?? null
    // Linear: the first card in record order whose midpoint is below y 130
    // is Fix login (170), not Update docs.
    expect(
      resolveDropTarget(
        index,
        input('crash', 340, 130, { cardBox, ordered: () => false }),
      ),
    ).toEqual({
      columnId: 'todo',
      placement: { kind: 'before', cardId: 'login' },
    })
    // A binary search over these boxes would land elsewhere: the reason the
    // board switches to the scan.
    expect(
      resolveDropTarget(index, input('crash', 340, 175, { cardBox })),
    ).toEqual({
      columnId: 'todo',
      placement: { kind: 'before', cardId: 'auth' },
    })
  })

  it('finds the same placement by binary search on a long ordered column', () => {
    const many: BoardCard[] = Array.from({ length: 300 }, (_, i) => ({
      id: `c${String(i)}`,
      columnId: 'todo',
      title: `Card ${String(i)}`,
    }))
    const big = indexBoard(COLUMNS, [...many, ...CARDS.slice(5)])
    const cardBox = (id: string) => {
      const n = Number(id.slice(1))
      return Number.isNaN(n) ? null : box(250, 100 + 50 * n, 430, 140 + 50 * n)
    }
    let reads = 0
    const counted = (id: string) => {
      reads += 1
      return cardBox(id)
    }
    expect(
      resolveDropTarget(
        big,
        input('vue', 340, 100 + 50 * 150 + 10, {
          cardBox: counted,
          zone: box(0, 0, 1000, 20_000),
        }),
      ),
    ).toEqual({
      columnId: 'todo',
      placement: { kind: 'before', cardId: 'c150' },
    })
    expect(reads).toBeLessThan(12)
  })
})

describe('visibleBox', () => {
  it('returns the padding box clipped to the viewport', () => {
    expect(
      visibleBox(
        box(-20, 100, 1200, 2000),
        { left: 2, top: 2 },
        { width: 1200, height: 1880 },
        { width: 1024, height: 768 },
      ),
    ).toEqual(box(0, 102, 1024, 768))
  })

  it('reflects a page scroll and a region resize', () => {
    const viewport = { width: 1024, height: 768 }
    const border = { left: 0, top: 0 }
    const inner = { width: 800, height: 400 }
    expect(visibleBox(box(0, 300, 800, 700), border, inner, viewport)).toEqual(
      box(0, 300, 800, 700),
    )
    // The page scrolled 250 px: the same region is higher on screen.
    expect(visibleBox(box(0, 50, 800, 450), border, inner, viewport)).toEqual(
      box(0, 50, 800, 450),
    )
    // The region grew taller than the viewport.
    expect(
      visibleBox(
        box(0, 50, 800, 1450),
        border,
        { width: 800, height: 1400 },
        viewport,
      ),
    ).toEqual(box(0, 50, 800, 768))
    // Scrolled out of view entirely.
    expect(
      visibleBox(box(0, -500, 800, -100), border, inner, viewport),
    ).toBeNull()
  })
})

describe('sameDropTarget', () => {
  it('compares column and placement', () => {
    const end = { columnId: 'done', placement: { kind: 'end' } } as const
    expect(sameDropTarget(end, { ...end })).toBe(true)
    expect(sameDropTarget(end, null)).toBe(false)
    expect(sameDropTarget(null, null)).toBe(true)
    expect(
      sameDropTarget(end, {
        columnId: 'done',
        placement: { kind: 'before', cardId: 'vue' },
      }),
    ).toBe(false)
  })
})

describe('lanes', () => {
  // A tall lane, a gap of 20, a short lane.
  const lanes = [
    { id: 'a', box: box(0, 0, 600, 500) },
    { id: 'b', box: box(0, 520, 600, 580) },
  ]

  it('picks the lane under the pointer, or else the nearest', () => {
    const at = (y: number) => pickLane(y, lanes)
    expect([at(-50), at(499), at(505), at(515), at(550), at(900)]).toEqual([
      'a',
      'a',
      'a',
      'b',
      'b',
      'b',
    ])
    expect(at(510)).toBe('a')
    expect(pickLane(10, [])).toBeUndefined()
    // A lane without a box, such as a hidden one, is never picked.
    expect(
      pickLane(0, [{ id: 'hidden', box: box(0, 0, 0, 0) }, ...lanes]),
    ).toBe('a')
  })

  it('resolves placements among the cards of the lane', () => {
    const byLane = indexBoard(COLUMNS, CARDS, {
      lanes: [
        { id: 'a', title: 'Team A' },
        { id: 'b', title: 'Team B' },
      ],
      cardLane: ({ id }) => (id === 'docs' ? 'b' : 'a'),
    })
    const boxes: Record<string, BoardDragBox> = {
      login: box(0, 0, 300, 40),
      auth: box(0, 50, 300, 90),
      docs: box(0, 0, 300, 40),
    }
    const target = (laneId: string, y: number) =>
      resolveDropTarget(
        byLane,
        input('crash', 100, y, {
          laneId,
          columns: [{ id: 'todo', box: box(0, 0, 300, 300) }],
          cardBox: (id) => boxes[id] ?? null,
        }),
      )
    expect(target('a', 10)).toEqual({
      columnId: 'todo',
      laneId: 'a',
      placement: { kind: 'before', cardId: 'login' },
    })
    expect(target('b', 10)?.placement).toEqual({
      kind: 'before',
      cardId: 'docs',
    })
    expect(target('b', 200)?.placement).toEqual({ kind: 'end' })
    expect(sameDropTarget(target('a', 200), target('b', 200))).toBe(false)
  })
})
