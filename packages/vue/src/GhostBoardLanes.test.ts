import type {
  BoardCard,
  BoardColumn,
  BoardLane,
  BoardMoveOutcome,
  BoardMoveRequest,
} from '@ghostvue/core/board'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, mergeProps, nextTick, shallowReactive } from 'vue'

import GhostBoard from './GhostBoard.vue'
import type {
  BoardColumnSlotProps,
  BoardExposed,
  BoardLaneSlotProps,
  BoardPlacementContext,
} from './ghost-board'

/*
 * Lanes of GhostBoard (docs/components/board-spec.md#board-additions-0-10-lanes)
 * on the worked fixture of its traces. Layout, dragging and real focus are in
 * tests/e2e/board-lanes.spec.ts.
 */

interface Issue extends BoardCard {
  readonly team?: string
}

const COLUMNS: readonly BoardColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const TEAM_A: BoardLane = { id: 'a', title: 'Team A' }
const TEAM_B: BoardLane = { id: 'b', title: 'Team B' }
const LANES: readonly BoardLane[] = [TEAM_A, TEAM_B]

/* Team B's card is between the two of Team A, so array order is not cell order. */
const CARDS: readonly Issue[] = [
  { id: 'login', columnId: 'todo', team: 'a', title: 'Fix login' },
  { id: 'auth', columnId: 'todo', team: 'b', title: 'Refactor auth' },
  { id: 'docs', columnId: 'todo', team: 'a', title: 'Update docs' },
]

const cardLane = (issue: Issue) => issue.team

const mounted: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountBoard(
  overrides: Record<string, unknown> = {},
  slots: Record<string, (props: never) => unknown> = {},
) {
  const answers: ((outcome: BoardMoveOutcome) => void)[] = []
  const requestMove = vi.fn<
    (request: BoardMoveRequest) => Promise<BoardMoveOutcome>
  >(
    () =>
      new Promise((resolve) => {
        answers.push(resolve)
      }),
  )
  const props = shallowReactive<Record<string, unknown>>({
    'aria-label': 'Work by team',
    columns: COLUMNS,
    cards: CARDS,
    lanes: LANES,
    cardLane,
    requestMove,
    ...overrides,
  })
  let exposed: BoardExposed | null = null
  const wrapper = mount(
    {
      setup: () => () =>
        h(
          GhostBoard as never,
          mergeProps(props, {
            ref: (value: unknown) => {
              exposed = value as BoardExposed | null
            },
          }),
          slots as never,
        ),
    },
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  return {
    props,
    requestMove,
    answer: async (outcome: BoardMoveOutcome) => {
      answers.shift()?.(outcome)
      await settle()
    },
    board: () => {
      if (!exposed) throw new Error('board not mounted')
      return exposed
    },
  }
}

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)
const $$ = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]
const cell = (laneId: string, columnId: string) =>
  $(`[data-lane-id="${laneId}"] > [data-column-id="${columnId}"]`)
const cellCards = (laneId: string, columnId: string) =>
  [
    ...(cell(laneId, columnId)?.querySelectorAll<HTMLElement>(
      '[data-part="card"]',
    ) ?? []),
  ].map((el) => el.dataset['cardId'])

type Field = 'lane' | 'column' | 'position'
const dialog = () => $('[data-board-part="dialog"]')
const field = (name: Field) => $(`[data-board-part="${name}-field"]`)
const trigger = (name: Field) =>
  field(name)?.querySelector<HTMLElement>('[data-part="trigger"]') ?? null
const chosen = (name: Field) => trigger(name)?.textContent.trim()
const fieldError = (name: Field) =>
  field(name)
    ?.querySelector('[data-part="error"]:not([hidden])')
    ?.textContent.trim()
const rootStatus = () =>
  $('[data-ghost-board] > [data-part="status"]')?.textContent

async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
  await flushPromises()
  await nextTick()
}

async function click(selector: string): Promise<void> {
  const target = $(selector)
  if (!target) throw new Error(`Nothing matches ${selector}`)
  target.click()
  await settle()
}

const open = (id: string) =>
  click(`[data-card-id="${id}"] [data-part="move-button"]`)
const submit = () => click('[data-board-part="move-confirm"]')

async function options(name: Field): Promise<HTMLElement[]> {
  trigger(name)?.click()
  await settle()
  return $$(`[data-board-list="${name}"] [role="option"]`)
}

async function choose(name: Field, label: string): Promise<void> {
  const list = await options(name)
  const option = list.find((el) => el.textContent.trim() === label)
  if (!option) {
    throw new Error(
      `No "${label}" in ${list.map((el) => el.textContent.trim()).join(', ')}`,
    )
  }
  option.click()
  await settle()
}

describe('GhostBoard without lanes', () => {
  it('adds no lane markup and no lane member to requests, positions, slots or contexts', async () => {
    const seen: unknown[] = []
    const { requestMove, answer } = mountBoard(
      {
        lanes: undefined,
        cardLane: undefined,
        suggestPlacement: (context: BoardPlacementContext) => {
          seen.push(context)
          return undefined
        },
        describeMove: (request: BoardMoveRequest) => {
          seen.push(request)
          return undefined
        },
      },
      {
        card: ({ position }: { position: object }) => {
          seen.push(position)
          return 'Card'
        },
        columnHeading: (props: { column: BoardColumn }) => {
          seen.push({ ...props })
          return props.column.title
        },
      },
    )
    expect($$('[data-part^="lane"], [data-lanes], [data-lane-id]')).toEqual([])
    expect($$('[data-part="region"] > section')).toHaveLength(3)
    expect($$('h3[data-part="column-heading"]')).toHaveLength(3)

    await open('login')
    expect(field('lane')).toBeNull()
    expect(document.activeElement).toBe(trigger('column'))
    await choose('column', 'Done')
    await submit()
    // `toStrictEqual` fails on a member that is present and `undefined`.
    expect(requestMove.mock.calls).toStrictEqual([
      [
        {
          cardId: 'login',
          fromColumnId: 'todo',
          toColumnId: 'done',
          placement: { kind: 'end' },
        },
      ],
    ])
    expect($('[data-part="move-status"]')?.textContent).toBe('Moving to Done…')
    await answer({ status: 'accepted' })
    expect(seen.length).toBeGreaterThan(8)
    for (const value of seen) {
      expect(
        Object.keys(value as object).filter((key) => /lane/i.test(key)),
      ).toEqual([])
    }
  })
})

describe('GhostBoard lanes', () => {
  it('renders every column in every lane, with the count and the names of the cell', () => {
    mountBoard()
    expect($('[data-ghost-board]')?.hasAttribute('data-lanes')).toBe(true)
    expect(
      $$('[data-part="region"] > section[data-part="lane"]').map(
        (el) => el.dataset['laneId'],
      ),
    ).toEqual(['a', 'b'])
    expect(cellCards('a', 'todo')).toEqual(['login', 'docs'])
    expect(cellCards('b', 'todo')).toEqual(['auth'])

    const nameOf = (el: HTMLElement | null) =>
      (el?.getAttribute('aria-labelledby') ?? '')
        .split(' ')
        .map((id) => document.getElementById(id)?.textContent.trim())
        .join(' ')
    expect($$('[data-part="lane"]').map(nameOf)).toEqual(['Team A', 'Team B'])
    const names = $$('[data-part="column"]').map(nameOf)
    expect(names).toEqual([
      'To do 2 cards Team A',
      'In progress 0 cards Team A',
      'Done 0 cards Team A',
      'To do 1 card Team B',
      'In progress 0 cards Team B',
      'Done 0 cards Team B',
    ])
    expect(new Set(names).size).toBe(names.length)
    const ids = $$('[id]').map((el) => el.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(
      cell('b', 'done')?.querySelector('[data-part="column-empty"]')
        ?.textContent,
    ).toBe('No cards')
  })

  it.each([
    [2, 'H2', 'H3'],
    [3, 'H3', 'H4'],
    [4, 'H4', 'H5'],
    [5, 'H5', 'H6'],
    [6, 'H6', 'H6'],
  ])(
    'with headingLevel %i puts lanes at %s and columns at %s',
    (headingLevel, laneTag, columnTag) => {
      mountBoard({ headingLevel })
      expect($$('[data-part="lane-heading"]').map((el) => el.tagName)).toEqual([
        laneTag,
        laneTag,
      ])
      expect(
        new Set($$('[data-part="column-heading"]').map((el) => el.tagName)),
      ).toEqual(new Set([columnTag]))
    },
  )

  it('passes the lane, its count and the position in the cell to the slots', () => {
    const headings: unknown[] = []
    const footers: unknown[] = []
    mountBoard(
      {},
      {
        laneHeading: ({ lane, count }: BoardLaneSlotProps) => {
          headings.push({ lane, count })
          return lane.title
        },
        columnFooter: ({ column, count, lane }: BoardColumnSlotProps) => {
          footers.push({ column, count, lane })
          return 'Footer'
        },
        card: ({
          position: { index, count, lane },
        }: {
          position: { index: number; count: number; lane: BoardLane }
        }) => `${String(index)} of ${String(count)} in ${lane.title}`,
      },
    )
    expect(headings).toEqual([
      { lane: TEAM_A, count: 2 },
      { lane: TEAM_B, count: 1 },
    ])
    expect(footers).toContainEqual({
      column: COLUMNS[0],
      count: 1,
      lane: TEAM_B,
    })
    expect(
      $$('[data-part="card-content"]').map((el) => el.textContent),
    ).toEqual(['1 of 2 in Team A', '2 of 2 in Team A', '1 of 1 in Team B'])
  })

  it('moves a card to another lane before a card (trace 1)', async () => {
    const contexts: BoardPlacementContext[] = []
    const { props, requestMove, answer } = mountBoard({
      suggestPlacement: (context: BoardPlacementContext) => {
        contexts.push(context)
        return undefined
      },
      describeMove: ({ toLaneId }: BoardMoveRequest) =>
        toLaneId === 'b'
          ? { tone: 'info', message: 'Team B plans on Monday.' }
          : undefined,
    })
    await open('login')
    expect(document.activeElement).toBe(trigger('lane'))
    expect(chosen('lane')).toBe('Team A')
    expect(dialog()?.textContent).toContain(
      'Currently in To do in Team A, 1 of 2.',
    )
    expect($('[data-board-part="move-notice"]')).toBeNull()

    await choose('lane', 'Team B')
    expect(chosen('column')).toBe('To do')
    expect(chosen('position')).toBe('End of column')
    expect(contexts.at(-1)).toEqual({
      card: CARDS[0],
      toColumn: COLUMNS[0],
      toLane: TEAM_B,
    })
    expect($('[data-board-part="move-notice"]')?.textContent).toContain(
      'Team B plans on Monday.',
    )
    // Only Team B's cards of this column are offered.
    const labels = (await options('position')).map((el) =>
      el.textContent.trim(),
    )
    expect(labels).toEqual(['Before Refactor auth', 'End of column'])
    await options('position')
    await choose('position', 'Before Refactor auth')
    await submit()
    const request = {
      cardId: 'login',
      fromColumnId: 'todo',
      toColumnId: 'todo',
      placement: { kind: 'before', cardId: 'auth' },
      fromLaneId: 'a',
      toLaneId: 'b',
    }
    expect(requestMove.mock.calls).toStrictEqual([[request]])
    expect(
      $('[data-card-id="login"] [data-part="move-status"]')?.textContent,
    ).toBe('Moving to To do in Team B…')

    props['cards'] = CARDS.map((card) =>
      card.id === 'login' ? { ...card, team: 'b' } : card,
    )
    await answer({ status: 'accepted' })
    expect(rootStatus()).toBe('Fix login moved to To do in Team B, 1 of 2.')
    expect(cellCards('b', 'todo')).toEqual(['login', 'auth'])
    expect(document.activeElement).toBe(
      $('[data-card-id="login"] [data-part="move-button"]'),
    )
  })

  it('keeps the dialog and the chosen lane when the move is refused (trace 3)', async () => {
    const { answer } = mountBoard()
    await open('login')
    await choose('lane', 'Team B')
    await submit()
    await answer({
      status: 'rejected',
      message: 'Team B has no room this week.',
    })
    expect($('[data-board-part="move-error"]')?.textContent).toContain(
      'Team B has no room this week.',
    )
    expect(chosen('lane')).toBe('Team B')
    expect(cellCards('a', 'todo')).toEqual(['login', 'docs'])
  })

  it('requests nothing for the same lane, column and position', async () => {
    const { requestMove } = mountBoard()
    await open('login')
    expect(chosen('position')).toBe('Before Update docs (current position)')
    await submit()
    expect(dialog()).toBeNull()
    expect(requestMove).not.toHaveBeenCalled()

    // The same column at the end of another lane is a change.
    await open('docs')
    await choose('lane', 'Team B')
    await submit()
    expect(requestMove).toHaveBeenCalledTimes(1)
  })

  it('clears a chosen lane that leaves, and needs a new one', async () => {
    const { props, requestMove } = mountBoard()
    await open('login')
    await choose('lane', 'Team B')
    props['lanes'] = [TEAM_A]
    await settle()
    expect(chosen('lane')).toBe('')
    expect(fieldError('lane')).toBe('Team B is no longer shown. Choose a lane.')
    expect(chosen('column')).toBe('To do')
    await submit()
    expect(requestMove).not.toHaveBeenCalled()
    expect(fieldError('lane')).toBe('Choose a lane.')
    expect(document.activeElement).toBe(trigger('lane'))
  })

  it('clears lane and column together when both leave in one update', async () => {
    const { props } = mountBoard()
    await open('login')
    await choose('lane', 'Team B')
    await choose('column', 'Done')
    props['lanes'] = [TEAM_A]
    props['columns'] = COLUMNS.slice(0, 2)
    await settle()
    expect(fieldError('lane')).toBe('Team B is no longer shown. Choose a lane.')
    expect(fieldError('column')).toBe(
      'Done is no longer shown. Choose a column.',
    )
  })

  it('keeps the choice without its lane when the app turns lanes off', async () => {
    const { props, requestMove } = mountBoard()
    await open('login')
    await choose('lane', 'Team B')
    await choose('column', 'Done')
    trigger('lane')?.focus()
    props['lanes'] = undefined
    await settle()
    expect(field('lane')).toBeNull()
    expect(document.activeElement).toBe(trigger('column'))
    expect([chosen('column'), chosen('position')]).toEqual([
      'Done',
      'End of column',
    ])
    await submit()
    expect(requestMove.mock.calls).toStrictEqual([
      [
        {
          cardId: 'login',
          fromColumnId: 'todo',
          toColumnId: 'done',
          placement: { kind: 'end' },
        },
      ],
    ])
  })

  it('needs no lane after lanes are turned off with the field cleared', async () => {
    const { props, requestMove } = mountBoard()
    await open('login')
    await choose('lane', 'Team B')
    props['lanes'] = [TEAM_A]
    await settle()
    props['lanes'] = undefined
    await settle()
    await choose('position', 'End of column')
    await submit()
    expect(requestMove).toHaveBeenCalledTimes(1)
  })

  it('starts with the lane of the card when the app turns lanes on', async () => {
    const { props, requestMove } = mountBoard({ lanes: undefined })
    await open('login')
    await choose('column', 'Done')
    props['lanes'] = LANES
    await settle()
    expect([chosen('lane'), chosen('column'), chosen('position')]).toEqual([
      'Team A',
      'Done',
      'End of column',
    ])
    await submit()
    expect(requestMove.mock.calls[0]?.[0]).toMatchObject({
      fromLaneId: 'a',
      toLaneId: 'a',
      toColumnId: 'done',
    })
  })

  it('clears a position whose card changes lane, and names the lane it left', async () => {
    const { props } = mountBoard()
    await open('login')
    await choose('lane', 'Team B')
    await choose('position', 'Before Refactor auth')
    props['cards'] = CARDS.map((card) =>
      card.id === 'auth' ? { ...card, team: 'a' } : card,
    )
    await settle()
    expect(fieldError('position')).toBe(
      'Refactor auth is no longer in To do in Team B. Choose a new position.',
    )
  })

  it('announces a change of lane by someone else while the dialog is open', async () => {
    const { props } = mountBoard()
    await open('login')
    props['cards'] = CARDS.map((card) =>
      card.id === 'login' ? { ...card, team: 'b' } : card,
    )
    await settle()
    expect(
      $('[data-board-part="dialog"] [data-part="status"]')?.textContent,
    ).toContain('Fix login is now in To do in Team B, 1 of 2.')
  })

  it('opens Move to… with the lane of openMove, or else the lane of the card', async () => {
    const { board } = mountBoard()
    expect(
      board().openMove('login', { toColumnId: 'done', toLaneId: 'b' }),
    ).toBe(true)
    await settle()
    expect([chosen('lane'), chosen('column')]).toEqual(['Team B', 'Done'])
    await click('[data-board-part="move-cancel"]')
    board().openMove('login', { toColumnId: 'done' })
    await settle()
    expect([chosen('lane'), chosen('column')]).toEqual(['Team A', 'Done'])
  })

  it('uses the lane messages an application supplies', async () => {
    const { props } = mountBoard({
      messages: {
        laneField: 'Team',
        chooseLane: 'Choose a team.',
        laneLeft: (title: string) => `${title} left.`,
      },
    })
    await open('login')
    expect(field('lane')?.querySelector('label')?.textContent).toBe('Team')
    await choose('lane', 'Team B')
    props['lanes'] = [TEAM_A]
    await settle()
    expect(fieldError('lane')).toBe('Team B left.')
    await submit()
    expect(fieldError('lane')).toBe('Choose a team.')
  })

  it('collapses a column in every lane and names each toggle by its lane', async () => {
    mountBoard({ defaultCollapsedColumns: [] })
    const toggles = () =>
      $$('[data-column-id="todo"] > [data-part="column-toggle"]')
    expect(toggles().map((el) => el.textContent.trim())).toEqual([
      'Cards in To do in Team A',
      'Cards in To do in Team B',
    ])
    toggles()[1]?.focus()
    toggles()[1]?.click()
    await settle()
    expect(
      $$('[data-collapsed]').map((el) => [
        el.parentElement?.dataset['laneId'],
        el.dataset['columnId'],
      ]),
    ).toEqual([
      ['a', 'todo'],
      ['b', 'todo'],
    ])
    expect(document.activeElement).toBe(toggles()[1])
  })
})

describe('GhostBoard lane warnings', () => {
  const warnings = () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    return () =>
      warn.mock.calls
        .map(([message]) => String(message))
        .filter((message) => message.includes('GHOST0'))
  }

  it('leaves out cards without a known lane and warns once for each lane', async () => {
    const messages = warnings()
    const { props } = mountBoard({
      cards: [
        ...CARDS,
        { id: 'x', columnId: 'todo', team: 'gone', title: 'X' },
        { id: 'y', columnId: 'todo', team: 'gone', title: 'Y' },
        { id: 'z', columnId: 'todo', title: 'Z' },
      ],
    })
    expect($$('[data-part="card"]')).toHaveLength(3)
    const first = messages()
    expect(first).toHaveLength(2)
    expect(first.every((message) => message.includes('GHOST088'))).toBe(true)
    props['cards'] = [...(props['cards'] as Issue[])]
    await settle()
    expect(messages()).toHaveLength(2)
  })

  it('ignores lanes without cardLane, with a warning', () => {
    const messages = warnings()
    mountBoard({ cardLane: undefined })
    expect($$('[data-part="lane"]')).toEqual([])
    expect($$('[data-part="card"]')).toHaveLength(3)
    expect(messages()).toHaveLength(1)
    expect(messages()[0]).toContain('GHOST087')
  })

  it('shows no card with an empty array of lanes', () => {
    warnings()
    mountBoard({ lanes: [] })
    expect($('[data-ghost-board]')?.hasAttribute('data-lanes')).toBe(true)
    expect($$('[data-part="lane"], [data-part="card"]')).toEqual([])
  })

  it('keeps the first of two lanes with the same ID, with a warning', () => {
    const messages = warnings()
    mountBoard({ lanes: [TEAM_A, TEAM_B, { id: 'a', title: 'Again' }] })
    expect(
      $$('[data-part="lane-heading"]').map((el) => el.textContent.trim()),
    ).toEqual(['Team A', 'Team B'])
    expect(messages()).toHaveLength(1)
    expect(messages()[0]).toContain('GHOST052')
  })
})
