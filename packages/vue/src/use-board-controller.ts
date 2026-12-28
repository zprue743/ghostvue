import {
  boardPosition,
  currentBoardPlacement,
  indexBoard,
  isUnchangedBoardMove,
  isValidBoardPlacement,
  type BoardCard,
  type BoardCardEntry,
  type BoardCardId,
  type BoardColumn,
  type BoardColumnId,
  type BoardIndex,
  type BoardLane,
  type BoardLaneId,
  type BoardLanes,
  type BoardMoveOutcome,
  type BoardMoveRequest,
  type BoardPlacement,
} from '@ghostvue/core/board'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  watch,
  type Ref,
} from 'vue'

import {
  findLane,
  initialColumnId,
  isBoardMoveOutcome,
  moveRequest,
  placementFromValue,
  positionOptions,
  recoveryTarget,
  resolveBoardMessages,
  resolvePlacement,
  sameCell,
  type BoardRecoveryTarget,
} from './board-model'
import { logGhostCode } from './dev-codes'
import { laneIdOf, useBoardDrag } from './use-board-drag'
import type {
  BoardMessages,
  BoardMoveInitial,
  BoardMoveNotice,
  BoardPlacementContext,
} from './ghost-board'

/*
 * Internal state machine behind GhostBoard (docs/components/board-spec.md,
 * "State model"). It owns only interaction state: the one dialog's draft,
 * outstanding requests keyed by card ID, late rejection reasons, and the
 * status messages. Records stay with the application; every position is
 * read from the current `columns` and `cards`. The composable stays
 * internal in the first delivery (spec B1).
 */

export type BoardField = 'lane' | 'column' | 'position'

export interface BoardDialogState {
  readonly cardId: BoardCardId
  /** Choosing holds an editable draft; Pending shows the requested choice. */
  readonly phase: 'choosing' | 'pending'
  /** Always `undefined` on a board without lanes. */
  readonly laneId: BoardLaneId | undefined
  readonly columnId: BoardColumnId | undefined
  readonly placement: BoardPlacement | undefined
  /** Titles remembered when chosen, so a rule can still name what left. */
  readonly laneTitle: string | undefined
  readonly columnTitle: string | undefined
  readonly anchorTitle: string | undefined
  /** Bumped to re-create a field empty (spec "Cleared fields"). */
  readonly laneKey: number
  readonly columnKey: number
  readonly positionKey: number
  readonly laneError: string | undefined
  readonly columnError: string | undefined
  readonly positionError: string | undefined
  /** The rejection reason shown in the dialog's error alert. */
  readonly error: string | undefined
  /** Where the card was when last seen, for `movedElsewhere`. */
  readonly seen: BoardCardEntry
}

interface OutstandingRequest<TCard extends BoardCard> {
  readonly token: number
  readonly request: BoardMoveRequest
  /** The record when the request was made, for out-of-view announcements. */
  readonly card: TCard
  readonly toColumn: BoardColumn
  readonly toLane: BoardLane | undefined
  /** Where the card was, to warn when an acceptance did not move it. */
  readonly original: BoardPlacement | undefined
}

/** A focus target resolved by ID at the moment focus moves. */
export type BoardFocusTarget =
  | BoardRecoveryTarget
  | { readonly kind: 'card-element'; readonly id: BoardCardId }

export interface BoardControllerOptions<TCard extends BoardCard> {
  columns: () => readonly BoardColumn[]
  cards: () => readonly TCard[]
  /** `undefined` turns lanes off, also when only one of the two is supplied. */
  lanes: () => BoardLanes<TCard> | undefined
  requestMove: () =>
    | ((
        request: BoardMoveRequest,
      ) => BoardMoveOutcome | PromiseLike<BoardMoveOutcome>)
    | undefined
  suggestPlacement: () =>
    | ((context: BoardPlacementContext<TCard>) => BoardPlacement | undefined)
    | undefined
  describeMove: () =>
    | ((request: BoardMoveRequest, card: TCard) => BoardMoveNotice | undefined)
    | undefined
  messages: () => Partial<BoardMessages> | undefined
  moveTransition: () => string | undefined
  pointerDrag: () => boolean
  /** The collapsed columns; `undefined` while columns have no toggle. */
  collapsedIds: Readonly<Ref<ReadonlySet<BoardColumnId> | undefined>>
  root: Readonly<Ref<HTMLElement | null>>
  region: Readonly<Ref<HTMLElement | null>>
}

const activeDocument = () => (typeof document === 'undefined' ? null : document)

function scrollNearest(element: HTMLElement): void {
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

function focusAndReveal(element: HTMLElement): void {
  if (activeDocument()?.activeElement !== element) {
    element.focus({ preventScroll: true })
  }
  scrollNearest(element)
}

export function useBoardController<TCard extends BoardCard>(
  options: BoardControllerOptions<TCard>,
) {
  const messages = computed(() => resolveBoardMessages(options.messages()))
  const index = computed<BoardIndex<TCard>>(() =>
    indexBoard(options.columns(), options.cards(), options.lanes()),
  )
  const bound = computed(() => options.requestMove() !== undefined)

  /** Move to… is offered when `requestMove` is bound and `movable` is not `false`. */
  function isMovable(card: BoardCard): boolean {
    return bound.value && card.movable !== false
  }

  function isCollapsed(id: BoardColumnId): boolean {
    return options.collapsedIds.value?.has(id) === true
  }

  /** Whether the card is supplied but not rendered, because its column is collapsed. */
  function isHidden(id: BoardCardId): boolean {
    const entry = index.value.entryById.get(id)
    return entry !== undefined && isCollapsed(entry.column.id)
  }

  const dialog = shallowRef<BoardDialogState | null>(null)
  const outstanding = shallowRef<
    ReadonlyMap<BoardCardId, OutstandingRequest<TCard>>
  >(new Map())
  const lateErrors = shallowRef<ReadonlyMap<BoardCardId, string>>(new Map())
  const lifecycle = { disposed: false }
  // A call, so a check after an await reads the current value.
  const isDisposed = () => lifecycle.disposed
  let requestSeq = 0

  function withEntry<V>(
    map: ReadonlyMap<BoardCardId, V>,
    id: BoardCardId,
    value: V | undefined,
  ): ReadonlyMap<BoardCardId, V> {
    const next = new Map(map)
    if (value === undefined) next.delete(id)
    else next.set(id, value)
    return next
  }

  // ---- Status elements -------------------------------------------------------------

  const rootStatus = shallowRef('')
  const dialogStatus = shallowRef('')
  const queued: string[] = []
  let flushScheduled = false

  function write(target: typeof rootStatus, message: string): void {
    if (target.value === message) {
      // Live regions ignore identical text; clear it first.
      target.value = ''
      void nextTick(() => {
        target.value = message
      })
    } else {
      target.value = message
    }
  }

  /*
   * Messages raised in one tick become one status message, in the order
   * they were raised (spec "Announcement order"). While the dialog is open
   * they go through its own status element, because a modal dialog hides
   * the rest of the page from some screen readers.
   */
  const afterAnnounced: (() => void)[] = []

  function queueAnnouncement(message: string, then?: () => void): void {
    if (message.length === 0 || isDisposed()) return
    queued.push(message)
    if (then) afterAnnounced.push(then)
    if (flushScheduled) return
    flushScheduled = true
    void nextTick(() => {
      flushScheduled = false
      const combined = queued.join(' ')
      const callbacks = afterAnnounced.splice(0)
      queued.length = 0
      if (isDisposed()) return
      write(dialog.value ? dialogStatus : rootStatus, combined)
      if (callbacks.length === 0) return
      // Run once the status text has rendered (write() may defer it a tick
      // to repeat an identical message), so it is in the live region first.
      void nextTick(() =>
        nextTick(() => {
          if (isDisposed()) return
          for (const callback of callbacks) callback()
        }),
      )
    })
  }

  // ---- Elements --------------------------------------------------------------------

  function cardElement(id: BoardCardId): HTMLElement | null {
    const root = options.root.value
    if (!root) return null
    // Cards are looked up in the DOM, not through refs: a card that changed
    // column is a new element, and function refs settle after the patch.
    for (const element of root.querySelectorAll<HTMLElement>(
      '[data-part="card"][data-card-id]',
    )) {
      if (
        element.dataset['cardId'] === id &&
        element.closest('[data-ghost-board]') === root
      ) {
        return element
      }
    }
    return null
  }

  function moveButton(card: HTMLElement | null): HTMLElement | null {
    if (!card) return null
    for (const child of card.children) {
      if (
        child instanceof HTMLElement &&
        child.dataset['part'] === 'move-button'
      ) {
        return child
      }
    }
    return null
  }

  function columnElement(
    id: BoardColumnId,
    laneId: BoardLaneId | undefined,
  ): HTMLElement | null {
    const root = options.root.value
    if (!root) return null
    for (const element of root.querySelectorAll<HTMLElement>(
      '[data-part="column"][data-column-id]',
    )) {
      if (
        element.dataset['columnId'] === id &&
        laneIdOf(element) === laneId &&
        element.closest('[data-ghost-board]') === root
      ) {
        return element
      }
    }
    return null
  }

  /**
   * "Focuses a card" means its Move to… button, or the card element when it has
   * none. In a collapsed column the toggle, in the card's own lane, stands in
   * for both.
   */
  function resolveTarget(target: BoardFocusTarget | null): HTMLElement | null {
    if (!target) return null
    if (target.kind === 'region') return options.region.value
    const entry = index.value.entryById.get(target.id)
    const column =
      target.kind === 'column'
        ? columnElement(target.id, target.laneId)
        : entry && columnElement(entry.column.id, entry.lane?.id)
    const columnId = column?.dataset['columnId']
    const toggle =
      columnId !== undefined && isCollapsed(columnId)
        ? column?.querySelector<HTMLElement>(
            ':scope > [data-part="column-toggle"]',
          )
        : null
    if (toggle) return toggle
    switch (target.kind) {
      case 'card': {
        const card = cardElement(target.id)
        return moveButton(card) ?? card
      }
      case 'card-element':
        return cardElement(target.id)
      case 'column':
        return column ?? options.region.value
    }
  }

  // ---- Dialog ----------------------------------------------------------------------

  let returnTarget: BoardFocusTarget | null = null

  /** Read by the dialog content when it restores focus on close. */
  function dialogReturnElement(): HTMLElement | null {
    return resolveTarget(returnTarget)
  }

  function closeDialog(target: BoardFocusTarget | null): void {
    returnTarget = target
    dialog.value = null
    void nextTick(() => {
      const element = resolveTarget(target)
      if (element) focusAndReveal(element)
    })
  }

  function suggestionFor(
    card: TCard,
    columnId: BoardColumnId,
    laneId: BoardLaneId | undefined,
  ): BoardPlacement {
    const idx = index.value
    const toColumn = idx.columnById.get(columnId)
    const toLane = findLane(idx, laneId)
    const suggest = options.suggestPlacement()
    const suggestion =
      suggest && toColumn
        ? suggest({ card, toColumn, ...(toLane && { toLane }) })
        : undefined
    return resolvePlacement(idx, card.id, columnId, suggestion, laneId)
  }

  function anchorTitleOf(
    placement: BoardPlacement | undefined,
  ): string | undefined {
    if (placement?.kind !== 'before') return undefined
    return index.value.entryById.get(placement.cardId)?.card.title
  }

  function openMove(id: BoardCardId, initial?: BoardMoveInitial): boolean {
    if (dialog.value || isDisposed()) return false
    const idx = index.value
    const entry = idx.entryById.get(id)
    if (!entry || !isMovable(entry.card) || isHidden(id)) return false
    dialogStatus.value = ''
    returnTarget = { kind: 'card', id }
    const base = {
      cardId: id,
      laneKey: 0,
      columnKey: 0,
      positionKey: 0,
      laneError: undefined,
      columnError: undefined,
      positionError: undefined,
      seen: entry,
    }
    // A drag is canceled silently first, only when the dialog opens (spec
    // "openMove during a drag"); the dialog opening is the feedback.
    drag.cancel()
    const request = outstanding.value.get(id)
    if (request) {
      // One outstanding request per card (spec B3): reopen it as pending.
      dialog.value = {
        ...base,
        phase: 'pending',
        laneId: request.request.toLaneId,
        columnId: request.request.toColumnId,
        placement: request.request.placement,
        laneTitle: request.toLane?.title,
        columnTitle: request.toColumn.title,
        anchorTitle: anchorTitleOf(request.request.placement),
        error: undefined,
      }
      return true
    }
    const lane = findLane(idx, initial?.toLaneId) ?? entry.lane
    const laneId = lane?.id
    const columnId = initialColumnId(idx, id, initial) ?? entry.column.id
    const initialPlacement = initial?.placement
    const placement = isValidBoardPlacement(
      idx,
      id,
      columnId,
      initialPlacement,
      laneId,
    )
      ? initialPlacement
      : suggestionFor(entry.card, columnId, laneId)
    dialog.value = {
      ...base,
      phase: 'choosing',
      laneId,
      columnId,
      placement,
      laneTitle: lane?.title,
      columnTitle: idx.columnById.get(columnId)?.title,
      anchorTitle: anchorTitleOf(placement),
      error: lateErrors.value.get(id),
    }
    return true
  }

  function setPlace(field: 'lane' | 'column', value: string | undefined): void {
    const state = dialog.value
    if (state?.phase !== 'choosing' || value === undefined) return
    if (value === state[`${field}Id`]) return
    const idx = index.value
    const entry = idx.entryById.get(state.cardId)
    const chosen =
      field === 'lane' ? findLane(idx, value) : idx.columnById.get(value)
    if (!entry || !chosen) return
    const next: BoardDialogState = {
      ...state,
      [`${field}Id`]: value,
      [`${field}Title`]: chosen.title,
      [`${field}Error`]: undefined,
      positionError: undefined,
    }
    // Changing the place replaces the position with the suggestion for it. A
    // cleared lane or column leaves none until it is chosen again.
    const placement =
      next.columnId === undefined || (idx.lanes && next.laneId === undefined)
        ? undefined
        : suggestionFor(entry.card, next.columnId, next.laneId)
    dialog.value = { ...next, placement, anchorTitle: anchorTitleOf(placement) }
  }

  function setPlacement(value: string | undefined): void {
    const state = dialog.value
    if (state?.phase !== 'choosing' || value === undefined) return
    const placement = placementFromValue(value)
    if (!placement) return
    dialog.value = {
      ...state,
      placement,
      anchorTitle: anchorTitleOf(placement),
      positionError: undefined,
    }
  }

  const fieldFocusRequests = shallowRef<{ field: BoardField; seq: number }>({
    field: 'column',
    seq: 0,
  })

  /** Asks the component to focus a field's trigger after the next render. */
  function focusField(field: BoardField): void {
    fieldFocusRequests.value = {
      field,
      seq: fieldFocusRequests.value.seq + 1,
    }
  }

  function focusIsIn(field: BoardField): boolean {
    const active = activeDocument()?.activeElement
    if (!(active instanceof Element)) return false
    return (
      active.closest(`[data-board-part="${field}-field"]`) !== null ||
      active.closest(`[data-board-list="${field}"]`) !== null
    )
  }

  function confirm(): void {
    const state = dialog.value
    if (state?.phase !== 'choosing') return
    const idx = index.value
    const entry = idx.entryById.get(state.cardId)
    if (!entry) return
    if (!isMovable(entry.card)) {
      // Last-moment guard, before any other outcome of Move: a card that can
      // no longer move gets the read-only transition, even for an unchanged
      // or incomplete choice, so the change is always announced.
      closeDialog({ kind: 'card-element', id: state.cardId })
      queueAnnouncement(messages.value.noLongerMovable(entry.card.title))
      return
    }
    const { laneId, columnId, placement } = state
    const toLane = findLane(idx, laneId)
    if (idx.lanes && !toLane) {
      dialog.value = { ...state, laneError: messages.value.chooseLane }
      focusField('lane')
      return
    }
    if (columnId === undefined || !idx.columnById.has(columnId)) {
      dialog.value = { ...state, columnError: messages.value.chooseColumn }
      focusField('column')
      return
    }
    if (
      !isValidBoardPlacement(idx, state.cardId, columnId, placement, laneId)
    ) {
      dialog.value = { ...state, positionError: messages.value.choosePosition }
      focusField('position')
      return
    }
    if (isUnchangedBoardMove(idx, state.cardId, columnId, placement, laneId)) {
      // B7: an unchanged choice closes without a request.
      closeDialog({ kind: 'card', id: state.cardId })
      return
    }
    const requestMove = options.requestMove()
    const toColumn = idx.columnById.get(columnId)
    if (!requestMove || !toColumn) return

    const request = moveRequest(entry, columnId, laneId, placement)
    issueRequest(entry, request, toColumn, toLane, undefined, () => {
      dialog.value = {
        ...state,
        phase: 'pending',
        error: undefined,
        columnError: undefined,
        positionError: undefined,
      }
    })
  }

  /*
   * Move notices of dropped moves waiting to be announced (spec "Notice at
   * release"). A notice is held until the end of the task that made the
   * request; an outcome that settles in that task is announced with it as
   * one status message, notice first, so neither replaces the other unheard.
   */
  const dropNotices = new Map<BoardCardId, { token: number; message: string }>()

  function takeDropNotice(id: BoardCardId, token: number): string | undefined {
    const held = dropNotices.get(id)
    if (held?.token !== token) return undefined
    dropNotices.delete(id)
    return held.message
  }

  /** Makes one request: Move from the dialog, or a drop (Outstanding, closed). */
  function issueRequest(
    entry: { readonly card: TCard; readonly column: BoardColumn },
    request: BoardMoveRequest,
    toColumn: BoardColumn,
    toLane: BoardLane | undefined,
    notice: string | undefined,
    beforeCall?: () => void,
  ): void {
    const requestMove = options.requestMove()
    if (!requestMove) return
    const id = request.cardId
    const token = (requestSeq += 1)
    outstanding.value = withEntry(outstanding.value, id, {
      token,
      request,
      card: entry.card,
      toColumn,
      toLane,
      original: currentBoardPlacement(index.value, id),
    })
    lateErrors.value = withEntry(lateErrors.value, id, undefined)
    beforeCall?.()
    if (notice) {
      dropNotices.set(id, { token, message: notice })
      setTimeout(() => {
        const message = takeDropNotice(id, token)
        if (message) queueAnnouncement(message)
      }, 0)
    }

    let result: BoardMoveOutcome | PromiseLike<BoardMoveOutcome>
    try {
      result = requestMove(request)
    } catch (error) {
      void settle(id, token, undefined, error)
      return
    }
    // A synchronous outcome is handled like an immediately settled promise.
    Promise.resolve(result).then(
      (value) => settle(id, token, value, undefined),
      (error: unknown) => settle(id, token, undefined, error),
    )
  }

  async function settle(
    id: BoardCardId,
    token: number,
    value: unknown,
    error: unknown,
  ): Promise<void> {
    if (isDisposed()) return
    const request = outstanding.value.get(id)
    if (request?.token !== token) return
    const outcome = isBoardMoveOutcome(value) ? value : undefined
    if (process.env.NODE_ENV !== 'production' && !outcome) {
      logGhostCode('GHOST056', {
        id,
        problem:
          error === undefined
            ? 'resolved with a value that is not a BoardMoveOutcome'
            : `threw or rejected (${error instanceof Error ? error.message : 'not an Error'})`,
      })
    }
    outstanding.value = withEntry(outstanding.value, id, undefined)

    // Acceptance means the records are updated: read positions after the DOM
    // update that renders them.
    await nextTick()
    if (isDisposed()) return
    const heldNotice = takeDropNotice(id, token)
    if (heldNotice) queueAnnouncement(heldNotice)
    const idx = index.value
    const entry = idx.entryById.get(id)
    const state = dialog.value
    const inDialog = state?.cardId === id && state.phase === 'pending'

    if (outcome?.status === 'accepted') {
      if (
        process.env.NODE_ENV !== 'production' &&
        entry &&
        request.original &&
        isUnchangedBoardMove(
          idx,
          id,
          request.request.fromColumnId,
          request.original,
          request.request.fromLaneId,
        )
      ) {
        logGhostCode('GHOST055', { id })
      }
      const position = entry ? boardPosition(idx, id) : undefined
      if (inDialog) {
        closeDialog(
          entry && isMovable(entry.card)
            ? { kind: 'card', id }
            : { kind: 'card-element', id },
        )
      }
      queueAnnouncement(
        entry && position
          ? messages.value.moved(entry.card, position)
          : messages.value.movedOutOfView(request.card.title),
      )
      return
    }

    const reason =
      outcome?.status === 'rejected'
        ? outcome.message
        : messages.value.moveFailed(entry?.card ?? request.card)
    if (inDialog && entry && !isMovable(entry.card)) {
      // The card became read-only, or requestMove was unbound, while the
      // request was outstanding. Back in Choosing the read-only rule applies
      // (spec "State model"): close, focus the card element, announce. The
      // reason stays on the card, since the dialog that showed it is gone.
      lateErrors.value = withEntry(lateErrors.value, id, reason)
      closeDialog({ kind: 'card-element', id })
      queueAnnouncement(reason)
      queueAnnouncement(messages.value.noLongerMovable(entry.card.title))
      return
    }
    if (inDialog && entry) {
      // Rejection while open: back to Choosing with the draft, then the
      // anchor and column rules are checked against the current records.
      const choosing: BoardDialogState = {
        ...state,
        phase: 'choosing',
        error: reason,
        seen: entry,
      }
      dialog.value = choosing
      // Spec "Accessibility and AT": the rejection reason (polite status)
      // comes first, then any field error the anchor or column rule mounts
      // (assertive alert). Re-check the rules only after the reason is in
      // the status element, against the records current at that point.
      queueAnnouncement(reason, () => {
        const latest = dialog.value
        if (latest?.cardId === id && latest.phase === 'choosing') {
          applyDraftRules(latest, index.value)
        }
      })
      return
    }
    if (entry) {
      // B9: a late rejection stays on the card until its next request.
      lateErrors.value = withEntry(lateErrors.value, id, reason)
    }
    queueAnnouncement(reason)
  }

  /** Cancel in Choosing, Close in Pending: the request stays outstanding. */
  function dismissDialog(): void {
    const state = dialog.value
    if (!state) return
    const entry = index.value.entryById.get(state.cardId)
    closeDialog(
      entry && !isMovable(entry.card)
        ? { kind: 'card-element', id: state.cardId }
        : { kind: 'card', id: state.cardId },
    )
  }

  // ---- Record changes -----------------------------------------------------------------

  /*
   * The anchor, column and lane rules (spec "Anchor rule", "Cleared fields"). A
   * field is cleared by re-creating it empty, because GhostSelect cannot
   * return a controlled value to "no selection". Focus moves to the new
   * trigger only when it was in the cleared field.
   */
  function applyDraftRules(
    draft: BoardDialogState,
    idx: BoardIndex<TCard>,
  ): void {
    let state = draft
    const hasLane = state.laneId !== undefined || state.laneError !== undefined
    if (hasLane !== (idx.lanes !== undefined)) {
      // The app turned lanes on or off, which adds or removes the field. Nobody
      // has to choose again: the card's own lane is the start, as on opening.
      state = {
        ...state,
        laneId: idx.lanes && state.seen.lane?.id,
        laneError: undefined,
      }
      dialog.value = state
      if (focusIsIn('lane')) focusField('column')
    }
    const lane = findLane(idx, state.laneId)
    // One update can remove the lane and the column, so both are checked.
    let next = state
    let focus: BoardField | undefined
    const clear = (field: 'lane' | 'column', error: string) => {
      if (!focus && (focusIsIn(field) || focusIsIn('position'))) focus = field
      next = {
        ...next,
        [`${field}Id`]: undefined,
        [`${field}Key`]: next[`${field}Key`] + 1,
        [`${field}Error`]: error,
        placement: undefined,
        anchorTitle: undefined,
        positionKey: state.positionKey + 1,
        positionError: undefined,
      }
    }
    if (state.laneId !== undefined && !lane) {
      clear('lane', messages.value.laneLeft(state.laneTitle ?? state.laneId))
    }
    if (state.columnId !== undefined && !idx.columnById.has(state.columnId)) {
      clear(
        'column',
        messages.value.columnLeft(state.columnTitle ?? state.columnId),
      )
    }
    if (next !== state) {
      dialog.value = next
      if (focus) focusField(focus)
      return
    }
    const column =
      state.columnId === undefined
        ? undefined
        : idx.columnById.get(state.columnId)
    const anchorId =
      state.placement?.kind === 'before' ? state.placement.cardId : undefined
    if (
      column &&
      anchorId !== undefined &&
      !isValidBoardPlacement(
        idx,
        state.cardId,
        column.id,
        state.placement,
        state.laneId,
      )
    ) {
      // An anchor that only moved within the column keeps the placement.
      const hadFocus = focusIsIn('position')
      dialog.value = {
        ...state,
        placement: undefined,
        anchorTitle: undefined,
        positionKey: state.positionKey + 1,
        positionError: messages.value.anchorLeft(
          state.anchorTitle ?? anchorId,
          column,
          lane,
        ),
      }
      if (hadFocus) focusField('position')
    } else {
      // Keep the remembered titles current, so a later rule names what left
      // by its latest title, including titles the app changed in place.
      const anchorTitle = anchorTitleOf(state.placement) ?? state.anchorTitle
      const laneTitle = lane?.title ?? state.laneTitle
      const columnTitle = column?.title ?? state.columnTitle
      if (
        laneTitle !== state.laneTitle ||
        columnTitle !== state.columnTitle ||
        anchorTitle !== state.anchorTitle
      ) {
        dialog.value = { ...state, laneTitle, columnTitle, anchorTitle }
      }
    }
  }

  /*
   * `indexBoard` reads only IDs, `columnId` and `cardLane`, so a reactive in-place change
   * to another field the dialog depends on (spec "Change detection") does not
   * recompute the index. Track those fields for the open dialog: the card's
   * `movable`, and the titles of its selected lane, column and anchor.
   */
  const dialogRecordKey = computed(() => {
    const state = dialog.value
    if (!state) return ''
    const idx = index.value
    const card = idx.entryById.get(state.cardId)?.card
    const column =
      state.columnId === undefined
        ? undefined
        : idx.columnById.get(state.columnId)
    const anchor =
      state.placement?.kind === 'before'
        ? idx.entryById.get(state.placement.cardId)?.card
        : undefined
    return JSON.stringify([
      card?.movable,
      findLane(idx, state.laneId)?.title,
      column?.title,
      anchor?.title,
    ])
  })

  watch([index, bound, dialogRecordKey], ([idx], [previous]) => {
    // A late rejection is dropped with its card.
    if ([...lateErrors.value.keys()].some((id) => !idx.entryById.has(id))) {
      const next = new Map(lateErrors.value)
      for (const id of next.keys()) {
        if (!idx.entryById.has(id)) next.delete(id)
      }
      lateErrors.value = next
    }

    const state = dialog.value
    if (!state) return
    const entry = idx.entryById.get(state.cardId)
    if (!entry) {
      // The dialog owned focus: recover against the order before the update.
      const title =
        previous.entryById.get(state.cardId)?.card.title ?? state.cardId
      closeDialog(recoveryTarget(previous, idx, state.cardId))
      if (state.phase === 'choosing') {
        queueAnnouncement(messages.value.noLongerShown(title))
        queueAnnouncement(messages.value.moveCanceled)
      }
      // Pending: nothing until the outcome, so the user hears one result.
      return
    }
    if (state.phase !== 'choosing') return
    if (!isMovable(entry.card)) {
      closeDialog({ kind: 'card-element', id: state.cardId })
      queueAnnouncement(messages.value.noLongerMovable(entry.card.title))
      return
    }
    if (!sameCell(entry, state.seen) || entry.index !== state.seen.index) {
      const position = boardPosition(idx, state.cardId)
      if (position) {
        queueAnnouncement(messages.value.movedElsewhere(entry.card, position))
      }
      dialog.value = { ...state, seen: entry }
    }
    const latest = dialog.value
    if (latest) applyDraftRules(latest, idx)
  })

  // ---- Dialog derived state -------------------------------------------------------------

  const dialogEntry = computed(() => {
    const state = dialog.value
    return state ? index.value.entryById.get(state.cardId) : undefined
  })

  const dialogPositionOptions = computed(() => {
    const state = dialog.value
    if (state?.columnId === undefined) return []
    const text = messages.value
    return positionOptions(
      index.value,
      state.cardId,
      state.columnId,
      state.laneId,
    ).map((option) => {
      const base = option.anchor
        ? text.beforeOption(option.anchor)
        : text.endOption
      return {
        ...option,
        label: option.current ? text.currentOption(base) : base,
        textValue: option.anchor?.title,
      }
    })
  })

  /*
   * describeMove runs reactively for a complete, changed choice, so state it
   * reads (such as an app capacity store) updates the notice on its own.
   */
  const notice = computed<BoardMoveNotice | undefined>(() => {
    const state = dialog.value
    const describe = options.describeMove()
    const entry = dialogEntry.value
    if (!state || !describe || !entry || state.phase !== 'choosing') {
      return undefined
    }
    const idx = index.value
    const { laneId, columnId, placement } = state
    if (
      columnId === undefined ||
      !isValidBoardPlacement(idx, state.cardId, columnId, placement, laneId) ||
      isUnchangedBoardMove(idx, state.cardId, columnId, placement, laneId)
    ) {
      return undefined
    }
    return describe(moveRequest(entry, columnId, laneId, placement), entry.card)
  })

  let lastNotice: string | undefined
  watch(
    () =>
      [
        notice.value?.message,
        dialog.value?.cardId,
        dialog.value?.phase,
      ] as const,
    ([message, cardId, phase], previous) => {
      if (cardId === undefined) {
        lastNotice = undefined
        return
      }
      if (previous[1] !== cardId) lastNotice = undefined
      if (message === undefined) {
        // Hidden while pending: the same notice reappearing after a
        // rejection is not announced again; the rejection reason is.
        if (phase !== 'pending') lastNotice = undefined
        return
      }
      if (message !== lastNotice) {
        lastNotice = message
        queueAnnouncement(message)
      }
    },
  )

  // ---- Card focus continuity and motion -------------------------------------------------

  interface CapturedFocus {
    readonly id: BoardCardId
    readonly kind: 'button' | 'card' | 'content'
    readonly element: HTMLElement
    /** Focus is in another board that this card's content holds. */
    readonly nested: boolean
  }

  let captured: CapturedFocus | null = null
  /** Focus in a column or lane but in no card, such as a control in its heading. */
  let capturedInColumn: {
    readonly element: HTMLElement
    readonly columnId: BoardColumnId | undefined
    readonly laneId: BoardLaneId | undefined
    readonly isToggle: boolean
  } | null = null
  let rects: Map<BoardCardId, DOMRect> | null = null

  /*
   * Which cards show a Move to… button. `indexBoard` does not read `movable`,
   * so a focused button that goes away without a reorder (`movable` set in
   * place, or `requestMove` unbound) is tracked here.
   */
  const moveButtons = computed(() =>
    [...index.value.entryById.values()]
      .map((entry) => isMovable(entry.card))
      .join(),
  )

  /** Which columns are collapsed, by position; empty without toggles. */
  const collapsedPlaces = computed(() =>
    options.collapsedIds.value
      ? index.value.columns.map(({ id }) => isCollapsed(id)).join()
      : '',
  )

  /** A card's place on the board: its lane's and column's positions and its own. */
  function placeOf(idx: BoardIndex<TCard>, id: BoardCardId): string {
    const entry = idx.entryById.get(id)
    return entry
      ? [
          entry.lane && idx.lanes?.indexOf(entry.lane),
          idx.columns.indexOf(entry.column),
          entry.index,
        ].join('/')
      : ''
  }

  /**
   * The part of this board around an element, which can be inside another
   * board that a slot of this one renders.
   */
  function ownPart(from: HTMLElement, part: string): HTMLElement | null {
    let match = from.closest<HTMLElement>(part)
    while (
      match &&
      match.closest('[data-ghost-board]') !== options.root.value
    ) {
      match = match.parentElement?.closest<HTMLElement>(part) ?? null
    }
    return match
  }

  /*
   * Before the DOM update: remember which card holds focus (spec "Focus
   * continuity"). A keyed move or a column change can detach or recreate
   * the focused element, so focus is put back by card ID afterwards. With
   * `moveTransition`, card rectangles are read here too; mid-animation they
   * include the running transform, so a new move starts from where the card
   * is on screen.
   */
  watch(
    [index, moveButtons, collapsedPlaces],
    ([, , places], [, , previousPlaces]) => {
      captured = null
      capturedInColumn = null
      rects = null
      const root = options.root.value
      if (!root) return
      const active = activeDocument()?.activeElement
      if (active instanceof HTMLElement && root.contains(active)) {
        const card = ownPart(active, '[data-part="card"][data-card-id]')
        const id = card?.dataset['cardId']
        if (card && id !== undefined) {
          captured = {
            id,
            kind:
              active === card
                ? 'card'
                : active === moveButton(card)
                  ? 'button'
                  : 'content',
            element: active,
            nested: active.closest('[data-ghost-board]') !== root,
          }
        } else {
          const part = ownPart(
            active,
            '[data-part="column"], [data-part="lane"]',
          )
          if (part) {
            capturedInColumn = {
              element: active,
              columnId: part.dataset['columnId'],
              laneId: part.dataset['laneId'] ?? laneIdOf(part),
              isToggle:
                active.parentElement === part &&
                active.dataset['part'] === 'column-toggle',
            }
          }
        }
      }
      // A column that collapses or expands shifts its neighbors at once, so
      // their cards must not slide after them.
      if (options.moveTransition() && places === previousPlaces) {
        rects = new Map()
        for (const card of root.querySelectorAll<HTMLElement>(
          '[data-part="card"][data-card-id]',
        )) {
          const id = card.dataset['cardId']
          if (id !== undefined) rects.set(id, card.getBoundingClientRect())
        }
      }
    },
    { flush: 'pre' },
  )

  watch(
    [index, moveButtons, collapsedPlaces],
    ([idx], [previous]) => {
      const focus = captured
      const inColumn = capturedInColumn
      const before = rects
      captured = null
      capturedInColumn = null
      rects = null
      if (before) animateMoves(before, previous, idx)
      // Reordering columns can move the focused one, which drops focus to the
      // page. Focus that the app moved elsewhere meanwhile stays there.
      const doc = activeDocument()
      if (inColumn && doc?.activeElement === doc?.body) {
        const { element, columnId, laneId, isToggle } = inColumn
        if (element.isConnected) {
          focusAndReveal(element)
        } else {
          // It was in a lane that is gone, in the hidden part of a column that
          // collapsed, or it was the toggle and collapsing was turned off or
          // the column is gone.
          const laneGone = laneId !== undefined && !findLane(idx, laneId)
          const target = resolveTarget(
            laneGone
              ? { kind: 'region' }
              : columnId !== undefined && (isToggle || isCollapsed(columnId))
                ? { kind: 'column', id: columnId, laneId }
                : null,
          )
          if (target) focusAndReveal(target)
        }
      }
      if (!focus) return
      // The nested board recovers its own focus; this one acts only on a loss.
      if (focus.nested && doc?.activeElement !== doc?.body) return
      if (idx.entryById.has(focus.id)) {
        const target =
          focus.kind === 'content' && focus.element.isConnected
            ? focus.element
            : resolveTarget({
                kind: focus.kind === 'card' ? 'card-element' : 'card',
                id: focus.id,
              })
        // A refresh that neither moved the card nor dropped its focus must
        // not scroll the board back to it from where the user is reading.
        if (
          target &&
          (activeDocument()?.activeElement !== target ||
            placeOf(idx, focus.id) !== placeOf(previous, focus.id))
        ) {
          focusAndReveal(target)
        }
        return
      }
      // A card containing focus left: recover once, against the old order.
      // The dialog handles its own card (it owns focus while open).
      if (dialog.value) return
      const target = resolveTarget(recoveryTarget(previous, idx, focus.id))
      if (target) focusAndReveal(target)
    },
    { flush: 'post' },
  )

  const moveCleanups = new Map<HTMLElement, () => void>()

  const drag = useBoardDrag<TCard>({
    pointerDrag: options.pointerDrag,
    index,
    isMovable,
    isHidden,
    collapsedPlaces,
    blocked: (id) => dialog.value !== null || outstanding.value.has(id),
    describeMove: options.describeMove,
    messages,
    root: options.root,
    region: options.region,
    cardElement,
    moveButton,
    animating: (card) => moveCleanups.has(card),
    announce: queueAnnouncement,
    isDisposed,
    request: issueRequest,
  })

  function animateMoves(
    before: ReadonlyMap<BoardCardId, DOMRect>,
    previous: BoardIndex<TCard>,
    idx: BoardIndex<TCard>,
  ): void {
    const prefix = options.moveTransition()
    if (!prefix) return
    const moveClass = `${prefix}-move`
    const moved: { element: HTMLElement; dx: number; dy: number }[] = []
    for (const [id, entry] of idx.entryById) {
      const from = before.get(id)
      // Only reorders within a column animate; a card that changed column or
      // lane appears at its destination in the same update.
      if (!from || !sameCell(previous.entryById.get(id), entry)) continue
      const element = cardElement(id)
      if (!element) continue
      moveCleanups.get(element)?.()
      const now = element.getBoundingClientRect()
      const dx = from.left - now.left
      const dy = from.top - now.top
      if (dx !== 0 || dy !== 0) moved.push({ element, dx, dy })
    }
    for (const { element, dx, dy } of moved) {
      element.style.transform = `translate(${String(dx)}px, ${String(dy)}px)`
      element.style.transitionDuration = '0s'
    }
    // Force a layout so the inverted position is the animation's start.
    if (moved.length > 0) options.root.value?.getBoundingClientRect()
    for (const { element } of moved) {
      element.classList.add(moveClass)
      element.style.transform = ''
      element.style.transitionDuration = ''
      const done = (event?: TransitionEvent) => {
        if (
          event &&
          (event.target !== element ||
            !event.propertyName.endsWith('transform'))
        ) {
          return
        }
        element.classList.remove(moveClass)
        element.removeEventListener('transitionend', done)
        moveCleanups.delete(element)
      }
      element.addEventListener('transitionend', done)
      moveCleanups.set(element, () => {
        done()
      })
      // Without a running transition (reduced motion, no CSS) nothing ends it.
      const style = getComputedStyle(element)
      const durations = `${style.transitionDuration},${style.transitionDelay}`
      if (!/[1-9]/.test(durations)) done()
    }
  }

  // ---- Exposed ---------------------------------------------------------------------------

  function focusCard(id: BoardCardId): boolean {
    if (!index.value.entryById.has(id) || isHidden(id)) return false
    const target = resolveTarget({ kind: 'card', id })
    if (!target) return false
    focusAndReveal(target)
    return true
  }

  function announce(message: string): void {
    queueAnnouncement(message)
  }

  onBeforeUnmount(() => {
    // Outstanding outcomes are ignored after unmount.
    lifecycle.disposed = true
    for (const cleanup of [...moveCleanups.values()]) cleanup()
  })

  return {
    messages,
    index,
    isMovable,
    isCollapsed,
    dialog,
    dialogEntry,
    dialogPositionOptions,
    outstanding,
    lateErrors,
    notice,
    rootStatus,
    dialogStatus,
    fieldFocusRequests,
    openMove,
    setPlace,
    setPlacement,
    confirm,
    dismissDialog,
    dialogReturnElement,
    focusCard,
    announce,
    drag,
  }
}
