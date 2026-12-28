/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  boardCards,
  boardPosition,
  currentBoardPlacement,
  indexBoard,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  type BoardCard,
  type BoardColumn,
  type BoardLane,
  type BoardPlacement,
} from './board-model.js'

/* The board model on the worked triage fixture (docs/components/board-spec.md). */

const COLUMNS: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const card = (id: string, columnId: string, title: string): BoardCard => ({
  id,
  columnId,
  title,
})

const CARDS: readonly BoardCard[] = [
  card('crash', 'triage', 'Crash on save'),
  card('csv', 'triage', 'Add CSV export'),
  card('login', 'todo', 'Fix login'),
  card('docs', 'todo', 'Update docs'),
  card('auth', 'todo', 'Refactor auth'),
  card('vue', 'doing', 'Upgrade Vue'),
]

const index = indexBoard(COLUMNS, CARDS)

function at<T>(list: readonly T[], i: number): T {
  const value = list[i]
  if (value === undefined) throw new Error(`Nothing at index ${String(i)}`)
  return value
}

describe('indexBoard', () => {
  it('groups cards by column in array order with 1-based positions', () => {
    expect(index.columns.map((column) => column.id)).toEqual([
      'triage',
      'todo',
      'doing',
      'done',
    ])
    expect(index.cardsByColumn.get('todo')?.map((c) => c.id)).toEqual([
      'login',
      'docs',
      'auth',
    ])
    expect(index.cardsByColumn.get('done')).toEqual([])
    expect(boardPosition(index, 'docs')).toEqual({
      column: COLUMNS[1],
      index: 2,
      count: 3,
    })
    expect(boardPosition(index, 'missing')).toBeUndefined()
  })

  it('keeps record identity and never mutates the inputs', () => {
    const columns = Object.freeze([...COLUMNS])
    const cards = Object.freeze([...CARDS])
    const frozen = indexBoard(columns, cards)
    expect(frozen.entryById.get('login')?.card).toBe(CARDS[2])
    expect(frozen.columnById.get('todo')).toBe(COLUMNS[1])
  })

  it('reports duplicate IDs (first wins) and cards in unknown columns', () => {
    const problems = indexBoard(
      [...COLUMNS, { id: 'todo', title: 'Duplicate' }],
      [
        ...CARDS,
        card('login', 'done', 'Second Fix login'),
        card('ghost', 'sprint', 'Ghost'),
      ],
    )
    expect(problems.problems.duplicateColumnIds).toEqual(['todo'])
    expect(problems.problems.duplicateCardIds).toEqual(['login'])
    expect(problems.problems.unknownColumns).toEqual([
      { id: 'ghost', columnId: 'sprint' },
    ])
    expect(problems.columnById.get('todo')?.title).toBe('To do')
    expect(problems.entryById.get('login')?.column.id).toBe('todo')
    expect(problems.entryById.has('ghost')).toBe(false)
    expect(problems.cardsByColumn.get('done')).toEqual([])
  })
})

describe('unchanged detection', () => {
  it('treats before the following card and end for the last card as unchanged', () => {
    expect(currentBoardPlacement(index, 'login')).toEqual({
      kind: 'before',
      cardId: 'docs',
    })
    expect(
      isUnchangedBoardMove(index, 'login', 'todo', {
        kind: 'before',
        cardId: 'docs',
      }),
    ).toBe(true)
    expect(isUnchangedBoardMove(index, 'auth', 'todo', { kind: 'end' })).toBe(
      true,
    )
    expect(isUnchangedBoardMove(index, 'login', 'todo', { kind: 'end' })).toBe(
      false,
    )
    expect(
      isUnchangedBoardMove(index, 'auth', 'todo', {
        kind: 'before',
        cardId: 'login',
      }),
    ).toBe(false)
    expect(isUnchangedBoardMove(index, 'vue', 'done', { kind: 'end' })).toBe(
      false,
    )
  })
})

describe('placement validation', () => {
  it('accepts end and before a card in the column that is not the moving card', () => {
    expect(isValidBoardPlacement(index, 'csv', 'todo', { kind: 'end' })).toBe(
      true,
    )
    expect(
      isValidBoardPlacement(index, 'csv', 'todo', {
        kind: 'before',
        cardId: 'docs',
      }),
    ).toBe(true)
  })

  it('rejects the moving card, an unknown column and anything malformed', () => {
    const check = (columnId: string, placement: unknown) =>
      isValidBoardPlacement(
        index,
        'docs',
        columnId,
        placement as BoardPlacement,
      )
    expect(check('todo', { kind: 'before', cardId: 'docs' })).toBe(false)
    expect(check('todo', { kind: 'before', cardId: 'vue' })).toBe(false)
    expect(check('sprint', { kind: 'end' })).toBe(false)
    expect(check('todo', { kind: 'after', cardId: 'login' })).toBe(false)
    expect(check('todo', { kind: 'before' })).toBe(false)
    expect(check('todo', undefined)).toBe(false)
  })
})

describe('anchor and column rules against record changes', () => {
  it('keeps an anchor that only moved within the column and drops one that left', () => {
    const reordered = indexBoard(COLUMNS, [
      at(CARDS, 0),
      at(CARDS, 1),
      at(CARDS, 4),
      at(CARDS, 3),
      at(CARDS, 2),
      at(CARDS, 5),
    ])
    const placement = { kind: 'before', cardId: 'docs' } as const
    expect(isValidBoardPlacement(reordered, 'csv', 'todo', placement)).toBe(
      true,
    )
    const left = indexBoard(COLUMNS, [
      ...CARDS.filter((c) => c.id !== 'docs'),
      card('docs', 'done', 'Update docs'),
    ])
    expect(isValidBoardPlacement(left, 'csv', 'todo', placement)).toBe(false)
    const noColumn = indexBoard(
      COLUMNS.filter((column) => column.id !== 'todo'),
      CARDS,
    )
    expect(
      isValidBoardPlacement(noColumn, 'csv', 'todo', { kind: 'end' }),
    ).toBe(false)
  })
})

describe('lanes', () => {
  const LANES: readonly BoardLane[] = [
    { id: 'a', title: 'Team A' },
    { id: 'b', title: 'Team B' },
  ]
  const laneOf: Record<string, string | undefined> = {
    crash: 'a',
    csv: 'b',
    login: 'a',
    docs: 'b',
    auth: 'a',
    vue: 'gone',
  }
  const byLane = indexBoard(COLUMNS, CARDS, {
    lanes: [...LANES, { id: 'a', title: 'Again' }],
    cardLane: ({ id }) => laneOf[id],
  })
  const ids = (columnId: string, laneId?: string) =>
    boardCards(byLane, columnId, laneId)?.map((c) => c.id)

  it('groups the cards of a column by lane, in array order', () => {
    expect(byLane.lanes).toEqual(LANES)
    expect(ids('todo', 'a')).toEqual(['login', 'auth'])
    expect(ids('todo', 'b')).toEqual(['docs'])
    expect(ids('done', 'b')).toEqual([])
    expect(ids('todo')).toBeUndefined()
    expect(ids('todo', 'gone')).toBeUndefined()
    expect(ids('gone', 'a')).toBeUndefined()
  })

  it('reports duplicate lanes and leaves out cards without a known lane', () => {
    expect(byLane.problems.duplicateLaneIds).toEqual(['a'])
    expect(byLane.problems.unknownLanes).toEqual([
      { id: 'vue', laneId: 'gone' },
    ])
    expect(byLane.entryById.has('vue')).toBe(false)
  })

  it('counts positions and finds the current placement in the cell', () => {
    expect(boardPosition(byLane, 'auth')).toEqual({
      column: COLUMNS[1],
      lane: LANES[0],
      index: 2,
      count: 2,
    })
    expect(currentBoardPlacement(byLane, 'login')).toEqual({
      kind: 'before',
      cardId: 'auth',
    })
    expect(currentBoardPlacement(byLane, 'docs')).toEqual({ kind: 'end' })
  })

  it('checks a move in the lane it names', () => {
    const end: BoardPlacement = { kind: 'end' }
    const beforeDocs: BoardPlacement = { kind: 'before', cardId: 'docs' }
    expect(isUnchangedBoardMove(byLane, 'auth', 'todo', end, 'a')).toBe(true)
    expect(isUnchangedBoardMove(byLane, 'auth', 'todo', end, 'b')).toBe(false)
    const valid = (placement: BoardPlacement, laneId?: string) =>
      isValidBoardPlacement(byLane, 'login', 'todo', placement, laneId)
    expect(valid(beforeDocs, 'b')).toBe(true)
    expect(valid(beforeDocs, 'a')).toBe(false)
    expect(valid(end, 'gone')).toBe(false)
    expect(valid(end)).toBe(false)
  })

  it('adds no lane member without lanes', () => {
    expect(Object.keys(index)).not.toContain('lanes')
    expect(Object.keys(index.problems)).toEqual([
      'duplicateColumnIds',
      'duplicateCardIds',
      'unknownColumns',
    ])
    expect(boardPosition(index, 'login')).toStrictEqual({
      column: COLUMNS[1],
      index: 1,
      count: 3,
    })
    expect(boardCards(index, 'todo')).toHaveLength(3)
    expect(boardCards(index, 'todo', 'a')).toBeUndefined()
  })
})
