/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  boardPosition,
  currentPlacement,
  defaultBoardMessages,
  fallbackPlacement,
  indexBoard,
  initialColumnId,
  isBoardMoveOutcome,
  isUnchangedMove,
  isValidPlacement,
  placementFromValue,
  placementValue,
  positionOptions,
  recoveryTarget,
  resolvePlacement,
} from './board-model'
import type { BoardCard, BoardColumn } from './ghost-board'

/*
 * Framework-neutral GhostBoard model (docs/components/board-spec.md, "Test
 * plan", internal model) on the worked triage fixture.
 */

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

describe('position options', () => {
  const labels = (columnId: string, cardId: string) =>
    positionOptions(index, cardId, columnId).map(
      (option) => `${option.value}${option.current ? ' (current)' : ''}`,
    )

  it('lists Before each other card, then End, marking the current position', () => {
    expect(labels('todo', 'auth')).toEqual([
      'before:login',
      'before:docs',
      'end (current)',
    ])
    expect(labels('todo', 'login')).toEqual([
      'before:docs (current)',
      'before:auth',
      'end',
    ])
  })

  it('marks nothing current in another column', () => {
    expect(labels('doing', 'login')).toEqual(['before:vue', 'end'])
  })

  it('offers only End in an empty column or one holding only the moving card', () => {
    expect(labels('done', 'login')).toEqual(['end'])
    expect(labels('doing', 'vue')).toEqual(['end (current)'])
  })

  it('round-trips placement values, including IDs that look like prefixes', () => {
    for (const placement of [
      { kind: 'end' } as const,
      { kind: 'before', cardId: 'end' } as const,
      { kind: 'before', cardId: 'before:x' } as const,
    ]) {
      expect(placementFromValue(placementValue(placement))).toEqual(placement)
    }
    expect(placementFromValue('nonsense')).toBeUndefined()
  })
})

describe('unchanged detection', () => {
  it('treats before the following card and end for the last card as unchanged', () => {
    expect(currentPlacement(index, 'login')).toEqual({
      kind: 'before',
      cardId: 'docs',
    })
    expect(
      isUnchangedMove(index, 'login', 'todo', {
        kind: 'before',
        cardId: 'docs',
      }),
    ).toBe(true)
    expect(isUnchangedMove(index, 'auth', 'todo', { kind: 'end' })).toBe(true)
    expect(isUnchangedMove(index, 'login', 'todo', { kind: 'end' })).toBe(false)
    expect(
      isUnchangedMove(index, 'auth', 'todo', {
        kind: 'before',
        cardId: 'login',
      }),
    ).toBe(false)
    expect(isUnchangedMove(index, 'vue', 'done', { kind: 'end' })).toBe(false)
  })
})

describe('suggestion validation', () => {
  it('accepts end and before a card in the column that is not the moving card', () => {
    expect(isValidPlacement(index, 'csv', 'todo', { kind: 'end' })).toBe(true)
    expect(
      isValidPlacement(index, 'csv', 'todo', {
        kind: 'before',
        cardId: 'docs',
      }),
    ).toBe(true)
  })

  it('falls back to the current position in the own column and to end elsewhere', () => {
    const missing = { kind: 'before', cardId: 'gone' } as const
    const self = { kind: 'before', cardId: 'docs' } as const
    const elsewhere = { kind: 'before', cardId: 'vue' } as const
    expect(resolvePlacement(index, 'docs', 'todo', missing)).toEqual({
      kind: 'before',
      cardId: 'auth',
    })
    expect(resolvePlacement(index, 'docs', 'todo', self)).toEqual({
      kind: 'before',
      cardId: 'auth',
    })
    expect(resolvePlacement(index, 'docs', 'todo', elsewhere)).toEqual({
      kind: 'before',
      cardId: 'auth',
    })
    expect(resolvePlacement(index, 'docs', 'triage', elsewhere)).toEqual({
      kind: 'end',
    })
    expect(resolvePlacement(index, 'docs', 'triage', undefined)).toEqual({
      kind: 'end',
    })
    expect(fallbackPlacement(index, 'auth', 'todo')).toEqual({ kind: 'end' })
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
    expect(isValidPlacement(reordered, 'csv', 'todo', placement)).toBe(true)
    const left = indexBoard(COLUMNS, [
      ...CARDS.filter((c) => c.id !== 'docs'),
      card('docs', 'done', 'Update docs'),
    ])
    expect(isValidPlacement(left, 'csv', 'todo', placement)).toBe(false)
    const noColumn = indexBoard(
      COLUMNS.filter((column) => column.id !== 'todo'),
      CARDS,
    )
    expect(isValidPlacement(noColumn, 'csv', 'todo', { kind: 'end' })).toBe(
      false,
    )
  })
})

describe('openMove initial destinations', () => {
  it('uses a valid column and falls back to the own column for a missing one', () => {
    expect(initialColumnId(index, 'csv', { toColumnId: 'done' })).toBe('done')
    expect(initialColumnId(index, 'csv', { toColumnId: 'sprint' })).toBe(
      'triage',
    )
    expect(initialColumnId(index, 'csv', undefined)).toBe('triage')
  })

  it('validates an initial placement like a suggestion', () => {
    expect(
      resolvePlacement(index, 'csv', 'todo', {
        kind: 'before',
        cardId: 'docs',
      }),
    ).toEqual({ kind: 'before', cardId: 'docs' })
    expect(
      resolvePlacement(index, 'csv', 'todo', {
        kind: 'before',
        cardId: 'gone',
      }),
    ).toEqual({ kind: 'end' })
  })
})

describe('outcomes and recovery', () => {
  it('accepts only well-formed outcomes', () => {
    expect(isBoardMoveOutcome({ status: 'accepted' })).toBe(true)
    expect(isBoardMoveOutcome({ status: 'rejected', message: 'No.' })).toBe(
      true,
    )
    expect(isBoardMoveOutcome({ status: 'rejected' })).toBe(false)
    expect(isBoardMoveOutcome({ status: 'rejected', message: '' })).toBe(false)
    expect(isBoardMoveOutcome('accepted')).toBe(false)
    expect(isBoardMoveOutcome(undefined)).toBe(false)
  })

  it('recovers to the next card, the previous card, the column, then the region', () => {
    const without = (...ids: string[]) =>
      indexBoard(
        COLUMNS,
        CARDS.filter((c) => !ids.includes(c.id)),
      )
    expect(recoveryTarget(index, without('docs'), 'docs')).toEqual({
      kind: 'card',
      id: 'auth',
    })
    expect(recoveryTarget(index, without('csv'), 'csv')).toEqual({
      kind: 'card',
      id: 'crash',
    })
    expect(recoveryTarget(index, without('vue'), 'vue')).toEqual({
      kind: 'column',
      id: 'doing',
    })
    expect(
      recoveryTarget(
        index,
        indexBoard(
          COLUMNS.filter((column) => column.id !== 'doing'),
          CARDS,
        ),
        'vue',
      ),
    ).toEqual({ kind: 'region' })
  })

  it('formats the default English messages', () => {
    const position = { column: at(COLUMNS, 3), index: 1, count: 1 }
    expect(defaultBoardMessages.moved(at(CARDS, 2), position)).toBe(
      'Fix login moved to Done, 1 of 1.',
    )
    expect(defaultBoardMessages.columnCount(1)).toBe('1 card')
    expect(defaultBoardMessages.columnCount(3)).toBe('3 cards')
    expect(
      defaultBoardMessages.currentOption(defaultBoardMessages.endOption),
    ).toBe('End of column (current position)')
  })
})
