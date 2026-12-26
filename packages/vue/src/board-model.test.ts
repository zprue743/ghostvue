/** @vitest-environment node */

import {
  indexBoard,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  type BoardCard,
  type BoardColumn,
} from '@ghostvue/core/board'
import { describe, expect, it } from 'vitest'

import {
  defaultBoardMessages,
  fallbackPlacement,
  initialColumnId,
  isBoardMoveOutcome,
  placementFromValue,
  placementValue,
  positionOptions,
  recoveryTarget,
  resolvePlacement,
} from './board-model'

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

  it('offers exactly the placements that a server with the same records accepts', () => {
    for (const { id } of CARDS) {
      for (const { id: columnId } of COLUMNS) {
        for (const option of positionOptions(index, id, columnId)) {
          expect(
            isValidBoardPlacement(index, id, columnId, option.placement),
          ).toBe(true)
          expect(
            isUnchangedBoardMove(index, id, columnId, option.placement),
          ).toBe(option.current)
        }
      }
    }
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

describe('suggestion validation', () => {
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
    const position = {
      column: { id: 'done', title: 'Done' },
      index: 1,
      count: 1,
    }
    expect(
      defaultBoardMessages.moved(card('login', 'done', 'Fix login'), position),
    ).toBe('Fix login moved to Done, 1 of 1.')
    expect(defaultBoardMessages.columnCount(1)).toBe('1 card')
    expect(defaultBoardMessages.columnCount(3)).toBe('3 cards')
    expect(
      defaultBoardMessages.currentOption(defaultBoardMessages.endOption),
    ).toBe('End of column (current position)')
  })
})
