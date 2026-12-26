import type {
  BoardCard,
  BoardColumn,
  BoardMoveOutcome,
  BoardMoveRequest,
  BoardPlacement,
} from '@ghostvue/core/board'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  reactive,
  shallowReactive,
  shallowRef,
  type ShallowRef,
} from 'vue'

import GhostBoard from './GhostBoard.vue'
import type {
  BoardExposed,
  BoardMessages,
  BoardMoveNotice,
  BoardPlacementContext,
} from './ghost-board'

/*
 * GhostBoard component behavior (docs/components/board-spec.md, "Test
 * plan", Vue component tests) on the worked triage fixture.
 */

const COLUMNS: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

interface Issue extends BoardCard {
  readonly label?: string
}

const fixture = (): Issue[] => [
  { id: 'crash', columnId: 'triage', title: 'Crash on save' },
  { id: 'csv', columnId: 'triage', title: 'Add CSV export' },
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
]

function applyMove(list: readonly Issue[], request: BoardMoveRequest): Issue[] {
  const moving = list.find((issue) => issue.id === request.cardId)
  if (!moving) return [...list]
  const rest = list.filter((issue) => issue.id !== request.cardId)
  let at = rest.length
  const { placement } = request
  if (placement.kind === 'before') {
    at = rest.findIndex((issue) => issue.id === placement.cardId)
  } else {
    rest.forEach((issue, i) => {
      if (issue.columnId === request.toColumnId) at = i + 1
    })
  }
  return [
    ...rest.slice(0, at),
    { ...moving, columnId: request.toColumnId },
    ...rest.slice(at),
  ]
}

interface Deferred {
  request: BoardMoveRequest
  resolve: (outcome: unknown) => void
  reject: (error: unknown) => void
}

interface HarnessOptions {
  requestMove?:
    | ((
        request: BoardMoveRequest,
      ) => BoardMoveOutcome | PromiseLike<BoardMoveOutcome>)
    | null
  suggestPlacement?: (
    context: BoardPlacementContext<Issue>,
  ) => BoardPlacement | undefined
  describeMove?: (
    request: BoardMoveRequest,
    card: Issue,
  ) => BoardMoveNotice | undefined
  messages?: Partial<BoardMessages>
  attrs?: Record<string, unknown>
  slots?: Record<string, (props: never) => unknown>
}

interface Harness {
  wrapper: VueWrapper
  cards: ShallowRef<readonly Issue[]>
  columns: ShallowRef<readonly BoardColumn[]>
  deferred: Deferred[]
  requestMove: ReturnType<typeof vi.fn>
  board: () => BoardExposed
}

const mounted: VueWrapper[] = []

afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function mountBoard(options: HarnessOptions = {}): Harness {
  const cards = shallowRef<readonly Issue[]>(fixture())
  const columns = shallowRef<readonly BoardColumn[]>(COLUMNS)
  const deferred: Deferred[] = []
  const requestMove = vi.fn(
    options.requestMove === undefined
      ? (request: BoardMoveRequest) =>
          new Promise<BoardMoveOutcome>((resolve, reject) => {
            deferred.push({
              request,
              resolve: resolve as (outcome: unknown) => void,
              reject,
            })
          })
      : (options.requestMove ?? undefined),
  )
  const boardRef = shallowRef<BoardExposed | null>(null)
  const Host = defineComponent({
    setup() {
      return () =>
        h(
          GhostBoard<Issue>,
          {
            ref: (value: unknown) => {
              boardRef.value = value as BoardExposed | null
            },
            'aria-label': 'Triage board',
            columns: columns.value,
            cards: cards.value,
            requestMove: options.requestMove === null ? undefined : requestMove,
            suggestPlacement: options.suggestPlacement,
            describeMove: options.describeMove,
            messages: options.messages,
            ...options.attrs,
          },
          options.slots,
        )
    },
  })
  const wrapper = mount(Host, { attachTo: document.body })
  mounted.push(wrapper)
  return {
    wrapper,
    cards,
    columns,
    deferred,
    requestMove,
    board: () => {
      if (!boardRef.value) throw new Error('board not mounted')
      return boardRef.value
    },
  }
}

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)
const $button = (selector: string) =>
  document.querySelector<HTMLButtonElement>(selector)

/** Indexed access that fails the test instead of asserting non-null. */
function at<T>(list: readonly T[], index: number): T {
  const value = list[index]
  if (value === undefined) throw new Error(`Nothing at index ${String(index)}`)
  return value
}
const $$ = (selector: string) => [
  ...document.querySelectorAll<HTMLElement>(selector),
]

function cardEl(id: string): HTMLElement | null {
  return (
    $$('[data-part="card"]').find((el) => el.dataset['cardId'] === id) ?? null
  )
}

function moveButton(id: string): HTMLButtonElement | null {
  return (
    cardEl(id)?.querySelector<HTMLButtonElement>('[data-part="move-button"]') ??
    null
  )
}

function columnCards(columnId: string): string[] {
  const column = $$('[data-part="column"]').find(
    (el) => el.dataset['columnId'] === columnId,
  )
  return [
    ...(column?.querySelectorAll<HTMLElement>('[data-part="card"]') ?? []),
  ].map((el) => el.dataset['cardId'] ?? '')
}

const toggle = (columnId: string) =>
  $button(`[data-column-id="${columnId}"] > [data-part="column-toggle"]`)

const dialog = () => $('[data-board-part="dialog"]')
const rootStatus = () => $('[data-ghost-board] > [data-part="status"]')
const dialogStatus = () => $('[data-board-part="dialog"] [data-part="status"]')
const trigger = (field: 'column' | 'position') =>
  $(`[data-board-part="${field}-field"] [data-part="trigger"]`)
const fieldError = (field: 'column' | 'position') =>
  $(`[data-board-part="${field}-field"] [data-part="error"]:not([hidden])`)
const confirmButton = () => $button('[data-board-part="move-confirm"]')
const cancelButton = () => $button('[data-board-part="move-cancel"]')

async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
  await flushPromises()
  await nextTick()
}

async function open(id: string): Promise<void> {
  moveButton(id)?.click()
  await settle()
}

async function choose(
  field: 'column' | 'position',
  label: string,
): Promise<void> {
  trigger(field)?.click()
  await settle()
  const option = $$(`[data-board-list="${field}"] [role="option"]`).find(
    (el) => el.textContent.trim() === label,
  )
  if (!option) {
    throw new Error(
      `No ${field} option "${label}" in ${$$(
        `[data-board-list="${field}"] [role="option"]`,
      )
        .map((el) => el.textContent.trim())
        .join(', ')}`,
    )
  }
  option.click()
  await settle()
}

async function submit(): Promise<void> {
  confirmButton()?.click()
  await settle()
}

function optionLabels(field: 'column' | 'position'): string[] {
  return $$(`[data-board-list="${field}"] [role="option"]`).map((el) =>
    el.textContent.trim(),
  )
}

async function openList(field: 'column' | 'position'): Promise<void> {
  trigger(field)?.click()
  await settle()
}

describe('GhostBoard rendering', () => {
  it('renders named columns, ordered lists, counts and hooks', () => {
    mountBoard()
    const region = $('[data-part="region"]')
    expect(region?.getAttribute('role')).toBe('region')
    expect(region?.getAttribute('aria-label')).toBe('Triage board')
    expect(region?.getAttribute('tabindex')).toBe('0')
    const sections = $$('section[data-part="column"]')
    expect(sections.map((el) => el.dataset['columnId'])).toEqual([
      'triage',
      'todo',
      'doing',
      'done',
    ])
    const todo = sections[1]
    const heading = todo?.querySelector('h3[data-part="column-heading"]')
    expect(todo?.getAttribute('aria-labelledby')).toBe(heading?.id)
    expect(todo?.getAttribute('tabindex')).toBe('-1')
    expect(heading?.textContent).toBe('To do 3 cards')
    expect(columnCards('todo')).toEqual(['login', 'docs', 'auth'])
    expect(todo?.querySelector('ol[data-part="cards"]')).not.toBeNull()
    const done = sections[3]
    expect(done?.hasAttribute('data-empty')).toBe(true)
    expect(done?.querySelector('ol')).toBeNull()
    expect(done?.querySelector('[data-part="column-empty"]')?.textContent).toBe(
      'No cards',
    )
    const login = cardEl('login')
    expect(login?.tagName).toBe('LI')
    expect(login?.getAttribute('tabindex')).toBe('-1')
    expect(login?.hasAttribute('data-movable')).toBe(true)
    expect(
      login?.querySelector('[data-part="card-content"]')?.textContent,
    ).toBe('Fix login')
    const button = moveButton('login')
    expect(button?.getAttribute('type')).toBe('button')
    expect(button?.textContent).toBe('Move to… Fix login')
    expect(button?.hasAttribute('aria-describedby')).toBe(false)
    expect(rootStatus()?.getAttribute('role')).toBe('status')
    expect(rootStatus()?.getAttribute('aria-live')).toBe('polite')
    expect(dialog()).toBeNull()
  })

  it('applies class and style to the root and headingLevel to headings', () => {
    mountBoard({
      attrs: { class: 'mine', style: 'color: red', headingLevel: 2 },
    })
    const root = $('[data-ghost-board]')
    expect(root?.classList.contains('mine')).toBe(true)
    expect(root?.getAttribute('style')).toContain('color: red')
    expect($('[data-part="region"]')?.classList.contains('mine')).toBe(false)
    expect($$('h2[data-part="column-heading"]')).toHaveLength(4)
  })

  it('offers no Move to… without requestMove or on movable: false', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountBoard({ requestMove: null })
    expect($$('[data-part="move-button"]')).toHaveLength(0)
    expect(cardEl('login')?.hasAttribute('data-movable')).toBe(false)
    expect(harness.board().openMove('login')).toBe(false)
    warn.mockRestore()
    const movable = mountBoard()
    movable.cards.value = movable.cards.value.map((card) =>
      card.id === 'login' ? { ...card, movable: false } : card,
    )
    return nextTick().then(() => {
      expect(
        $$('[data-part="move-button"]').filter(
          (el) =>
            el.closest<HTMLElement>('[data-card-id]')?.dataset['cardId'] ===
            'login',
        ),
      ).toHaveLength(0)
      expect(movable.board().openMove('login')).toBe(false)
    })
  })

  it('renders the slots with the record, position and state', () => {
    mountBoard({
      slots: {
        card: (props: never) => {
          const { card, position, pending, moveError } = props as {
            card: Issue
            position: { index: number; count: number; column: BoardColumn }
            pending: boolean
            moveError: string | undefined
          }
          return `${card.title} ${String(position.index)}/${String(position.count)} ${position.column.title} ${String(pending)} ${String(moveError)}`
        },
        columnHeading: (props: never) => {
          const { column, count } = props as {
            column: BoardColumn
            count: number
          }
          return `${column.title} (${String(count)})`
        },
        columnEmpty: (props: never) => {
          const { column } = props as { column: BoardColumn }
          return `Nothing in ${column.title}`
        },
      },
    })
    expect(
      cardEl('docs')?.querySelector('[data-part="card-content"]')?.textContent,
    ).toBe('Update docs 2/3 To do false undefined')
    expect($$('[data-part="column-heading"]')[1]?.textContent).toBe('To do (3)')
    expect($('[data-part="column-empty"]')?.textContent).toBe('Nothing in Done')
  })

  it('renders the empty slot when there are no columns', async () => {
    const harness = mountBoard({ slots: { empty: () => 'No board yet' } })
    harness.columns.value = []
    await nextTick()
    expect($('[data-part="region"]')?.textContent).toBe('No board yet')
  })

  it('warns in development for a missing name, duplicates, unknown columns and movable without requestMove', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountBoard({
      requestMove: null,
      attrs: { 'aria-label': undefined },
    })
    harness.columns.value = [...COLUMNS, { id: 'todo', title: 'Again' }]
    harness.cards.value = [
      ...fixture(),
      { id: 'login', columnId: 'done', title: 'Again' },
      { id: 'lost', columnId: 'sprint', title: 'Lost' },
      { id: 'flag', columnId: 'done', title: 'Flag', movable: true },
    ]
    await nextTick()
    const codes = warn.mock.calls.map(
      (call) => /GHOST\d+/.exec(String(call[0]))?.[0],
    )
    expect(codes).toEqual(
      expect.arrayContaining(['GHOST051', 'GHOST052', 'GHOST053', 'GHOST054']),
    )
    expect(codes.filter((code) => code === 'GHOST052')).toHaveLength(2)
    expect(cardEl('lost')).toBeNull()
  })
})

describe('GhostBoard Move to…', () => {
  it('opens on the card with its current position and focuses Column', async () => {
    mountBoard()
    await open('auth')
    expect(dialog()?.getAttribute('role')).toBe('dialog')
    expect(
      dialog()?.querySelector('[data-part="title"], h2')?.textContent,
    ).toContain('Move Refactor auth')
    const describedBy = dialog()?.getAttribute('aria-describedby') ?? ''
    expect(
      document.getElementById(describedBy.split(' ')[0] ?? '')?.textContent,
    ).toBe('Currently in To do, 3 of 3.')
    expect(trigger('column')?.textContent).toContain('To do')
    expect(trigger('position')?.textContent).toContain(
      'End of column (current position)',
    )
    expect(document.activeElement).toBe(trigger('column'))
    await openList('position')
    expect(optionLabels('position')).toEqual([
      'Before Fix login',
      'Before Update docs',
      'End of column (current position)',
    ])
    const before = $$('[data-board-list="position"] [role="option"]')[0]
    expect(before).toBeDefined()
  })

  it('gives the Move to… button and dialog controls their standalone recipe classes', async () => {
    mountBoard()
    const move = moveButton('auth')
    expect(move?.classList).toContain('ghost-button')
    expect(move?.dataset['tone']).toBe('neutral')
    expect(move?.dataset['size']).toBe('sm')
    await open('auth')
    for (const field of ['column', 'position'] as const) {
      expect(trigger(field)?.classList).toContain('ghost-select-trigger')
      // Themed only inside a theme scope, never on an unthemed page.
      expect(trigger(field)?.hasAttribute('data-themed')).toBe(false)
    }
    // Confirm is the default solid button, so it sets no tone.
    expect(confirmButton()?.classList).toContain('ghost-button')
    expect(confirmButton()?.hasAttribute('data-tone')).toBe(false)
    expect(cancelButton()?.classList).toContain('ghost-button')
    expect(cancelButton()?.dataset['tone']).toBe('neutral')
    expect(dialog()?.classList).toContain('ghost-dialog-content')
  })

  it('requests a same-column reorder once and announces the app order after acceptance', async () => {
    const harness = mountBoard()
    await open('auth')
    await choose('position', 'Before Fix login')
    await submit()
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
    expect(harness.requestMove).toHaveBeenCalledWith({
      cardId: 'auth',
      fromColumnId: 'todo',
      toColumnId: 'todo',
      placement: { kind: 'before', cardId: 'login' },
    })
    // Pending: fields disabled, Move busy with pending text, Close.
    expect(confirmButton()?.getAttribute('aria-busy')).toBe('true')
    expect(confirmButton()?.textContent).toBe('Moving to To do…')
    expect(cancelButton()?.textContent).toBe('Close')
    expect(cardEl('auth')?.hasAttribute('data-pending')).toBe(true)
    expect(dialogStatus()?.textContent).toBe('')
    // A second press while pending makes no request.
    await submit()
    expect(harness.requestMove).toHaveBeenCalledTimes(1)

    const request = at(harness.deferred, 0)
    harness.cards.value = applyMove(harness.cards.value, request.request)
    request.resolve({ status: 'accepted' })
    await settle()
    expect(dialog()).toBeNull()
    expect(columnCards('todo')).toEqual(['auth', 'login', 'docs'])
    expect(document.activeElement).toBe(moveButton('auth'))
    expect(rootStatus()?.textContent).toBe(
      'Refactor auth moved to To do, 1 of 3.',
    )
    expect(cardEl('auth')?.hasAttribute('data-pending')).toBe(false)
  })

  it('moves across columns and into an empty column with the same request terms', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'In progress')
    expect(trigger('position')?.textContent).toContain('End of column')
    await choose('position', 'Before Upgrade Vue')
    await submit()
    expect(harness.deferred[0]?.request).toEqual({
      cardId: 'login',
      fromColumnId: 'todo',
      toColumnId: 'doing',
      placement: { kind: 'before', cardId: 'vue' },
    })
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 0).request,
    )
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(columnCards('doing')).toEqual(['login', 'vue'])
    expect(rootStatus()?.textContent).toBe(
      'Fix login moved to In progress, 1 of 2.',
    )

    await open('vue')
    await choose('column', 'Done')
    await openList('position')
    expect(optionLabels('position')).toEqual(['End of column'])
    await openList('position')
    await submit()
    expect(harness.deferred[1]?.request).toEqual({
      cardId: 'vue',
      fromColumnId: 'doing',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 1).request,
    )
    at(harness.deferred, 1).resolve({ status: 'accepted' })
    await settle()
    expect(columnCards('done')).toEqual(['vue'])
    expect(document.activeElement).toBe(moveButton('vue'))
    expect(rootStatus()?.textContent).toBe('Upgrade Vue moved to Done, 1 of 1.')
  })

  it('closes an unchanged choice, Cancel and Escape without a request', async () => {
    const harness = mountBoard()
    await open('login')
    await submit()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moveButton('login'))
    await open('login')
    await choose('column', 'Done')
    cancelButton()?.click()
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moveButton('login'))
    await open('login')
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
    await settle()
    expect(dialog()).toBeNull()
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(rootStatus()?.textContent).toBe('')
  })

  it('handles synchronous outcomes, throws, rejected promises and invalid values as moveFailed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let mode: 'sync' | 'throw' | 'reject' | 'invalid' = 'sync'
    const harness = mountBoard({
      requestMove: (request) => {
        if (mode === 'throw') throw new Error('offline')
        if (mode === 'reject') return Promise.reject(new Error('offline'))
        if (mode === 'invalid') {
          return { status: 'nope' } as unknown as BoardMoveOutcome
        }
        harness.cards.value = applyMove(harness.cards.value, request)
        return { status: 'accepted' }
      },
    })
    await open('vue')
    await choose('column', 'Done')
    await submit()
    expect(columnCards('done')).toEqual(['vue'])
    expect(rootStatus()?.textContent).toBe('Upgrade Vue moved to Done, 1 of 1.')

    for (const next of ['throw', 'reject', 'invalid'] as const) {
      mode = next
      await open('login')
      await choose('column', 'Done')
      await submit()
      expect(dialog()).not.toBeNull()
      expect($('[data-board-part="move-error"]')?.textContent).toBe(
        'Fix login was not moved. Try again.',
      )
      expect(cancelButton()?.textContent).toBe('Cancel')
      cancelButton()?.click()
      await settle()
    }
    expect(
      warn.mock.calls.filter((call) => String(call[0]).includes('GHOST056')),
    ).toHaveLength(3)
  })

  it('keeps the dialog open on rejection with the reason, then revises or cancels', async () => {
    const harness = mountBoard()
    await open('crash')
    await choose('column', 'Done')
    await submit()
    const focusedBefore = document.activeElement
    at(harness.deferred, 0).resolve({
      status: 'rejected',
      message: 'Crash on save needs a fix version before it can be done.',
    })
    await settle()
    expect(dialog()).not.toBeNull()
    const alert = $('[data-board-part="move-error"]')
    expect(alert?.textContent).toBe(
      'Crash on save needs a fix version before it can be done.',
    )
    expect(confirmButton()?.getAttribute('aria-describedby')).toBe(alert?.id)
    expect(dialogStatus()?.textContent).toBe(
      'Crash on save needs a fix version before it can be done.',
    )
    expect(rootStatus()?.textContent).toBe('')
    expect(trigger('column')?.textContent).toContain('Done')
    expect(trigger('position')?.textContent).toContain('End of column')
    expect(document.activeElement).toBe(focusedBefore)
    expect(columnCards('triage')).toEqual(['crash', 'csv'])
    expect(cardEl('crash')?.hasAttribute('data-move-error')).toBe(false)

    await choose('column', 'In progress')
    await submit()
    expect($('[data-board-part="move-error"]')).toBeNull()
    expect(harness.deferred[1]?.request).toEqual({
      cardId: 'crash',
      fromColumnId: 'triage',
      toColumnId: 'doing',
      placement: { kind: 'end' },
    })
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 1).request,
    )
    at(harness.deferred, 1).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Crash on save moved to In progress, 2 of 2.',
    )
    expect(document.activeElement).toBe(moveButton('crash'))
  })

  it('keeps a late rejection on the card until its next request', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moveButton('login'))
    expect(
      cardEl('login')?.querySelector('[data-part="move-status"]')?.textContent,
    ).toBe('Moving to Done…')
    // Reopening a card with an outstanding request shows it pending.
    await open('login')
    expect(cancelButton()?.textContent).toBe('Close')
    expect(document.activeElement).toBe(cancelButton())
    cancelButton()?.click()
    await settle()
    moveButton('docs')?.focus()
    at(harness.deferred, 0).resolve({
      status: 'rejected',
      message: 'Login is locked.',
    })
    await settle()
    expect(document.activeElement).toBe(moveButton('docs'))
    expect(rootStatus()?.textContent).toBe('Login is locked.')
    const card = cardEl('login')
    expect(card?.hasAttribute('data-move-error')).toBe(true)
    const status = card?.querySelector('[data-part="move-status"]')
    expect(status?.textContent).toBe('Login is locked.')
    expect(moveButton('login')?.getAttribute('aria-describedby')).toBe(
      status?.id,
    )
    await open('login')
    expect($('[data-board-part="move-error"]')?.textContent).toBe(
      'Login is locked.',
    )
    await choose('column', 'In progress')
    await submit()
    expect(cardEl('login')?.hasAttribute('data-move-error')).toBe(false)
  })

  it('announces out-of-order outcomes once each, combining those in one tick', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    await open('docs')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    const login = at(harness.deferred, 0)
    const docs = at(harness.deferred, 1)
    harness.cards.value = applyMove(harness.cards.value, docs.request)
    docs.resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Update docs moved to Done, 1 of 1.')
    login.resolve({ status: 'rejected', message: 'Login is locked.' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Login is locked.')

    // Two outcomes in one tick become one message, in settle order.
    await open('auth')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    await open('crash')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    const auth = at(harness.deferred, 2)
    const crash = at(harness.deferred, 3)
    crash.resolve({ status: 'rejected', message: 'Crash is blocked.' })
    auth.resolve({ status: 'rejected', message: 'Auth is blocked.' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Crash is blocked. Auth is blocked.')
  })

  it('renders fresh records while pending and announces the actual position on acceptance', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    // Another cause reorders To do and moves Fix login itself.
    harness.cards.value = [
      ...harness.cards.value.filter((card) => card.id !== 'login'),
      { id: 'login', columnId: 'doing', title: 'Fix login' },
    ]
    await settle()
    expect(rootStatus()?.textContent).toBe('')
    expect(columnCards('doing')).toEqual(['vue', 'login'])
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Fix login moved to In progress, 2 of 2.',
    )

    // An acceptance that left the card where it was warns in development.
    await open('docs')
    await choose('column', 'Done')
    await submit()
    at(harness.deferred, 1).resolve({ status: 'accepted' })
    await settle()
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes('GHOST055')),
    ).toBe(true)
  })

  it('announces movedOutOfView whether the card leaves one tick before or in the same tick', async () => {
    const harness = mountBoard()
    await open('csv')
    await choose('column', 'Done')
    await submit()
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'csv',
    )
    await settle()
    // Removed while pending: the dialog closes and focus recovers, silently.
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moveButton('crash'))
    expect(rootStatus()?.textContent).toBe('')
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Add CSV export moved. It is no longer shown.',
    )

    await open('crash')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'crash',
    )
    at(harness.deferred, 1).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Crash on save moved. It is no longer shown.',
    )
  })
})

describe('GhostBoard record changes while choosing', () => {
  it('re-creates Position empty when its anchor leaves, and requires a new position', async () => {
    const harness = mountBoard()
    await open('csv')
    await choose('column', 'To do')
    await choose('position', 'Before Update docs')
    confirmButton()?.focus()
    const positionTrigger = trigger('position')
    harness.cards.value = applyMove(harness.cards.value, {
      cardId: 'docs',
      fromColumnId: 'todo',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
    await settle()
    expect(trigger('column')?.textContent).toContain('To do')
    expect(trigger('position')).not.toBe(positionTrigger)
    expect(trigger('position')?.textContent.trim()).toBe('')
    const error = fieldError('position')
    expect(error?.getAttribute('role')).toBe('alert')
    expect(error?.textContent).toBe(
      'Update docs is no longer in To do. Choose a new position.',
    )
    expect(document.activeElement).toBe(confirmButton())
    expect(dialogStatus()?.textContent).toBe('')

    await submit()
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(fieldError('position')?.textContent).toBe('Choose a position.')
    expect(document.activeElement).toBe(trigger('position'))
    await choose('position', 'End of column')
    await submit()
    expect(harness.deferred[0]?.request).toEqual({
      cardId: 'csv',
      fromColumnId: 'triage',
      toColumnId: 'todo',
      placement: { kind: 'end' },
    })
  })

  it('keeps a placement whose anchor only moved within the column', async () => {
    const harness = mountBoard()
    await open('csv')
    await choose('column', 'To do')
    await choose('position', 'Before Update docs')
    harness.cards.value = [
      ...harness.cards.value.filter((card) => card.id !== 'docs'),
      { id: 'docs', columnId: 'todo', title: 'Update docs' },
    ]
    await settle()
    expect(fieldError('position')).toBeNull()
    expect(trigger('position')?.textContent).toContain('Before Update docs')
  })

  it('moves focus to the new Position trigger only when focus was in that field', async () => {
    const harness = mountBoard()
    await open('csv')
    await choose('column', 'To do')
    await choose('position', 'Before Update docs')
    trigger('position')?.focus()
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'docs',
    )
    await settle()
    expect(document.activeElement).toBe(trigger('position'))
    expect(fieldError('position')).not.toBeNull()
  })

  it('clears both fields when the selected column leaves', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    trigger('column')?.focus()
    harness.columns.value = COLUMNS.filter((column) => column.id !== 'done')
    await settle()
    expect(fieldError('column')?.textContent).toBe(
      'Done is no longer shown. Choose a column.',
    )
    expect(document.activeElement).toBe(trigger('column'))
    await submit()
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(fieldError('column')?.textContent).toBe('Choose a column.')
  })

  it('announces movedElsewhere and keeps the draft when the card moves by another cause', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    harness.cards.value = [
      ...harness.cards.value.filter((card) => card.id !== 'login'),
      { id: 'login', columnId: 'doing', title: 'Fix login' },
    ]
    await settle()
    expect(dialogStatus()?.textContent).toBe(
      'Fix login is now in In progress, 2 of 2.',
    )
    expect(trigger('column')?.textContent).toContain('Done')
  })

  it('closes and recovers when the card is removed or becomes read-only', async () => {
    const harness = mountBoard()
    await open('csv')
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'csv',
    )
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(moveButton('crash'))
    expect(rootStatus()?.textContent).toBe(
      'Add CSV export is no longer shown. Move canceled.',
    )

    await open('login')
    harness.cards.value = harness.cards.value.map((card) =>
      card.id === 'login' ? { ...card, movable: false } : card,
    )
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
    expect(rootStatus()?.textContent).toBe('Fix login can no longer be moved.')
  })
})

describe('GhostBoard suggestions, notices and exposed methods', () => {
  it('calls suggestPlacement on open and per column choice, validating each', async () => {
    const suggest = vi.fn(
      ({
        toColumn,
      }: BoardPlacementContext<Issue>): BoardPlacement | undefined =>
        toColumn.id === 'todo'
          ? { kind: 'before', cardId: 'docs' }
          : toColumn.id === 'doing'
            ? { kind: 'before', cardId: 'gone' }
            : undefined,
    )
    mountBoard({ suggestPlacement: suggest })
    await open('csv')
    expect(suggest).toHaveBeenCalledTimes(1)
    expect(suggest.mock.calls[0]?.[0].card.id).toBe('csv')
    expect(trigger('position')?.textContent).toContain(
      'End of column (current position)',
    )
    await choose('column', 'To do')
    expect(trigger('position')?.textContent).toContain('Before Update docs')
    await choose('column', 'In progress')
    expect(trigger('position')?.textContent).toContain('End of column')
    expect(suggest).toHaveBeenCalledTimes(3)
  })

  it('shows and announces a move notice reactively, not again for the same message', async () => {
    const capacity = shallowRef(10)
    mountBoard({
      describeMove: (request) =>
        request.toColumnId === 'done'
          ? {
              tone: 'warning',
              message: `Done would have ${String(capacity.value)} hours.`,
            }
          : undefined,
    })
    await open('login')
    expect($('[data-board-part="move-notice"]')).toBeNull()
    await choose('column', 'Done')
    const notice = $('[data-board-part="move-notice"]')
    expect(notice?.textContent).toBe('Done would have 10 hours.')
    expect(notice?.getAttribute('data-tone')).toBe('warning')
    expect(confirmButton()?.getAttribute('aria-describedby')).toBe(notice?.id)
    expect(dialog()?.getAttribute('aria-describedby')).toContain(notice?.id)
    expect(dialogStatus()?.textContent).toBe('Done would have 10 hours.')
    capacity.value = 14
    await settle()
    expect(dialogStatus()?.textContent).toBe('Done would have 14 hours.')
  })

  it('focusCard, openMove and announce', async () => {
    const harness = mountBoard()
    expect(harness.board().focusCard('docs')).toBe(true)
    expect(document.activeElement).toBe(moveButton('docs'))
    expect(harness.board().focusCard('missing')).toBe(false)
    harness.board().announce('Board synced.')
    await settle()
    expect(rootStatus()?.textContent).toBe('Board synced.')

    expect(harness.board().openMove('missing')).toBe(false)
    expect(
      harness.board().openMove('csv', {
        toColumnId: 'todo',
        placement: { kind: 'before', cardId: 'docs' },
      }),
    ).toBe(true)
    await settle()
    expect(trigger('column')?.textContent).toContain('To do')
    expect(trigger('position')?.textContent).toContain('Before Update docs')
    expect(harness.board().openMove('login')).toBe(false)
    harness.board().announce('In dialog.')
    await settle()
    expect(dialogStatus()?.textContent).toBe('In dialog.')
    cancelButton()?.click()
    await settle()
    expect(document.activeElement).toBe(moveButton('csv'))

    // A remembered neighbor that is already gone falls back to the end.
    expect(
      harness.board().openMove('csv', {
        toColumnId: 'todo',
        placement: { kind: 'before', cardId: 'gone' },
      }),
    ).toBe(true)
    await settle()
    expect(trigger('position')?.textContent).toContain('End of column')
  })

  it('overrides every rendered and announced string through messages', async () => {
    const harness = mountBoard({
      messages: {
        moveButton: 'Verschieben',
        moveButtonContext: (card) => `«${card.title}»`,
        dialogTitle: (card) => `${card.title} verschieben`,
        currentPosition: (p) => `Jetzt ${p.column.title} ${String(p.index)}`,
        columnField: 'Spalte',
        positionField: 'Stelle',
        beforeOption: (anchor) => `Vor ${anchor.title}`,
        endOption: 'Ende',
        currentOption: (label) => `${label} (jetzt)`,
        confirm: 'OK',
        cancel: 'Abbrechen',
        pending: (column) => `Nach ${column.title}…`,
        close: 'Schließen',
        moved: (card, p) =>
          `${card.title} → ${p.column.title} ${String(p.index)}`,
        emptyColumn: 'Leer',
        columnCount: (count) => `${String(count)} Karten`,
      },
    })
    expect(moveButton('login')?.textContent).toBe('Verschieben «Fix login»')
    expect($$('[data-part="column-heading"]')[0]?.textContent).toBe(
      'Triage 2 Karten',
    )
    expect($('[data-part="column-empty"]')?.textContent).toBe('Leer')
    await open('auth')
    expect(dialog()?.textContent).toContain('Refactor auth verschieben')
    expect(dialog()?.textContent).toContain('Jetzt To do 3')
    expect(dialog()?.textContent).toContain('Spalte')
    expect(dialog()?.textContent).toContain('Stelle')
    expect(trigger('position')?.textContent).toContain('Ende (jetzt)')
    expect(cancelButton()?.textContent).toBe('Abbrechen')
    await choose('position', 'Vor Fix login')
    expect(confirmButton()?.textContent).toBe('OK')
    await submit()
    expect(confirmButton()?.textContent).toBe('Nach To do…')
    expect(cancelButton()?.textContent).toBe('Schließen')
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 0).request,
    )
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Refactor auth → To do 1')
  })

  it('registers anchor titles as option text values for type-ahead', async () => {
    mountBoard()
    await open('csv')
    await choose('column', 'To do')
    await openList('position')
    const option = $$('[data-board-list="position"] [role="option"]')[0]
    option?.focus()
    option?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'U', bubbles: true }),
    )
    await settle()
    // "U" matches only through the anchor title; the label starts with "Before".
    expect(document.activeElement?.textContent.trim()).toBe(
      'Before Update docs',
    )
  })

  it('ignores outcomes after unmount', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    await submit()
    harness.wrapper.unmount()
    mounted.splice(mounted.indexOf(harness.wrapper), 1)
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(document.querySelector('[data-ghost-board]')).toBeNull()
  })
})

describe('GhostBoard rejection after the anchor left', () => {
  it('puts the reason in the status element before the re-created field error mounts', async () => {
    const harness = mountBoard()
    await open('csv')
    await choose('column', 'To do')
    await choose('position', 'Before Update docs')
    await submit()
    // The anchor leaves while the request is outstanding: no rule yet.
    harness.cards.value = harness.cards.value.filter((c) => c.id !== 'docs')
    await settle()
    expect(fieldError('position')).toBeNull()

    const events: string[] = []
    const observer = new MutationObserver(() => {
      const status = dialogStatus()?.textContent ?? ''
      if (status === 'Docs moved.' && !events.includes('status')) {
        events.push('status')
      }
      if (fieldError('position') && !events.includes('field-error')) {
        events.push('field-error')
      }
    })
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    })
    at(harness.deferred, 0).resolve({
      status: 'rejected',
      message: 'Docs moved.',
    })
    await settle()
    await settle()
    observer.disconnect()
    expect(events).toEqual(['status', 'field-error'])
    expect(fieldError('position')?.textContent).toBe(
      'Update docs is no longer in To do. Choose a new position.',
    )
    expect(dialogStatus()?.textContent).toBe('Docs moved.')
    expect($('[data-board-part="move-error"]')?.textContent).toBe('Docs moved.')
  })
})

describe('GhostBoard in-place record changes', () => {
  function mountReactive() {
    const harness = mountBoard()
    const cards = fixture().map((card) => reactive({ ...card }))
    harness.cards.value = cards
    return { harness, cards }
  }

  it('closes Choosing when a reactive card is made read-only in place', async () => {
    const { harness, cards } = mountReactive()
    await settle()
    await open('login')
    await choose('column', 'Done')
    const login = cards.find((card) => card.id === 'login')
    if (login) login.movable = false
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
    expect(rootStatus()?.textContent).toBe('Fix login can no longer be moved.')
    expect(harness.requestMove).not.toHaveBeenCalled()
  })

  it('never requests a move for a card made read-only just before Move', async () => {
    const { harness, cards } = mountReactive()
    await settle()
    await open('login')
    await choose('column', 'Done')
    const login = cards.find((card) => card.id === 'login')
    if (login) login.movable = false
    // Same tick: Move runs before any watcher sees the change.
    confirmButton()?.click()
    await settle()
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
    expect(rootStatus()?.textContent).toBe('Fix login can no longer be moved.')
  })

  it('takes the read-only path for an unchanged choice made read-only just before Move', async () => {
    const { harness, cards } = mountReactive()
    await settle()
    // The draft is the card's current position: Move would be unchanged.
    await open('login')
    const login = cards.find((card) => card.id === 'login')
    if (login) login.movable = false
    confirmButton()?.click()
    await settle()
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
    expect(rootStatus()?.textContent).toBe('Fix login can no longer be moved.')
  })

  it('names a column renamed in place when it later leaves', async () => {
    const harness = mountBoard()
    const columns = COLUMNS.map((column) => reactive({ ...column }))
    harness.columns.value = columns
    await settle()
    await open('login')
    await choose('column', 'Done')
    const done = columns.find((column) => column.id === 'done')
    if (done) done.title = 'Shipped'
    await settle()
    harness.columns.value = columns.filter((column) => column.id !== 'done')
    await settle()
    expect(fieldError('column')?.textContent).toBe(
      'Shipped is no longer shown. Choose a column.',
    )
  })
})

describe('GhostBoard eligibility while pending', () => {
  it('closes on a rejection when the card became read-only while pending', async () => {
    const harness = mountBoard()
    await open('login')
    await choose('column', 'Done')
    await submit()
    harness.cards.value = harness.cards.value.map((card) =>
      card.id === 'login' ? { ...card, movable: false } : card,
    )
    await settle()
    // Pending: the rule waits for the outcome.
    expect(dialog()).not.toBeNull()
    at(harness.deferred, 0).resolve({ status: 'rejected', message: 'Locked.' })
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
    expect(rootStatus()?.textContent).toBe(
      'Locked. Fix login can no longer be moved.',
    )
    expect(cardEl('login')?.hasAttribute('data-move-error')).toBe(true)
    expect(harness.board().openMove('login')).toBe(false)
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
  })

  it('closes on a rejection when requestMove was unbound while pending', async () => {
    const bound = shallowRef(true)
    const deferred: Deferred[] = []
    const requestMove = (request: BoardMoveRequest) =>
      new Promise<BoardMoveOutcome>((resolve, reject) => {
        deferred.push({
          request,
          resolve: resolve as (outcome: unknown) => void,
          reject,
        })
      })
    const Host = defineComponent({
      setup: () => () =>
        h(GhostBoard<Issue>, {
          'aria-label': 'Triage board',
          columns: COLUMNS,
          cards: fixture(),
          requestMove: bound.value ? requestMove : undefined,
        }),
    })
    mounted.push(mount(Host, { attachTo: document.body }))
    await open('login')
    await choose('column', 'Done')
    await submit()
    bound.value = false
    await settle()
    expect(dialog()).not.toBeNull()
    at(deferred, 0).resolve({ status: 'rejected', message: 'Offline.' })
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
    expect(rootStatus()?.textContent).toBe(
      'Offline. Fix login can no longer be moved.',
    )
    expect($$('[data-part="move-button"]')).toHaveLength(0)
  })
})

describe('GhostBoard consumer data', () => {
  it('reads frozen records by reference, passes them unchanged and never writes them', async () => {
    const records = Object.freeze(fixture().map((card) => Object.freeze(card)))
    const columns = Object.freeze(
      COLUMNS.map((column) => Object.freeze(column)),
    )
    const seen: unknown[] = []
    const harness = mountBoard({
      slots: {
        card: (props: never) => {
          seen.push((props as { card: Issue }).card)
          return (props as { card: Issue }).card.title
        },
      },
    })
    harness.cards.value = records
    harness.columns.value = columns
    await settle()
    expect(seen).toContain(records[2])
    await open('login')
    await choose('column', 'Done')
    await submit()
    harness.cards.value = applyMove(records, at(harness.deferred, 0).request)
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(columnCards('done')).toEqual(['login'])
    // The original records are untouched; the board rendered the app's new array.
    expect(records.map((card) => `${card.id}:${card.columnId}`)).toEqual(
      fixture().map((card) => `${card.id}:${card.columnId}`),
    )
    expect(columns).toEqual(COLUMNS)
  })
})

describe('GhostBoard focus continuity', () => {
  it('keeps focus on the same card button when records reorder or move it', async () => {
    const harness = mountBoard()
    moveButton('docs')?.focus()
    harness.cards.value = [...harness.cards.value].reverse()
    await settle()
    expect(document.activeElement).toBe(moveButton('docs'))
    harness.cards.value = applyMove(harness.cards.value, {
      cardId: 'docs',
      fromColumnId: 'todo',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
    await settle()
    expect(columnCards('done')).toEqual(['docs'])
    expect(document.activeElement).toBe(moveButton('docs'))
  })

  it('recovers focus when a focused card is removed and leaves outside focus alone', async () => {
    const harness = mountBoard()
    moveButton('docs')?.focus()
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'docs',
    )
    await settle()
    expect(document.activeElement).toBe(moveButton('auth'))
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'auth',
    )
    await settle()
    expect(document.activeElement).toBe(outside)
    moveButton('vue')?.focus()
    harness.cards.value = harness.cards.value.filter(
      (card) => card.id !== 'vue',
    )
    await settle()
    expect(document.activeElement?.getAttribute('data-column-id')).toBe('doing')
  })

  it('moves focus to the card when its focused button goes away without a reorder', async () => {
    const attrs = shallowReactive<Record<string, unknown>>({})
    const harness = mountBoard({ attrs })
    const cards = fixture().map((card) => reactive({ ...card }))
    harness.cards.value = cards
    await settle()
    // Made read-only in place: no card moved, only its button is removed.
    moveButton('docs')?.focus()
    const docs = cards.find((card) => card.id === 'docs')
    if (docs) docs.movable = false
    await settle()
    expect(moveButton('docs')).toBeNull()
    expect(document.activeElement).toBe(cardEl('docs'))
    // The whole board made read-only.
    moveButton('login')?.focus()
    attrs['requestMove'] = undefined
    await settle()
    expect(moveButton('login')).toBeNull()
    expect(document.activeElement).toBe(cardEl('login'))
  })

  it('reveals the focused card only when it moved or lost focus', async () => {
    const reveal = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: reveal,
    })
    try {
      const harness = mountBoard()
      moveButton('docs')?.focus()
      // A refresh with the same order, and a change in another column.
      harness.cards.value = harness.cards.value.map((card) => ({ ...card }))
      await settle()
      harness.cards.value = harness.cards.value.filter(
        (card) => card.id !== 'crash',
      )
      await settle()
      expect(document.activeElement).toBe(moveButton('docs'))
      expect(reveal).not.toHaveBeenCalled()
      // The card above it left, so the focused card moved up.
      harness.cards.value = harness.cards.value.filter(
        (card) => card.id !== 'login',
      )
      await settle()
      expect(document.activeElement).toBe(moveButton('docs'))
      expect(reveal).toHaveBeenCalledOnce()
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
    }
  })

  it('keeps focus on a column heading control that reorders the columns', async () => {
    const moveLeft = (id: string) => {
      const next = [...harness.columns.value]
      const from = next.findIndex((column) => column.id === id)
      next.splice(from - 1, 0, ...next.splice(from, 1))
      harness.columns.value = next
    }
    const harness = mountBoard({
      slots: {
        columnHeading: ({ column }: { column: BoardColumn }) =>
          h(
            'button',
            {
              type: 'button',
              'data-shift': column.id,
              onClick: () => {
                moveLeft(column.id)
              },
            },
            'Move left',
          ),
      },
    })
    const ids = harness.columns.value.map((column) => column.id)
    // A middle column, then the last one.
    for (const id of [at(ids, 1), at(ids, ids.length - 1)]) {
      const button = $button(`[data-shift="${id}"]`)
      const before = harness.columns.value
      button?.focus()
      button?.click()
      await settle()
      expect(harness.columns.value).not.toEqual(before)
      expect(document.activeElement).toBe(button)
    }
    // Any other order the app supplies.
    const button = $button(`[data-shift="${at(ids, 0)}"]`)
    button?.focus()
    harness.columns.value = [...harness.columns.value].reverse()
    await settle()
    expect(document.activeElement).toBe(button)
  })

  it('leaves focus alone when a focused column heading control goes away or focus moved on', async () => {
    const harness = mountBoard({
      slots: {
        columnHeading: ({ column }: { column: BoardColumn }) =>
          h('button', { type: 'button', 'data-shift': column.id }, 'Move left'),
      },
    })
    $button('[data-shift="triage"]')?.focus()
    harness.columns.value = harness.columns.value.filter(
      (column) => column.id !== 'triage',
    )
    await settle()
    expect(document.activeElement).toBe(document.body)

    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    harness.columns.value = [...harness.columns.value].reverse()
    await settle()
    expect(document.activeElement).toBe(outside)
  })
})

describe('GhostBoard pointer drag', () => {
  /*
   * jsdom has no layout. Every column, card and the region get boxes from
   * their rendered order: column i spans x 50 + 200i to 230 + 200i, its
   * cards stack from y 100 at 50 px each (40 px tall), and the region is
   * 1000 × 700 at the origin, so the pointers below stay out of the
   * auto-scroll zones.
   */
  let nextPointerId = 0

  function boxAt(left: number, top: number, right: number, bottom: number) {
    return {
      x: left,
      y: top,
      left,
      top,
      right,
      bottom,
      width: right - left,
      height: bottom - top,
      toJSON: () => ({}),
    }
  }

  function layout(this: HTMLElement) {
    const part = this.dataset['part']
    if (part === 'region') return boxAt(0, 0, 1000, 700)
    const column = this.closest<HTMLElement>('[data-part="column"]')
    const columns = $$('[data-part="column"]')
    const i = column ? columns.indexOf(column) : -1
    if (part === 'column') return boxAt(50 + 200 * i, 50, 230 + 200 * i, 650)
    if (part === 'card') {
      const j = [...(this.parentElement?.children ?? [])].indexOf(this)
      return boxAt(50 + 200 * i, 100 + 50 * j, 230 + 200 * i, 140 + 50 * j)
    }
    return boxAt(0, 0, 0, 0)
  }

  function mountForDrag(options: HarnessOptions = {}): Harness {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      layout,
    )
    // No `pointerDrag` unless a test passes one: dragging is on by default
    // (spec PD1). `attrs` is passed through as is, so a reactive object can
    // change the prop.
    const harness = mountBoard(options)
    const region = $('[data-part="region"]')
    if (region) {
      Object.defineProperty(region, 'clientWidth', { value: 1000 })
      Object.defineProperty(region, 'clientHeight', { value: 700 })
    }
    return harness
  }

  const frame = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        resolve()
      })
    })

  function pointer(
    type: string,
    target: EventTarget,
    init: PointerEventInit,
  ): PointerEvent {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      pointerType: 'mouse',
      ...init,
    })
    target.dispatchEvent(event)
    return event
  }

  function card(id: string): HTMLElement {
    const element = cardEl(id)
    if (!element) throw new Error(`no card ${id}`)
    return element
  }

  function center(id: string): { x: number; y: number } {
    const box = card(id).getBoundingClientRect()
    return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 }
  }

  const column = (id: string) =>
    $$('[data-part="column"]').find((el) => el.dataset['columnId'] === id)

  /** Presses `on` (a card by default) at the card's center. */
  function press(
    id: string,
    on: Element = card(id),
    pointerType = 'mouse',
  ): number {
    nextPointerId += 1
    const { x, y } = center(id)
    pointer('pointerdown', on, {
      pointerId: nextPointerId,
      pointerType,
      clientX: x,
      clientY: y,
    })
    return nextPointerId
  }

  async function moveTo(pointerId: number, x: number, y: number) {
    pointer('pointermove', window, { pointerId, clientX: x, clientY: y })
    await frame()
    await flushPromises()
  }

  /** Presses the card, passes the threshold and moves to (x, y). */
  async function startDrag(id: string, x: number, y: number) {
    const pointerId = press(id)
    const start = center(id)
    await moveTo(pointerId, start.x + 5, start.y)
    await moveTo(pointerId, x, y)
    return pointerId
  }

  async function drop(pointerId: number, x: number, y: number) {
    pointer('pointerup', window, { pointerId, clientX: x, clientY: y })
    await settle()
    // Held move notices are announced at the end of the task.
    await new Promise((resolve) => setTimeout(resolve, 0))
    await settle()
  }

  const root = () => $('[data-ghost-board]')

  function indicators() {
    return {
      dragging: $$('[data-dragging]').map(
        (el) => el.dataset['cardId'] ?? el.dataset['part'],
      ),
      target: $$('[data-drop-target]').map((el) => el.dataset['columnId']),
      before: $$('[data-drop-before]').map((el) => el.dataset['cardId']),
      end: $$('[data-drop-end]').map((el) => el.dataset['columnId']),
    }
  }

  const NONE = { dragging: [], target: [], before: [], end: [] }

  it('drags a card across columns: focus, indicators, offset and one request (trace 1)', async () => {
    const harness = mountForDrag()
    const pointerId = await startDrag('login', 540, 110)
    expect(document.activeElement).toBe(moveButton('login'))
    expect(indicators()).toEqual({
      dragging: ['root', 'login'],
      target: ['doing'],
      before: ['vue'],
      end: [],
    })
    // The pressed point (340, 120) stays under the pointer.
    expect(card('login').style.getPropertyValue('--ghost-board-drag-x')).toBe(
      '200px',
    )
    expect(card('login').style.getPropertyValue('--ghost-board-drag-y')).toBe(
      '-10px',
    )
    expect(rootStatus()?.textContent).toBe('')
    await drop(pointerId, 540, 110)
    expect(indicators()).toEqual(NONE)
    expect(card('login').style.getPropertyValue('--ghost-board-drag-x')).toBe(
      '',
    )
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
    expect(harness.requestMove).toHaveBeenCalledWith({
      cardId: 'login',
      fromColumnId: 'todo',
      toColumnId: 'doing',
      placement: { kind: 'before', cardId: 'vue' },
    })
    // Outstanding (closed): pending text, no dialog, no drag target.
    expect(card('login').hasAttribute('data-pending')).toBe(true)
    expect(card('login').textContent).toContain('Moving to In progress…')
    expect(dialog()).toBeNull()
    expect(rootStatus()?.textContent).toBe('')
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 0).request,
    )
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(columnCards('doing')).toEqual(['login', 'vue'])
    expect(rootStatus()?.textContent).toBe(
      'Fix login moved to In progress, 1 of 2.',
    )
    expect(document.activeElement).toBe(moveButton('login'))
  })

  it('reorders within a column and requests nothing at the current position (trace 2)', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('auth', 340, 260)
    expect(indicators()).toEqual({ ...NONE, dragging: ['root', 'auth'] })
    await drop(pointerId, 340, 260)
    expect(harness.requestMove).not.toHaveBeenCalled()
    pointerId = await startDrag('auth', 340, 110)
    expect(indicators().before).toEqual(['login'])
    await drop(pointerId, 340, 110)
    expect(harness.requestMove).toHaveBeenCalledWith({
      cardId: 'auth',
      fromColumnId: 'todo',
      toColumnId: 'todo',
      placement: { kind: 'before', cardId: 'login' },
    })
  })

  it('drops at the end of an empty column (trace 3) and nothing outside the region', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('vue', 740, 300)
    expect(indicators()).toEqual({
      dragging: ['root', 'vue'],
      target: ['done'],
      before: [],
      end: ['done'],
    })
    await moveTo(pointerId, 740, 690)
    // Within the bottom edge zone: still a target.
    expect(indicators().target).toEqual(['done'])
    await moveTo(pointerId, 740, 720)
    expect(indicators()).toEqual({ ...NONE, dragging: ['root', 'vue'] })
    await drop(pointerId, 740, 720)
    expect(harness.requestMove).not.toHaveBeenCalled()
    pointerId = await startDrag('vue', 740, 300)
    await drop(pointerId, 740, 300)
    expect(harness.requestMove).toHaveBeenCalledWith({
      cardId: 'vue',
      fromColumnId: 'doing',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
  })

  it('ends a drop over a column footer at the end of that column; a press on the footer starts nothing', async () => {
    const harness = mountForDrag({
      slots: {
        columnFooter: ({ column }: { column: BoardColumn }) =>
          h('div', { 'data-footer': column.id }, [
            h('span', 'Add a card'),
            h('button', { type: 'button' }, 'Add'),
          ]),
      },
    })
    // Below the last To do card, where the footer sits.
    let pointerId = await startDrag('vue', 340, 620)
    expect(indicators()).toEqual({
      dragging: ['root', 'vue'],
      target: ['todo'],
      before: [],
      end: ['todo'],
    })
    await drop(pointerId, 340, 620)
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
    expect(harness.requestMove).toHaveBeenLastCalledWith({
      cardId: 'vue',
      fromColumnId: 'doing',
      toColumnId: 'todo',
      placement: { kind: 'end' },
    })
    at(harness.deferred, 0).resolve({ status: 'rejected', message: 'No.' })
    await settle()

    // An empty column with a footer: still its end.
    pointerId = await startDrag('vue', 740, 620)
    expect(indicators().end).toEqual(['done'])
    pointer('pointercancel', window, { pointerId })
    await settle()

    // The footer is in no card, so a press on its text or button never drags.
    for (const target of [
      $('[data-footer="todo"] span'),
      $('[data-footer="todo"] button'),
    ]) {
      if (!target) throw new Error('no footer content')
      nextPointerId += 1
      pointer('pointerdown', target, {
        pointerId: nextPointerId,
        clientX: 340,
        clientY: 620,
      })
      await moveTo(nextPointerId, 540, 300)
      expect(indicators()).toEqual(NONE)
      pointer('pointerup', window, {
        pointerId: nextPointerId,
        clientX: 540,
        clientY: 300,
      })
      await settle()
    }
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
  })

  it('offers no drag target without requestMove, on movable: false, while pending or open, or with pointerDrag: false', async () => {
    const unbound = mountForDrag({ requestMove: null })
    await startDrag('login', 540, 110)
    expect(root()?.hasAttribute('data-dragging')).toBe(false)
    expect(card('login').style.getPropertyValue('touch-action')).toBe('')
    unbound.wrapper.unmount()
    document.body.innerHTML = ''

    const harness = mountForDrag()
    harness.cards.value = harness.cards.value.map((issue) =>
      issue.id === 'csv' ? { ...issue, movable: false } : issue,
    )
    await settle()
    // Behavioral inline styles only on movable cards.
    expect(card('login').style.getPropertyValue('touch-action')).toBe(
      'pan-x pan-y',
    )
    expect(card('login').style.getPropertyValue('user-select')).toBe('none')
    expect(card('csv').style.getPropertyValue('touch-action')).toBe('')
    let pointerId = await startDrag('csv', 540, 110)
    expect(root()?.hasAttribute('data-dragging')).toBe(false)
    await drop(pointerId, 540, 110)

    // Pending.
    pointerId = await startDrag('login', 540, 110)
    await drop(pointerId, 540, 110)
    pointerId = await startDrag('login', 740, 300)
    expect(root()?.hasAttribute('data-dragging')).toBe(false)
    await drop(pointerId, 740, 300)
    expect(harness.requestMove).toHaveBeenCalledTimes(1)

    // Dialog open: a press pending when it opens never activates. (A real
    // press outside the open dialog lands on its overlay and dismisses it.)
    pointerId = press('docs')
    expect(harness.board().openMove('auth')).toBe(true)
    await settle()
    await moveTo(pointerId, 540, 110)
    expect(root()?.hasAttribute('data-dragging')).toBe(false)
    await drop(pointerId, 540, 110)
    cancelButton()?.click()
    await settle()

    // pointerDrag: false removes styles and listeners.
    harness.wrapper.unmount()
    document.body.innerHTML = ''
    const off = mountForDrag({ attrs: { pointerDrag: false } })
    expect(card('docs').style.getPropertyValue('touch-action')).toBe('')
    pointerId = await startDrag('docs', 540, 110)
    expect(root()?.hasAttribute('data-dragging')).toBe(false)
    await drop(pointerId, 540, 110)
    expect(off.requestMove).not.toHaveBeenCalled()
  })

  it('starts no drag from interactive slot content or a stopped or prevented press', async () => {
    const harness = mountForDrag({
      slots: {
        card: ({ card: issue }: { card: Issue }) => [
          h('span', { 'data-title': issue.id }, issue.title),
          h('a', { href: '#x', 'data-link': issue.id }, 'Open'),
          h('button', { type: 'button', 'data-own': issue.id }, 'Own'),
          h('input', { 'data-input': issue.id }),
          h('span', { tabindex: 0, 'data-tab': issue.id }, 'Tab'),
          h(
            'span',
            {
              'data-stop': issue.id,
              onPointerdown: (event: Event) => {
                event.stopPropagation()
              },
            },
            'Stop',
          ),
          h(
            'span',
            {
              'data-prevent': issue.id,
              onPointerdown: (event: Event) => {
                event.preventDefault()
              },
            },
            'Prevent',
          ),
        ],
      },
    })
    for (const selector of [
      '[data-part="move-button"]',
      '[data-link="login"]',
      '[data-own="login"]',
      '[data-input="login"]',
      '[data-tab="login"]',
      '[data-stop="login"]',
      '[data-prevent="login"]',
    ]) {
      const on = card('login').querySelector(selector)
      if (!on) throw new Error(selector)
      const pointerId = press('login', on)
      await moveTo(pointerId, 540, 110)
      expect(root()?.hasAttribute('data-dragging'), selector).toBe(false)
      pointer('pointerup', window, { pointerId, clientX: 540, clientY: 110 })
    }
    // Plain slot text is part of the target.
    const title = card('login').querySelector('[data-title="login"]')
    if (!title) throw new Error('title')
    const pointerId = press('login', title)
    await moveTo(pointerId, 540, 110)
    expect(root()?.hasAttribute('data-dragging')).toBe(true)
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
  })

  it('suppresses the click after an active drag, keeps an ordinary click and focuses the card', async () => {
    const clicks: string[] = []
    mountForDrag({
      // Settled at once, so the card stays a drag target.
      requestMove: () => ({ status: 'rejected', message: 'Not now.' }),
      slots: {
        card: ({ card: issue }: { card: Issue }) =>
          h(
            'span',
            {
              'data-title': issue.id,
              onClick: () => clicks.push(issue.id),
            },
            issue.title,
          ),
      },
    })
    const title = () => {
      const element = card('docs').querySelector('[data-title]')
      if (!element) throw new Error('title')
      return element
    }
    // Requested, no target, and cancelled drags.
    for (const [x, y, cancel] of [
      [540, 110, false],
      [340, 900, false],
      [540, 110, true],
    ] as const) {
      const pointerId = press('docs', title())
      await moveTo(pointerId, x, y)
      expect(root()?.hasAttribute('data-dragging')).toBe(true)
      if (cancel) {
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }),
        )
      }
      pointer('pointerup', window, { pointerId, clientX: x, clientY: y })
      title().dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true }),
      )
      await settle()
    }
    expect(clicks).toEqual([])
    // A press without activation is an ordinary click that focuses the card.
    await new Promise((resolve) => setTimeout(resolve, 0))
    const pointerId = press('docs', title())
    pointer('pointerup', window, { pointerId })
    title().dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    )
    await settle()
    expect(clicks).toEqual(['docs'])
    expect(document.activeElement).toBe(card('docs'))
  })

  it('suppresses the click of a release that comes after Escape, and only that one', async () => {
    const clicks: string[] = []
    mountForDrag({
      slots: {
        card: ({ card: issue }: { card: Issue }) =>
          h(
            'span',
            { 'data-title': issue.id, onClick: () => clicks.push(issue.id) },
            issue.title,
          ),
      },
    })
    const title = () => {
      const element = card('docs').querySelector('[data-title]')
      if (!element) throw new Error('title')
      return element
    }
    let pointerId = press('docs', title())
    await moveTo(pointerId, 540, 110)
    expect(root()?.hasAttribute('data-dragging')).toBe(true)
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }),
    )
    // The button stays held well past the cancellation.
    await new Promise((resolve) => setTimeout(resolve, 20))
    await settle()
    const { x, y } = center('docs')
    pointer('pointerup', window, { pointerId, clientX: x, clientY: y })
    title().dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    )
    expect(clicks).toEqual([])
    // The next ordinary click is real.
    await new Promise((resolve) => setTimeout(resolve, 0))
    pointerId = press('docs', title())
    pointer('pointerup', window, { pointerId })
    title().dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    )
    expect(clicks).toEqual(['docs'])
  })

  it('keeps the pressed point under the pointer when live records move the card in its column', async () => {
    // Layout positions follow the same rendered order as the boxes, without
    // any translate: column i at x 50 + 200i, card j at y 100 + 50j.
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(null)
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(
      function (this: HTMLElement) {
        return this.dataset['part'] === 'card' ? layout.call(this).left : 0
      },
    )
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(
      function (this: HTMLElement) {
        return this.dataset['part'] === 'card' ? layout.call(this).top : 0
      },
    )
    const harness = mountForDrag()
    // Refactor auth is third in To do (y 200–240); pressed 20 px into it.
    const start = center('auth')
    const pointerId = await startDrag('auth', 540, 110)
    const rendered = () => {
      const box = card('auth').getBoundingClientRect()
      const style = card('auth').style
      return {
        x:
          box.left + parseFloat(style.getPropertyValue('--ghost-board-drag-x')),
        y: box.top + parseFloat(style.getPropertyValue('--ghost-board-drag-y')),
      }
    }
    const expected = { x: 540 - (start.x - 50 - 200), y: 110 - 20 }
    expect(rendered()).toEqual(expected)
    // Reordered to the top of its column: the drag continues, no jump.
    harness.cards.value = [...harness.cards.value].reverse()
    await settle()
    expect(columnCards('todo')).toEqual(['auth', 'docs', 'login'])
    expect(rendered()).toEqual(expected)
    // A card inserted above it.
    harness.cards.value = [
      { id: 'new', columnId: 'todo', title: 'New issue' },
      ...harness.cards.value,
    ]
    await settle()
    expect(columnCards('todo')[1]).toBe('auth')
    expect(rendered()).toEqual(expected)
    expect(indicators().dragging).toEqual(['root', 'auth'])
    await drop(pointerId, 540, 110)
  })

  it('replaces a stale pending press with a new press', async () => {
    const harness = mountForDrag()
    // The first press never gets its release.
    press('crash')
    const pointerId = await startDrag('login', 540, 110)
    expect(indicators().dragging).toEqual(['root', 'login'])
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
    expect(at(harness.requestMove.mock.calls, 0)).toEqual([
      expect.objectContaining({ cardId: 'login' }),
    ])
  })

  it('listens to window scroll only while a drag is active and follows it', async () => {
    mountForDrag()
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const scrollCalls = (spy: typeof add) =>
      spy.mock.calls.filter(([type]) => type === 'scroll').length
    const pointerId = press('login')
    expect(scrollCalls(add)).toBe(0)
    await moveTo(pointerId, 540, 110)
    expect(scrollCalls(add)).toBe(1)
    expect(indicators().before).toEqual(['vue'])
    // The page scrolls with the pointer still: the region is 60 px higher.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const box = layout.call(this)
        return boxAt(box.left, box.top - 60, box.right, box.bottom - 60)
      },
    )
    window.dispatchEvent(new Event('scroll'))
    await frame()
    await flushPromises()
    expect(indicators().before).toEqual([])
    expect(indicators().end).toEqual(['doing'])
    expect(card('login').style.getPropertyValue('--ghost-board-drag-y')).toBe(
      '50px',
    )
    await drop(pointerId, 540, 110)
    expect(scrollCalls(remove)).toBe(1)
  })

  it('cancels silently on Escape, prevented only while a drag is active', async () => {
    const harness = mountForDrag()
    const pointerId = await startDrag('docs', 540, 110)
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    })
    window.dispatchEvent(escape)
    await settle()
    expect(escape.defaultPrevented).toBe(true)
    expect(indicators()).toEqual(NONE)
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(rootStatus()?.textContent).toBe('')
    // Not prevented without an active drag.
    const idle = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    })
    window.dispatchEvent(idle)
    expect(idle.defaultPrevented).toBe(false)

    expect(harness.requestMove).not.toHaveBeenCalled()
  })

  it('cancels silently when pointerDrag turns off and removes its hooks', async () => {
    const attrs = reactive({ pointerDrag: true })
    const harness = mountForDrag({ attrs })
    const pointerId = await startDrag('docs', 540, 110)
    expect(indicators().dragging).toEqual(['root', 'docs'])
    attrs.pointerDrag = false
    await settle()
    expect(indicators()).toEqual(NONE)
    expect(card('docs').style.getPropertyValue('touch-action')).toBe('')
    expect(card('docs').style.getPropertyValue('--ghost-board-drag-x')).toBe('')
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(rootStatus()?.textContent).toBe('')
  })

  it('applies the record rules mid-drag with their announcements and focus', async () => {
    const harness = mountForDrag()
    // Removed: noLongerShown and moveCanceled, focus recovered.
    let pointerId = await startDrag('docs', 540, 110)
    harness.cards.value = harness.cards.value.filter(
      (issue) => issue.id !== 'docs',
    )
    await settle()
    expect(indicators()).toEqual(NONE)
    expect(rootStatus()?.textContent).toBe(
      'Update docs is no longer shown. Move canceled.',
    )
    expect(document.activeElement).toBe(moveButton('auth'))
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).not.toHaveBeenCalled()

    // Changed column by another cause (trace 6).
    pointerId = await startDrag('auth', 540, 110)
    harness.cards.value = applyMove(harness.cards.value, {
      cardId: 'auth',
      fromColumnId: 'todo',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Refactor auth is now in Done, 1 of 1. Move canceled.',
    )
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).not.toHaveBeenCalled()

    // Its index or other cards changed: the drag continues, re-resolved.
    pointerId = await startDrag('login', 540, 110)
    expect(indicators().before).toEqual(['vue'])
    harness.cards.value = harness.cards.value.filter(
      (issue) => issue.id !== 'vue',
    )
    await settle()
    expect(indicators()).toEqual({
      dragging: ['root', 'login'],
      target: ['doing'],
      before: [],
      end: ['doing'],
    })

    // Read-only: noLongerMovable, focus on the card element.
    expect(document.activeElement).toBe(moveButton('login'))
    harness.cards.value = harness.cards.value.map((issue) =>
      issue.id === 'login' ? { ...issue, movable: false } : issue,
    )
    await settle()
    expect(indicators()).toEqual(NONE)
    expect(rootStatus()?.textContent).toBe('Fix login can no longer be moved.')
    expect(document.activeElement).toBe(card('login'))
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).not.toHaveBeenCalled()
  })

  it('cancels when the source column leaves while the card stays in cards', async () => {
    const harness = mountForDrag()
    const pointerId = await startDrag('vue', 740, 300)
    harness.columns.value = COLUMNS.filter((c) => c.id !== 'doing')
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Upgrade Vue is no longer shown. Move canceled.',
    )
    expect(document.activeElement).toBe($('[data-part="region"]'))
    await drop(pointerId, 640, 300)
    expect(harness.requestMove).not.toHaveBeenCalled()
  })

  it('re-checks the records at release, for a replaced array and an in-place change', async () => {
    const harness = mountForDrag()
    // The app moves the card in its own pointerup handler.
    let pointerId = await startDrag('login', 540, 110)
    pointer('pointerup', window, { pointerId, clientX: 540, clientY: 110 })
    harness.cards.value = applyMove(harness.cards.value, {
      cardId: 'login',
      fromColumnId: 'todo',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
    await settle()
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(rootStatus()?.textContent).toBe(
      'Fix login is now in Done, 1 of 1. Move canceled.',
    )

    // The anchor leaves the target column in place before any update.
    const live = reactive(fixture())
    harness.cards.value = live
    await settle()
    pointerId = await startDrag('docs', 540, 110)
    pointer('pointerup', window, { pointerId, clientX: 540, clientY: 110 })
    const vue = live.find((issue) => issue.id === 'vue')
    if (vue) Object.assign(vue, { columnId: 'done' })
    await settle()
    expect(harness.requestMove).not.toHaveBeenCalled()

    // The target column leaves before any update.
    pointerId = await startDrag('docs', 740, 300)
    pointer('pointerup', window, { pointerId, clientX: 740, clientY: 300 })
    harness.columns.value = COLUMNS.filter((c) => c.id !== 'done')
    await settle()
    expect(harness.requestMove).not.toHaveBeenCalled()
  })

  it('shows the move notice while dragging and announces it once after the request', async () => {
    const describeMove = (
      request: BoardMoveRequest,
    ): BoardMoveNotice | undefined =>
      request.toColumnId === 'doing'
        ? { tone: 'warning', message: 'In progress is over its limit.' }
        : undefined
    const harness = mountForDrag({ describeMove })
    // A late rejection on the card first.
    let pointerId = await startDrag('login', 740, 300)
    await drop(pointerId, 740, 300)
    at(harness.deferred, 0).resolve({ status: 'rejected', message: 'No room.' })
    await settle()
    expect(card('login').hasAttribute('data-move-error')).toBe(true)

    pointerId = await startDrag('login', 540, 110)
    const status = card('login').querySelector('[data-part="move-status"]')
    expect(status?.textContent).toBe('In progress is over its limit.')
    expect(card('login').dataset['dropNotice']).toBe('warning')
    expect(column('doing')?.dataset['dropNotice']).toBe('warning')
    expect(card('login').hasAttribute('data-move-error')).toBe(true)
    expect(moveButton('login')?.getAttribute('aria-describedby')).toBe(
      status?.id,
    )
    expect(rootStatus()?.textContent).toBe('No room.')
    await moveTo(pointerId, 740, 300)
    expect(card('login').hasAttribute('data-drop-notice')).toBe(false)
    expect(status?.textContent).toBe('No room.')
    await moveTo(pointerId, 540, 110)
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).toHaveBeenCalledTimes(2)
    expect(rootStatus()?.textContent).toBe('In progress is over its limit.')
    expect(column('doing')?.hasAttribute('data-drop-notice')).toBe(false)
    at(harness.deferred, 1).resolve({
      status: 'rejected',
      message: 'Still no.',
    })
    await settle()
    expect(rootStatus()?.textContent).toBe('Still no.')
  })

  it('announces a notice and a synchronous outcome as one message, notice first', async () => {
    const harness = mountForDrag({
      describeMove: () => ({ tone: 'info', message: 'Heads up.' }),
      requestMove: (request) => {
        harness.cards.value = applyMove(harness.cards.value, request)
        return { status: 'accepted' }
      },
    })
    const pointerId = await startDrag('login', 740, 300)
    await drop(pointerId, 740, 300)
    expect(rootStatus()?.textContent).toBe(
      'Heads up. Fix login moved to Done, 1 of 1.',
    )
  })

  it('settles two dropped cards out of order as Outstanding (closed)', async () => {
    const harness = mountForDrag()
    let pointerId = await startDrag('login', 740, 300)
    await drop(pointerId, 740, 300)
    pointerId = await startDrag('crash', 540, 110)
    await drop(pointerId, 540, 110)
    expect(harness.deferred.map((d) => d.request.cardId)).toEqual([
      'login',
      'crash',
    ])
    at(harness.deferred, 1).resolve({ status: 'rejected', message: 'Nope.' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Nope.')
    expect(card('crash').hasAttribute('data-move-error')).toBe(true)
    expect(columnCards('triage')).toEqual(['crash', 'csv'])
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 0).request,
    )
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Fix login moved to Done, 1 of 1.')
    // A card with a late rejection can be dragged again.
    pointerId = await startDrag('crash', 540, 110)
    expect(indicators().dragging).toEqual(['root', 'crash'])
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).toHaveBeenCalledTimes(3)
    expect(card('crash').hasAttribute('data-move-error')).toBe(false)
  })

  it('openMove during a drag cancels it only when the dialog opens', async () => {
    const clicks: string[] = []
    const harness = mountForDrag({
      slots: {
        card: ({ card: issue }: { card: Issue }) =>
          h(
            'span',
            { 'data-title': issue.id, onClick: () => clicks.push(issue.id) },
            issue.title,
          ),
      },
    })
    const pointerId = await startDrag('docs', 540, 110)
    expect(harness.board().openMove('missing')).toBe(false)
    expect(indicators().dragging).toEqual(['root', 'docs'])
    // Enter or Space on the focused Move to… button activates it.
    moveButton('docs')?.click()
    await settle()
    expect(indicators()).toEqual(NONE)
    expect(dialog()).not.toBeNull()
    expect(rootStatus()?.textContent).toBe('')
    expect(dialogStatus()?.textContent).toBe('')
    // The click dispatched with the later release is suppressed too.
    pointer('pointerup', window, { pointerId, clientX: 540, clientY: 110 })
    card('docs')
      .querySelector('[data-title]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(clicks).toEqual([])
    await drop(pointerId, 540, 110)
    expect(harness.requestMove).not.toHaveBeenCalled()
  })

  it('activates a touch press after the hold, and a swipe before it starts nothing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const harness = mountForDrag()
      const { x, y } = center('vue')
      // A swipe before the hold.
      let pointerId = press('vue', card('vue'), 'touch')
      pointer('pointermove', window, {
        pointerId,
        pointerType: 'touch',
        clientX: x,
        clientY: y + 10,
      })
      vi.advanceTimersByTime(600)
      expect(root()?.hasAttribute('data-dragging')).toBe(false)
      pointer('pointerup', window, { pointerId, pointerType: 'touch' })

      pointerId = press('vue', card('vue'), 'touch')
      const contextMenu = new Event('contextmenu', {
        cancelable: true,
        bubbles: true,
      })
      card('vue').dispatchEvent(contextMenu)
      expect(contextMenu.defaultPrevented).toBe(true)
      vi.advanceTimersByTime(499)
      expect(root()?.hasAttribute('data-dragging')).toBe(false)
      vi.advanceTimersByTime(1)
      await nextTick()
      expect(root()?.hasAttribute('data-dragging')).toBe(true)
      const touchMove = new Event('touchmove', {
        cancelable: true,
        bubbles: true,
      })
      card('vue').dispatchEvent(touchMove)
      expect(touchMove.defaultPrevented).toBe(true)
      pointer('pointermove', window, {
        pointerId,
        pointerType: 'touch',
        clientX: 740,
        clientY: 300,
      })
      pointer('pointerup', window, {
        pointerId,
        pointerType: 'touch',
        clientX: 740,
        clientY: 300,
      })
      await flushPromises()
      await nextTick()
      expect(harness.requestMove).toHaveBeenCalledWith({
        cardId: 'vue',
        fromColumnId: 'doing',
        toColumnId: 'done',
        placement: { kind: 'end' },
      })
    } finally {
      vi.useRealTimers()
    }
  })

  it('drops on a collapsed column at its end and expands nothing', async () => {
    const onUpdate = vi.fn()
    const harness = mountForDrag({
      attrs: {
        defaultCollapsedColumns: ['todo', 'done'],
        'onUpdate:collapsedColumns': onUpdate,
      },
    })
    // Over the top of a column with three cards, and over an empty one.
    let pointerId = await startDrag('vue', 340, 110)
    expect(indicators()).toEqual({
      dragging: ['root', 'vue'],
      target: ['todo'],
      before: [],
      end: ['todo'],
    })
    await moveTo(pointerId, 740, 110)
    expect(indicators().end).toEqual(['done'])
    await drop(pointerId, 740, 110)
    // Trace 3 of the additions.
    expect(harness.requestMove).toHaveBeenCalledWith({
      cardId: 'vue',
      fromColumnId: 'doing',
      toColumnId: 'done',
      placement: { kind: 'end' },
    })
    harness.cards.value = applyMove(
      harness.cards.value,
      at(harness.deferred, 0).request,
    )
    await settle()
    expect(document.activeElement).toBe(toggle('done'))
    expect(rootStatus()?.textContent).toBe('')
    at(harness.deferred, 0).resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Upgrade Vue moved to Done, 1 of 1.')
    expect(document.activeElement).toBe(toggle('done'))

    pointerId = await startDrag('csv', 340, 110)
    pointer('pointercancel', window, { pointerId })
    await settle()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it("cancels the drag silently when the dragged card's column collapses", async () => {
    const attrs = reactive({ collapsedColumns: [] as string[] })
    const harness = mountForDrag({ attrs })
    const pointerId = await startDrag('login', 540, 300)
    expect(indicators().dragging).toEqual(['root', 'login'])
    attrs.collapsedColumns = ['todo']
    await settle()
    expect(indicators()).toEqual(NONE)
    expect(document.activeElement).toBe(toggle('todo'))
    expect(rootStatus()?.textContent).toBe('')
    await drop(pointerId, 540, 300)
    expect(harness.requestMove).not.toHaveBeenCalled()
  })
})

describe('GhostBoard column footer', () => {
  /*
   * Spec board-additions-footer and its guardrails. The footer holds the
   * application's quick-add form: it writes `cards` itself, keeps focus in
   * its field and announces through the board, which creates nothing.
   */
  interface QuickAdd {
    harness: Harness
    field: (columnId: string) => HTMLInputElement
    add: (columnId: string, title: string) => Promise<void>
    added: string[]
  }

  function mountQuickAdd(options: HarnessOptions = {}): QuickAdd {
    let nextId = 0
    const added: string[] = []
    const drafts = reactive<Record<string, string>>({})
    const quickAdd = (column: BoardColumn) => {
      const title = (drafts[column.id] ?? '').trim()
      if (title === '') return
      nextId += 1
      const id = `new-${String(nextId)}`
      added.push(id)
      // A new array with one more record; existing records are reused.
      harness.cards.value = [
        ...harness.cards.value,
        { id, columnId: column.id, title },
      ]
      drafts[column.id] = ''
      const count = harness.cards.value.filter(
        (card) => card.columnId === column.id,
      ).length
      harness
        .board()
        .announce(
          `${title} added to ${column.title}, ${String(count)} of ${String(count)}.`,
        )
    }
    const harness = mountBoard({
      ...options,
      slots: {
        ...options.slots,
        columnFooter: ({
          column,
          count,
        }: {
          column: BoardColumn
          count: number
        }) =>
          h(
            'form',
            {
              'data-quick-add': column.id,
              'data-count': count,
              onSubmit: (event: Event) => {
                event.preventDefault()
                quickAdd(column)
              },
            },
            [
              h('input', {
                'aria-label': `New card in ${column.title}`,
                value: drafts[column.id] ?? '',
                onInput: (event: Event) => {
                  drafts[column.id] = (event.target as HTMLInputElement).value
                },
              }),
              h('button', { type: 'submit' }, 'Add'),
            ],
          ),
      },
    })
    const field = (columnId: string) => {
      const input = $(`[data-quick-add="${columnId}"] input`)
      if (!(input instanceof HTMLInputElement)) {
        throw new Error(`no quick-add field in ${columnId}`)
      }
      return input
    }
    const add = async (columnId: string, title: string) => {
      const input = field(columnId)
      input.focus()
      input.value = title
      input.dispatchEvent(new Event('input'))
      input.form?.requestSubmit()
      await settle()
    }
    return { harness, field, add, added }
  }

  const footers = () => $$('[data-part="column-footer"]')

  it('renders no element and the same markup without the slot', async () => {
    const plain = mountBoard()
    const before = $('[data-part="region"]')?.innerHTML
    expect(footers()).toEqual([])
    for (const section of $$('[data-part="column"]')) {
      expect(
        [...section.children].map((el) => el.getAttribute('data-part')),
      ).toEqual([
        'column-heading',
        section.hasAttribute('data-empty') ? 'column-empty' : 'cards',
      ])
    }
    plain.wrapper.unmount()
    mounted.splice(0)
    document.body.innerHTML = ''
    mountBoard()
    await settle()
    expect($('[data-part="region"]')?.innerHTML).toBe(before)
  })

  it('renders after the cards or the empty content of every column, outside the list', () => {
    mountQuickAdd()
    expect(footers()).toHaveLength(COLUMNS.length)
    for (const section of $$('[data-part="column"]')) {
      const id = section.dataset['columnId'] ?? ''
      const parts = [...section.children].map((el) =>
        el.getAttribute('data-part'),
      )
      expect(parts).toEqual([
        'column-heading',
        section.hasAttribute('data-empty') ? 'column-empty' : 'cards',
        'column-footer',
      ])
      // The list holds only cards, so its count is the card count.
      const list = section.querySelector('[data-part="cards"]')
      expect(list?.children.length ?? 0).toBe(columnCards(id).length)
      expect(list?.querySelector('[data-quick-add]') ?? null).toBeNull()
      expect(
        section
          .querySelector('[data-part="column-footer"] [data-quick-add]')
          ?.getAttribute('data-count'),
      ).toBe(String(columnCards(id).length))
    }
    // The board adds no name, key or tab stop of its own.
    for (const footer of footers()) {
      expect(footer.attributes).toHaveLength(1)
    }
  })

  it('quick add: keeps focus in the field, keeps every card element and requests nothing (trace 1)', async () => {
    const { harness, field, add, added } = mountQuickAdd()
    const records = Object.freeze(fixture().map((card) => Object.freeze(card)))
    harness.cards.value = records
    await settle()
    const elements = new Map(
      ['login', 'docs', 'auth'].map((id) => [id, cardEl(id)]),
    )

    await add('todo', 'Write tests')
    expect(columnCards('todo')).toEqual(['login', 'docs', 'auth', 'new-1'])
    expect(document.activeElement).toBe(field('todo'))
    expect(field('todo').value).toBe('')
    expect(rootStatus()?.textContent).toBe(
      'Write tests added to To do, 4 of 4.',
    )
    expect(
      $('[data-column-id="todo"] [data-part="column-count"]')?.textContent,
    ).toBe('4 cards')
    for (const [id, element] of elements) expect(cardEl(id)).toBe(element)
    expect(harness.requestMove).not.toHaveBeenCalled()
    expect(added).toEqual(['new-1'])
    // The app replaced the array; its earlier records are untouched.
    expect(records.map((card) => `${card.id}:${card.columnId}`)).toEqual(
      fixture().map((card) => `${card.id}:${card.columnId}`),
    )

    // An empty title adds nothing and changes nothing.
    await add('todo', '   ')
    expect(columnCards('todo')).toEqual(['login', 'docs', 'auth', 'new-1'])
    expect(added).toEqual(['new-1'])
    expect(document.activeElement).toBe(field('todo'))
  })

  it('keeps the same footer and its focus when the first card replaces the empty content', async () => {
    const { field, add } = mountQuickAdd()
    const footer = $('[data-column-id="done"] [data-part="column-footer"]')
    const input = field('done')
    await add('done', 'Ship it')
    expect(columnCards('done')).toEqual(['new-1'])
    expect($('[data-column-id="done"]')?.hasAttribute('data-empty')).toBe(false)
    expect($('[data-column-id="done"] [data-part="column-footer"]')).toBe(
      footer,
    )
    expect(field('done')).toBe(input)
    expect(document.activeElement).toBe(input)
  })

  it('focusCard after nextTick moves focus to the added card', async () => {
    const { harness, add } = mountQuickAdd()
    await add('todo', 'Write tests')
    await nextTick()
    expect(harness.board().focusCard('new-1')).toBe(true)
    expect(document.activeElement).toBe(moveButton('new-1'))
  })

  it('keeps focus on a footer control when the app reorders the columns', async () => {
    const { harness, field } = mountQuickAdd()
    const input = field('doing')
    input.focus()
    harness.columns.value = [...harness.columns.value].reverse()
    await settle()
    expect(
      $$('[data-part="column"]').map((el) => el.dataset['columnId']),
    ).toEqual(['done', 'doing', 'todo', 'triage'])
    expect(document.activeElement).toBe(input)
  })

  it('settles out-of-order outcomes around a quick add without moving focus or repeating a request', async () => {
    const { harness, field, add } = mountQuickAdd()
    await open('login')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    await open('docs')
    await choose('column', 'In progress')
    await submit()
    cancelButton()?.click()
    await settle()
    expect(harness.requestMove).toHaveBeenCalledTimes(2)

    // The user adds a card while both requests are outstanding.
    await add('todo', 'Write tests')
    const input = field('todo')
    expect(document.activeElement).toBe(input)

    // The later request is accepted first, then the earlier one is rejected.
    const login = at(harness.deferred, 0)
    const docs = at(harness.deferred, 1)
    harness.cards.value = applyMove(harness.cards.value, docs.request)
    docs.resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe(
      'Update docs moved to In progress, 2 of 2.',
    )
    expect(columnCards('doing')).toEqual(['vue', 'docs'])
    expect(columnCards('todo')).toEqual(['login', 'auth', 'new-1'])
    expect(document.activeElement).toBe(input)

    const beforeReject = harness.cards.value
    login.resolve({ status: 'rejected', message: 'Login is locked.' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Login is locked.')
    // The rejected card keeps its logical position; the records are the app's.
    expect(harness.cards.value).toBe(beforeReject)
    expect(columnCards('todo')).toEqual(['login', 'auth', 'new-1'])
    expect(columnCards('done')).toEqual([])
    expect(cardEl('login')?.hasAttribute('data-move-error')).toBe(true)
    expect(document.activeElement).toBe(input)
    expect(harness.requestMove).toHaveBeenCalledTimes(2)
  })

  it('a rejected move keeps the card, its focus and the records while the footer is present', async () => {
    const { harness } = mountQuickAdd({
      requestMove: () => ({ status: 'rejected', message: 'Done is frozen.' }),
    })
    const records = harness.cards.value
    await open('login')
    await choose('column', 'Done')
    const confirm = confirmButton()
    confirm?.focus()
    await submit()
    expect(harness.requestMove).toHaveBeenCalledTimes(1)
    expect(dialog()).not.toBeNull()
    expect(document.activeElement).toBe(confirm)
    expect(harness.cards.value).toBe(records)
    expect(columnCards('todo')).toEqual(['login', 'docs', 'auth'])
    cancelButton()?.click()
    await settle()
    expect(document.activeElement).toBe(moveButton('login'))
  })
})

describe('GhostBoard collapsed columns', () => {
  const partsOf = (columnId: string) =>
    [...($(`[data-column-id="${columnId}"]`)?.children ?? [])].map((el) =>
      el.getAttribute('data-part'),
    )
  const collapsed = () =>
    $$('[data-part="column"][data-collapsed]').map(
      (el) => el.dataset['columnId'],
    )

  /** A parent that applies every update. */
  function mountBound(initial: string[], options: HarnessOptions = {}) {
    const attrs = reactive({
      collapsedColumns: initial,
      'onUpdate:collapsedColumns': (value: string[]) => {
        updates.push(value)
        attrs.collapsedColumns = value
      },
    })
    const updates: string[][] = []
    const harness = mountBoard({ ...options, attrs })
    return { harness, attrs, updates }
  }

  it('has no toggle, state or list ID without the props', () => {
    mountBoard()
    expect($$('[data-part="column-toggle"]')).toEqual([])
    expect(collapsed()).toEqual([])
    expect($$('[data-part="cards"][id]')).toEqual([])
  })

  it('names each toggle by its column and tells its state', async () => {
    mountBoard({
      attrs: { defaultCollapsedColumns: [] },
      slots: { columnFooter: () => h('button', 'Add') },
    })
    expect(COLUMNS.map(({ id }) => toggle(id)?.textContent.trim())).toEqual([
      'Cards in Triage',
      'Cards in To do',
      'Cards in In progress',
      'Cards in Done',
    ])
    const button = toggle('todo')
    expect(button?.getAttribute('aria-expanded')).toBe('true')
    expect(
      document.getElementById(button?.getAttribute('aria-controls') ?? ''),
    ).toBe($('[data-column-id="todo"] [data-part="cards"]'))
    // Done has no list to point to.
    expect(toggle('done')?.hasAttribute('aria-controls')).toBe(false)
    expect(partsOf('todo')).toEqual([
      'column-heading',
      'column-toggle',
      'cards',
      'column-footer',
    ])

    button?.focus()
    button?.click()
    await settle()
    expect(collapsed()).toEqual(['todo'])
    expect(partsOf('todo')).toEqual(['column-heading', 'column-toggle'])
    expect(button?.getAttribute('aria-expanded')).toBe('false')
    expect(button?.hasAttribute('aria-controls')).toBe(false)
    expect(button?.textContent.trim()).toBe('Cards in To do')
    expect(
      $('[data-column-id="todo"] [data-part="column-count"]')?.textContent,
    ).toBe('3 cards')
    expect(document.activeElement).toBe(button)
    expect(rootStatus()?.textContent).toBe('')

    // An empty column hides its empty content too.
    toggle('done')?.click()
    await settle()
    expect(partsOf('done')).toEqual(['column-heading', 'column-toggle'])
    button?.click()
    await settle()
    expect(columnCards('todo')).toEqual(['login', 'docs', 'auth'])
    expect(collapsed()).toEqual(['done'])
  })

  it('emits a new array with one change and keeps IDs of columns it does not show', async () => {
    const initial = Object.freeze(['later', 'done']) as unknown as string[]
    const { harness, updates } = mountBound(initial)
    expect(collapsed()).toEqual(['done'])
    toggle('todo')?.click()
    await settle()
    toggle('done')?.click()
    await settle()
    expect(updates).toEqual([
      ['later', 'done', 'todo'],
      ['later', 'todo'],
    ])
    harness.columns.value = [...COLUMNS, { id: 'later', title: 'Later' }]
    await settle()
    expect(collapsed()).toEqual(['todo', 'later'])
  })

  it('leaves the column as it is when the parent ignores the update', async () => {
    const onUpdate = vi.fn()
    mountBoard({
      attrs: {
        collapsedColumns: ['done'],
        'onUpdate:collapsedColumns': onUpdate,
      },
    })
    toggle('todo')?.click()
    toggle('done')?.click()
    await settle()
    expect(onUpdate.mock.calls).toEqual([[['done', 'todo']], [[]]])
    expect(collapsed()).toEqual(['done'])
    expect(columnCards('todo')).toEqual(['login', 'docs', 'auth'])
  })

  it('moves a card into a collapsed column and puts focus on its toggle (trace 2)', async () => {
    const { harness, updates } = mountBound(['done'])
    await open('login')
    await choose('column', 'Done')
    expect(optionLabels('position')).toEqual(['End of column'])
    await submit()
    const { request, resolve } = at(harness.deferred, 0)
    harness.cards.value = applyMove(harness.cards.value, request)
    resolve({ status: 'accepted' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Fix login moved to Done, 1 of 1.')
    expect(
      $('[data-column-id="done"] [data-part="column-count"]')?.textContent,
    ).toBe('1 card')
    expect(document.activeElement).toBe(toggle('done'))
    expect(collapsed()).toEqual(['done'])
    expect(updates).toEqual([])

    toggle('done')?.click()
    await settle()
    expect(columnCards('done')).toEqual(['login'])
  })

  it('follows a focused card into a collapsed column before the outcome, and keeps a late reason on it', async () => {
    const { harness, attrs } = mountBound(['done'], {
      slots: {
        card: ({ card }: { card: Issue }) =>
          h('a', { href: '#', 'data-link': card.id }, card.title),
      },
    })
    await open('login')
    await choose('column', 'Done')
    await submit()
    cancelButton()?.click()
    await settle()
    const { request, resolve } = at(harness.deferred, 0)

    // Optimistic, with focus on the application's link in the card.
    $('[data-link="login"]')?.focus()
    harness.cards.value = applyMove(harness.cards.value, request)
    await settle()
    expect(document.activeElement).toBe(toggle('done'))
    expect(rootStatus()?.textContent).toBe('')

    resolve({ status: 'rejected', message: 'Done is frozen.' })
    await settle()
    expect(rootStatus()?.textContent).toBe('Done is frozen.')
    expect(document.activeElement).toBe(toggle('done'))
    attrs.collapsedColumns = []
    await settle()
    expect(
      cardEl('login')?.querySelector('[data-part="move-status"]')?.textContent,
    ).toBe('Done is frozen.')
  })

  it('never reports a supplied card in a collapsed column as gone', async () => {
    const { harness } = mountBound(['done'])
    moveButton('login')?.focus()
    harness.cards.value = harness.cards.value.map((card) =>
      card.id === 'login' ? { ...card, columnId: 'done' } : card,
    )
    await settle()
    expect(document.activeElement).toBe(toggle('done'))
    expect(rootStatus()?.textContent).toBe('')
  })

  it("keeps the dialog of a card whose column collapses, and closes to the column's toggle", async () => {
    const { harness, attrs } = mountBound([])
    await open('docs')
    attrs.collapsedColumns = ['todo']
    await settle()
    expect(dialog()).not.toBeNull()
    expect(dialogStatus()?.textContent).toBe('')
    await choose('column', 'Done')
    await submit()
    at(harness.deferred, 0).resolve({ status: 'rejected', message: 'No.' })
    await settle()
    expect(dialogStatus()?.textContent).toBe('No.')
    cancelButton()?.click()
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(toggle('todo'))
  })

  it('moves focus from a column that the app collapses to its toggle, and leaves a heading control alone (trace 4)', async () => {
    const { attrs } = mountBound([], {
      slots: {
        columnHeading: ({ column }: { column: BoardColumn }) =>
          h('button', { 'data-heading': column.id }, column.title),
        columnEmpty: () => h('button', { 'data-empty-action': '' }, 'Add'),
        columnFooter: ({ column }: { column: BoardColumn }) =>
          h('button', { 'data-footer': column.id }, 'More'),
      },
    })
    const cases = [
      ['todo', '[data-card-id="docs"] [data-part="move-button"]'],
      ['todo', '[data-card-id="docs"]'],
      ['todo', '[data-footer="todo"]'],
      ['done', '[data-empty-action]'],
    ] as const
    for (const [columnId, selector] of cases) {
      $(selector)?.focus()
      expect(document.activeElement).toBe($(selector))
      attrs.collapsedColumns = [columnId]
      await settle()
      expect(document.activeElement, selector).toBe(toggle(columnId))
      attrs.collapsedColumns = []
      await settle()
      expect(document.activeElement, selector).toBe(toggle(columnId))
    }

    const heading = $('[data-heading="todo"]')
    heading?.focus()
    attrs.collapsedColumns = ['todo']
    await settle()
    expect(document.activeElement).toBe(heading)

    // Another column does not take focus from where the user is.
    moveButton('crash')?.focus()
    attrs.collapsedColumns = ['done']
    await settle()
    expect(document.activeElement).toBe(moveButton('crash'))
  })

  it('moves focus from a board inside a slot to the toggle of the column that collapses', async () => {
    const inner = (id: string) =>
      h('div', { 'data-inner': id }, [
        h(GhostBoard, {
          'aria-label': `Checklist ${id}`,
          columns: [{ id: 'todo', title: 'Open' }],
          cards: [{ id: `inner-${id}`, columnId: 'todo', title: 'Write it' }],
          defaultCollapsedColumns: [],
          requestMove: () => ({ status: 'accepted' as const }),
        }),
      ])
    const { attrs } = mountBound([], {
      slots: {
        card: ({ card }: { card: Issue }) =>
          card.id === 'login' ? inner('card') : card.title,
        columnEmpty: () => inner('empty'),
        columnFooter: ({ column }: { column: BoardColumn }) =>
          column.id === 'triage' ? inner('footer') : 'Add',
      },
    })
    for (const [place, columnId] of [
      ['card', 'todo'],
      ['empty', 'done'],
      ['footer', 'triage'],
    ] as const) {
      const board = `[data-inner="${place}"]`
      for (const selector of [
        `${board} [data-part="move-button"]`,
        `${board} [data-part="card"]`,
        `${board} [data-part="column-toggle"]`,
        `${board} [data-part="region"]`,
      ]) {
        $(selector)?.focus()
        expect(document.activeElement, selector).toBe($(selector))
        attrs.collapsedColumns = [columnId]
        await settle()
        expect(document.activeElement, selector).toBe(
          $(
            `[data-column-id="${columnId}"]:has(> [aria-expanded="false"]) > [data-part="column-toggle"]`,
          ),
        )
        attrs.collapsedColumns = []
        await settle()
      }
    }
  })

  it('recovers focus from a toggle that goes away', async () => {
    const attrs = reactive<{ defaultCollapsedColumns: string[] | undefined }>({
      defaultCollapsedColumns: ['todo'],
    })
    const harness = mountBoard({ attrs })
    toggle('todo')?.focus()
    attrs.defaultCollapsedColumns = undefined
    await settle()
    expect(document.activeElement).toBe($('[data-column-id="todo"]'))

    attrs.defaultCollapsedColumns = ['todo']
    await settle()
    toggle('todo')?.focus()
    harness.columns.value = COLUMNS.filter(({ id }) => id !== 'todo')
    await settle()
    expect(document.activeElement).toBe($('[data-part="region"]'))
  })

  it('refuses focusCard and openMove for a hidden card until the app expands its column', async () => {
    const { harness, attrs, updates } = mountBound(['todo'])
    toggle('triage')?.focus()
    expect(harness.board().focusCard('login')).toBe(false)
    expect(harness.board().openMove('login')).toBe(false)
    await settle()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(toggle('triage'))
    expect(updates).toEqual([])

    attrs.collapsedColumns = []
    await nextTick()
    expect(harness.board().focusCard('login')).toBe(true)
    expect(document.activeElement).toBe(moveButton('login'))
  })
})
