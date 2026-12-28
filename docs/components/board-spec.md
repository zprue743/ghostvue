---
schemaVersion: 1.0.0
component: GhostBoard
components:
  - GhostBoard
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-05, accepting each of the decisions B1–B11 as written, after an independent first review and follow-up whose recommended changes were all applied; recorded in PR #790: https://github.com/zprue743/ghostvue/pull/790. Design approval only; not merge approval of any implementation. No implementation release is assigned by this approval. zprue743 approved the pointer drag amendment on 2026-12-13, accepting each of the decisions PD1–PD10 as written, after an independent first review and follow-up whose recommended changes were all applied; the revision merged in PR #840: https://github.com/zprue743/ghostvue/pull/840, and the approval is recorded in PR #854: https://github.com/zprue743/ghostvue/pull/854. Design approval only; not merge approval of any implementation. On 2026-12-27 zprue743 approved the 0.10.0 additions with B16–B18 as written; recorded in PR #1323: https://github.com/zprue743/ghostvue/pull/1323. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-board.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostBoard specification

> [!IMPORTANT]
> **Status:** Approved. The maintainer approved this specification on
> 2026-12-05, accepting each of the decisions in
> [Decisions for review](#board-decisions) as written; see
> [Approval](#approval). The
> [implementation gate](#board-implementation-gate) records the order of the
> dependent implementation work. Approval does not assign an implementation
> release.

> **Additions (approved 2026-12-25):** a column footer slot and collapsed
> columns, both built. See [0.9.0 additions](#board-additions).

> **Additions (approved 2026-12-27 for 0.10.0, built):** swimlanes. See
> [0.10.0 additions](#board-additions-0-10).

## Purpose and user problems

A team member triaging issues needs to move a card to another status, put it
into an empty column, or place it before a specific card, and must be able to
do that with a keyboard, a pointer, or touch. `GhostBoard` is a headless Vue
board that renders **columns and cards supplied by the application** and lets
the user **request** a move through a named **Move to…** action.

The board never decides an order. It reads app-owned columns and cards,
collects a destination in a dialog, and asks the application to make the
move. The application saves the move and answers with an outcome: accepted,
after it has supplied the new order, or rejected with a reason. Records,
ordering, permissions, persistence and planning policy stay with the
application.

The first delivery covers:

- **Rendering.** Ordered columns with stable IDs, ordered cards per column,
  custom card content, empty columns, and an accessible name for each column
  and the board.
- **Move to….** A dialog that chooses a destination column and a placement:
  **before a named card** in that column, or **end of column**, including an
  empty column. Same-column reorder uses the same terms.
- **Outcome handling.** A pending state, rejection with the reason shown and
  announced while the dialog stays open, acceptance announced with the new
  position, and late outcomes that respect where focus is.
- **App-provided placement and feedback.** An app-suggested initial
  placement, such as before a remembered neighbor, and an app-supplied
  message about the chosen destination before confirmation, such as a
  capacity warning.

The [worked fixture](#board-fixture) and [traces](#board-traces) show the
requested IDs and placement, rendered order, announcement and final focus for
each case listed in the user outcome.

## Non-goals

- **Keyboard dragging.** Pointer and touch dragging is specified in the
  approved [pointer drag amendment](#board-pointer-drag-amendment). There is
  no keyboard drag mode: **Move to…** is the keyboard and
  assistive-technology path ([PD8](#board-drag-decisions)).
- **Ordering, permissions and persistence.** The board does not sort, store
  ranks, enforce work-in-progress limits or check permissions. The
  application rejects a move it does not allow.
- **Column management.** No adding, removing, renaming or reordering
  columns. Columns are app data.
- **Filters and search.** The application supplies the cards it wants shown.
  Swimlanes were a non-goal here and are now an [addition](#board-additions-0-10-lanes). A filtered view is ordinary app data ([Consumer data](#consumer-data)).
- **Creating, editing or deleting cards.** These are app actions that the
  application can render inside card content.
- **Multi-card moves and selection.** One card moves at a time. There is no
  selection state.
- **Cell-style keyboard navigation.** No arrow-key grid across columns and
  cards ([B4](#board-decisions)).
- **Per-column scrolling.** The board has one scroll surface
  ([B5](#board-decisions)).
- **A themed `GhostBoard` in `@ghostvue/themes`.** This is the headless
  contract. The themed triage example uses themed card content and styles
  the built-in dialog through the existing recipes
  ([B10](#board-decisions)). An opt-in recipe stylesheet for the headless
  board is approved separately; see the
  [themed recipe amendment](#board-themed-recipe-amendment).
- **Undo.** The application may offer undo through its own controls and
  `announce()`.

## Public API

### Exports

| Export                               | Package         | Role                                                                |
| ------------------------------------ | --------------- | ------------------------------------------------------------------- |
| `GhostBoard`                         | `@ghostvue/vue` | Headless component that renders columns, cards and the move dialog. |
| `BoardCard`, `BoardMoveRequest`, `…` | `@ghostvue/vue` | Public types listed in [Types](#board-types).                       |

The composable behind the component stays internal in the first delivery
([B1](#board-decisions)).

### Types (exact contracts) {#board-types}

```ts
/** Stable identities. Never an array index or DOM position. */
export type BoardColumnId = string
export type BoardCardId = string

/** One app-owned column. Read by reference; never cloned or mutated. */
export interface BoardColumn {
  readonly id: BoardColumnId
  /** Plain text. The column heading and the name used in announcements. */
  readonly title: string
}

/**
 * The fields the board reads from a card. Application records extend this
 * type; the board passes the whole record to slots and callbacks unchanged.
 */
export interface BoardCard {
  readonly id: BoardCardId
  /** The column the card is in. Order within a column is `cards` array order. */
  readonly columnId: BoardColumnId
  /** Plain text. Used in the Move to… name, the dialog and announcements. */
  readonly title: string
  /** Whether Move to… is offered for this card. @default true */
  readonly movable?: boolean
}

/** Where the card goes in the destination column. */
export type BoardPlacement =
  | { readonly kind: 'before'; readonly cardId: BoardCardId }
  | { readonly kind: 'end' }

/** The single request made for a confirmed, changed move. */
export interface BoardMoveRequest {
  readonly cardId: BoardCardId
  /** The card's column when the request was made. */
  readonly fromColumnId: BoardColumnId
  readonly toColumnId: BoardColumnId
  /** `before` never names the moving card itself. */
  readonly placement: BoardPlacement
}

/** The application's answer to one request. */
export type BoardMoveOutcome =
  | { readonly status: 'accepted' }
  | {
      readonly status: 'rejected'
      /** Complete, localized sentence. Shown visibly and announced. */
      readonly message: string
    }

/** Input to `suggestPlacement`. */
export interface BoardPlacementContext<TCard extends BoardCard = BoardCard> {
  readonly card: TCard
  /** The destination column the user has just selected, or the card's own column on open. */
  readonly toColumn: BoardColumn
}

/** A destination to preselect when an app action opens Move to…. */
export interface BoardMoveInitial {
  readonly toColumnId: BoardColumnId
  /** Omit to use `suggestPlacement` for that column, then its fallback. */
  readonly placement?: BoardPlacement
}

/** App-supplied guidance about a chosen destination, shown before confirmation. */
export interface BoardMoveNotice {
  readonly tone: 'info' | 'warning'
  /** Complete, localized sentence. */
  readonly message: string
}

/** A card's position, 1-based, among the cards supplied for its column. */
export interface BoardPosition {
  readonly column: BoardColumn
  readonly index: number
  readonly count: number
}

export interface BoardCardSlotProps<TCard extends BoardCard = BoardCard> {
  readonly card: TCard
  readonly position: BoardPosition
  /** `true` while a request for this card is outstanding. */
  readonly pending: boolean
  /** The reason from a rejection that arrived after the dialog closed. */
  readonly moveError: string | undefined
}

export interface BoardColumnSlotProps {
  readonly column: BoardColumn
  readonly count: number
}

/**
 * Localizable text. Every member has an English default, shown here. This is
 * the only label override path: every string the board renders or announces
 * itself comes from one of these members.
 */
export interface BoardMessages {
  /** Visible text of each card's action. "Move to…" */
  moveButton: string
  /** Visually hidden text after `moveButton`, so the name is "Move to… Fix login". */
  moveButtonContext: (card: BoardCard) => string
  /** Dialog title. "Move Fix login" */
  dialogTitle: (card: BoardCard) => string
  /** Dialog description. "Currently in To do, 2 of 3." */
  currentPosition: (position: BoardPosition) => string
  /** Field labels. "Column", "Position" */
  columnField: string
  positionField: string
  /** Position option text. "Before Fix login", "End of column" */
  beforeOption: (anchor: BoardCard) => string
  endOption: string
  /** Marks the option matching where the card already is. "End of column (current position)" */
  currentOption: (label: string) => string
  /** Buttons. "Move", "Cancel", and "Close" while a request is outstanding. */
  confirm: string
  cancel: string
  close: string
  /** Visible pending text on the card and in the dialog. "Moving to Done…" */
  pending: (toColumn: BoardColumn) => string
  /** Field errors on Move with an incomplete choice. */
  chooseColumn: string
  choosePosition: string
  /** "Update docs is no longer in To do. Choose a new position." */
  anchorLeft: (anchorTitle: string, column: BoardColumn) => string
  /** "Sprint 12 is no longer shown. Choose a column." */
  columnLeft: (columnTitle: string) => string
  /** Acceptance. "Fix login moved to Done, 1 of 1." */
  moved: (card: BoardCard, position: BoardPosition) => string
  /** Acceptance when the card is no longer supplied. "Fix login moved. It is no longer shown." */
  movedOutOfView: (title: string) => string
  /** A `requestMove` that threw or whose promise rejected. "Fix login was not moved. Try again." */
  moveFailed: (card: BoardCard) => string
  /** The card is no longer in `cards`. "Fix login is no longer shown." */
  noLongerShown: (title: string) => string
  /** Appended when an unconfirmed choice is discarded. "Move canceled." */
  moveCanceled: string
  /** "Fix login can no longer be moved." */
  noLongerMovable: (title: string) => string
  /** The card moved by another cause while the dialog was open. "Fix login is now in Done, 1 of 3." */
  movedElsewhere: (card: BoardCard, position: BoardPosition) => string
  /** Default empty-column content. "No cards" */
  emptyColumn: string
  /** Default count text in each column heading. "3 cards" */
  columnCount: (count: number) => string
  /** Visible text of a column's toggle. "Cards" */
  columnToggle: string
  /** Visually hidden text after `columnToggle`, so the name is "Cards in To do". */
  columnToggleContext: (column: BoardColumn) => string
}

export interface BoardExposed {
  /**
   * Moves focus to the card's Move to… button, or to the card itself when it
   * has none, and scrolls it into view. `false` when the card is not shown.
   */
  focusCard: (id: BoardCardId) => boolean
  /**
   * Opens Move to… for the card, as its button does, so an app menu or
   * shortcut can start a move. `initial` preselects a destination column and
   * optionally a placement; it is validated like a suggestion and still
   * needs confirmation. `false` when the card is not shown, is not movable,
   * `requestMove` is not bound, or a dialog is already open.
   */
  openMove: (id: BoardCardId, initial?: BoardMoveInitial) => boolean
  /** Sends a polite message through the board's status element. */
  announce: (message: string) => void
}
```

### Props and configuration

`GhostBoard` is generic over the card record:
`<script setup lang="ts" generic="TCard extends BoardCard">`.

| Prop                      | Type                                                                               | Default     | Contract                                                                                                                  |
| ------------------------- | ---------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `columns`                 | `readonly BoardColumn[]`                                                           | required    | Column order is array order. Never sorted, cloned or mutated.                                                             |
| `cards`                   | `readonly TCard[]`                                                                 | required    | Order within a column is array order. Never sorted, filtered, cloned or mutated.                                          |
| `requestMove`             | `(request: BoardMoveRequest) => BoardMoveOutcome \| PromiseLike<BoardMoveOutcome>` | `undefined` | Makes the board movable. Without it no card offers Move to…. See [Move request](#board-move-request).                     |
| `suggestPlacement`        | `(context: BoardPlacementContext<TCard>) => BoardPlacement \| undefined`           | `undefined` | Initial placement each time a destination column is chosen. See [Suggested placement](#board-suggested-placement).        |
| `describeMove`            | `(request: BoardMoveRequest, card: TCard) => BoardMoveNotice \| undefined`         | `undefined` | Guidance shown for the current complete, changed choice before confirmation. See [Move notice](#board-move-notice).       |
| `headingLevel`            | `2 \| 3 \| 4 \| 5 \| 6`                                                            | `3`         | Level of each column heading.                                                                                             |
| `moveTransition`          | `string`                                                                           | `undefined` | Class prefix for animating reorders within a column ([Motion](#board-motion)).                                            |
| `portalTo`                | `GhostPortalTarget`                                                                | `'body'`    | Teleport target for the dialog and the select lists, so they can render inside a theme scope ([Theming](#board-theming)). |
| `collapsedColumns`        | `readonly BoardColumnId[]`                                                         | `undefined` | `v-model`. The columns whose cards are hidden ([Collapsed columns](#board-additions-collapse)).                           |
| `defaultCollapsedColumns` | `readonly BoardColumnId[]`                                                         | `undefined` | The columns collapsed first without `collapsedColumns`.                                                                   |
| `messages`                | `Partial<BoardMessages>`                                                           | English     | Overrides for labels, descriptions and announcements.                                                                     |

- **Accessible name.** `aria-label` and `aria-labelledby` are fallthrough
  attributes applied to the board's scroll region (`inheritAttrs: false`).
  `class` and `style` go to the root. Development builds warn once when
  neither name attribute is present.
- **Validation in development.** The board warns once per duplicate column
  or card ID (the first occurrence wins), per card whose `columnId` names no
  column (the card is not rendered), and when a card has `movable: true`
  explicitly but `requestMove` is not bound.
- Callbacks are read when they are called, so replacing a callback prop
  takes effect on the next call.

### v-model contracts

The only v-model is `collapsedColumns`
([Collapsed columns](#board-additions-collapse)); `columns` and `cards` have
none. They are app state that the board asks to change and never writes. The
board has no selection state.

### Move request {#board-move-request}

- **When it is called.** `requestMove` is called **at most once** per
  confirmation, and only when the chosen column and placement differ from
  where the card is when the user presses Move. Pressing Move with the
  card's current position closes the dialog and calls nothing
  ([B7](#board-decisions)). Cancel, `Escape`, removal of the card, and any
  incomplete choice never call it.
- **Same terms everywhere.** A same-column reorder, a cross-column move and a
  move into an empty column all use the same `BoardMoveRequest` fields.
  `placement.kind === 'before'` names a card that is in
  `toColumnId` when the request is made and is not the moving card.
- **Outcome.** `requestMove` returns a `BoardMoveOutcome` or a promise of
  one. A synchronous return is handled like an immediately settled promise.
  A synchronous throw, a rejected promise, or a value that is not a valid
  outcome is treated as `{ status: 'rejected', message: messages.moveFailed(card) }`,
  and development builds log the error ([B2](#board-decisions)).
- **Acceptance means the records are updated.** The application applies the
  move to its records **before or in the same tick as** returning or
  resolving `{ status: 'accepted' }`. After an acceptance the board waits for
  the next DOM update and reads the card's position from the current `cards`.
  It announces that position, even if the application placed the card
  somewhere other than requested. Development builds warn when an accepted
  card is still in its original column before its original neighbor. An
  application that refetches after saving resolves only after the refetched
  records are applied.
- **One outstanding request per card.** While a request for a card is
  outstanding, Move to… on that card reopens the dialog in its pending
  state; it cannot start a second request ([B3](#board-decisions)).
  Requests for different cards are independent and may settle in any order.
- **No announcement on request.** Only outcomes are announced. The Move
  button shows the pending text while the request is outstanding
  ([B8](#board-decisions)).
- **Optimistic display** is application state. An application may move the
  card in its records when the request is made and restore it on rejection;
  the board renders whatever `cards` contains.

### Suggested placement {#board-suggested-placement}

- `suggestPlacement` is called once when the dialog opens, for the column it
  opens on, unless `openMove` supplied a valid `initial.placement`, and
  again each time the user selects a destination column. It is not called
  again when records change.
- **Opening on a suggested column.** An app action can open the dialog on
  another column with `openMove(id, { toColumnId, placement? })`, for example
  a **Return to backlog** menu item. A missing `toColumnId` falls back to the
  card's own column. A given `placement` is validated like a suggestion; when
  it is omitted or invalid, `suggestPlacement` is called for that column.
  Either way the check happens **when the action opens**, so a remembered
  neighbor that is already gone falls back as below (**end of column** in
  another column, the current position in the card's own). The user still
  confirms. On a card with an outstanding request, `initial` is ignored:
  the dialog opens in its pending state and `openMove` returns `true`.
- A suggestion is used only if it is valid at that moment: `end`, or `before`
  a card that is in the selected column and is not the moving card. An
  invalid or missing suggestion falls back silently to the card's **current
  position** for its own column, and to **end of column** for any other
  column. The fallback is not announced, because nothing the user chose has
  changed.
- The user can change the suggested position before confirming. A suggested
  anchor that leaves the column after it was chosen follows the
  [anchor rule](#board-anchor-rule), the same as an anchor the user picked.
- The application owns anything it remembers for a suggestion, such as a
  former neighbor's ID.

### Move notice {#board-move-notice}

- `describeMove` is evaluated reactively while the choice is complete and
  differs from the card's current position: it re-runs when the choice,
  `cards`, `columns`, or any reactive state it reads changes, whether or not
  a notice is showing. Capacity kept in an app store therefore updates the
  notice as soon as the store changes. It must be synchronous and free of
  side effects.
- A returned notice is shown in the dialog above the buttons, with its tone
  as `data-tone`, and is part of the Move button's description. When its
  message appears or changes while the dialog is open, it is announced
  politely. A notice that reappears with the same message after a rejection
  is not announced again; the rejection reason is. It never blocks
  confirmation; an application that does not allow a move rejects the
  request.
- No notice is shown for an incomplete or unchanged choice, or while a
  request is outstanding.

### Events, callbacks, slots, and exposed methods

The board emits no events except `update:collapsedColumns`. `requestMove`, `suggestPlacement` and
`describeMove` are the callbacks described above.

**Slots.**

- `card` (`BoardCardSlotProps<TCard>`): card content. Default: `card.title`.
  The slot may contain the application's own links and buttons. The board
  renders the Move to… button and the move status after the slot content,
  inside the card.
- `columnHeading` (`BoardColumnSlotProps`): heading content. Default:
  `column.title` followed by the count text `messages.columnCount(count)`.
  The slot must render text, because the heading names the column.
- `columnEmpty` (`BoardColumnSlotProps`): content of a column with no cards.
  Default: `messages.emptyColumn`.
- `columnFooter` (`BoardColumnSlotProps`): content after the cards of every
  expanded column, including empty ones. No element without the slot. See
  [Column footer](#board-additions-footer).
- `empty`: content when `columns` is empty.

Slot names are camelCase, as the
[component manifest schema](https://github.com/zprue743/ghostvue/blob/master/packages/core/manifest.schema.json)
requires for every public slot; the matching `data-part` hooks stay
kebab-case.

**Exposed methods** (`BoardExposed`): `focusCard`, `openMove` and
`announce`, as typed above. `focusCard` and `openMove` never change records,
and `openMove` follows the same rules as pressing the card's button.

## State model

The board has one dialog, so one card at a time can be in the dialog. Any
number of cards can have an outstanding request in the background.

- **Idle.** No dialog is open.
- **Choosing.** The dialog is open for one card ID with no outstanding
  request. It holds a draft: a column ID and a placement, either of which can
  be empty.
- **Pending (open).** The dialog is open for a card with an outstanding
  request. The fields are disabled and show the requested choice. The
  secondary button reads **Close**.
- **Outstanding (closed).** A request for a card is outstanding and its
  dialog is closed. The card shows `messages.pending` and `data-pending`.

| From        | Trigger                                                                      | To          | Calls `requestMove` | Focus                                                                     |
| ----------- | ---------------------------------------------------------------------------- | ----------- | ------------------- | ------------------------------------------------------------------------- |
| Idle        | Move to… or `openMove` on a movable card with no outstanding request         | Choosing    | no                  | Column field                                                              |
| Idle        | Move to… or `openMove` on a card with an outstanding request                 | Pending     | no                  | Close button                                                              |
| Idle        | Pointer drag released over a changed target ([release](#board-drag-release)) | Outstanding | once                | Stays on the card's Move to… button                                       |
| Choosing    | Move with a complete, changed choice                                         | Pending     | once                | Stays on the Move button, which becomes busy                              |
| Choosing    | Move with the card's current position                                        | Idle        | no                  | The card's Move to… button                                                |
| Choosing    | Move with an empty column or position                                        | Choosing    | no                  | First empty field, which shows its error                                  |
| Choosing    | Cancel, `Escape`                                                             | Idle        | no                  | The card's Move to… button                                                |
| Choosing    | Anchor leaves the selected column                                            | Choosing    | no                  | [Anchor rule](#board-anchor-rule)                                         |
| Choosing    | Selected column is no longer in `columns`                                    | Choosing    | no                  | [Cleared fields](#board-cleared-fields); `columnLeft` as the Column error |
| Choosing    | The card's own position changes by another cause                             | Choosing    | no                  | Unchanged; `movedElsewhere` announced; draft kept                         |
| Choosing    | The card is no longer in `cards`                                             | Idle        | no                  | [Recovery](#board-focus); `noLongerShown` + `moveCanceled`                |
| Choosing    | The card becomes not movable, or `requestMove` is unbound                    | Idle        | no                  | The card element; `noLongerMovable` announced                             |
| Pending     | Accepted, card shown                                                         | Idle        | —                   | The card's Move to… button at its new position; `moved`                   |
| Pending     | Accepted, card not shown                                                     | Idle        | —                   | [Recovery](#board-focus) if not already done; `movedOutOfView`            |
| Pending     | Rejected                                                                     | Choosing    | —                   | Unchanged; reason shown and announced; draft kept, then rules re-checked  |
| Pending     | Close, `Escape`                                                              | Idle        | —                   | The card's Move to… button; the request stays outstanding                 |
| Pending     | The card is no longer in `cards`                                             | Idle        | —                   | [Recovery](#board-focus); nothing announced until the outcome             |
| Outstanding | Accepted                                                                     | —           | —                   | Never moved; `moved`, or `movedOutOfView` if the card is not shown        |
| Outstanding | Rejected                                                                     | —           | —                   | Never moved; reason announced and shown on the card                       |
| Any         | Cards added, removed, reordered or moved between columns                     | Same        | no                  | Same card by ID ([focus continuity](#board-focus))                        |
| Any         | Unmount                                                                      | —           | no                  | Outstanding outcomes are ignored                                          |

### Choosing a destination {#board-choosing}

- **Opening.** The draft starts with the card's own column, or the column
  given to `openMove`, and the
  [suggested placement](#board-suggested-placement), which defaults to the
  card's current position in its own column and to **End of column** in
  another. The dialog's description states the current position: "Currently
  in To do, 2 of 3."
- **Column field.** Lists every column in `columns` order, by title. The
  card's own column is included, so a same-column reorder needs no extra
  step.
- **Position field.** Lists **Before _title_** for each card in the selected
  column except the moving card, in column order, followed by **End of
  column**. The option that matches where the card already is carries
  `messages.currentOption` ("Before Update docs (current position)"). An
  empty column, or a column whose only card is the moving card, offers only
  **End of column**. Each **Before** option registers the anchor card's
  title as its `textValue`, so `GhostSelect` type-ahead finds "Update docs"
  by typing "U"; the trigger shows the full option label through
  `GhostSelectValue`.
- **Changing the column** replaces the position with the suggestion for the
  new column, or **End of column** when there is none.
- **Live options.** Both fields reflect the current `columns` and `cards`
  while the dialog is open: options are added, removed, renamed and
  reordered as the records change, and the selected values are kept by ID.
  If an open list's option that holds focus is removed, the board closes
  that list and focuses the field's trigger, so focus never falls to the
  page. The field keeps its value unless a rule below clears it.
- **Pending.** Confirming a changed choice disables both fields, keeps their
  values visible, and sets the Move button to its loading state with the
  pending text. The secondary button reads **Close**.

### Anchor rule {#board-anchor-rule}

If the card named by a `before` placement is no longer in the selected
column, for any reason (moved to another column, filtered out or deleted),
while the dialog is in Choosing:

1. The selected column stays selected.
2. The Position field is [cleared](#board-cleared-fields) and shows
   `messages.anchorLeft` ("Update docs is no longer in To do. Choose a new
   position.") as its error. The field error is the announcement.
3. Focus stays where it is, unless it was in the Position field; then it is
   on the new, empty Position trigger.
4. Move with the empty position does nothing except show
   `messages.choosePosition` and focus the Position field. The user must
   confirm a valid destination.

An anchor that only moves within the selected column keeps the placement:
"before Update docs" still means before Update docs, and the option list
shows its new order. While a request is outstanding the rule is not applied;
the application decides what a missing anchor means for the request. If the
request is rejected, the rule is checked again against the current records
when the dialog returns to Choosing.

### Cleared fields {#board-cleared-fields}

`GhostSelect` cannot return a controlled single value to "no selection", and
removing the selected option does not change its value. The board therefore
clears a field by re-creating it empty (a new `GhostSelect` instance with no
value and the field's error), which changes no existing component:

- The Position field is cleared by the anchor rule, and both fields are
  cleared when the selected column is no longer in `columns`.
- If focus was in the cleared field, on its trigger or in its open list, the
  list closes and focus is on the new field's trigger. Otherwise focus does
  not move.
- The field's error text comes through `GhostFieldError`, which is a live
  alert, so it is announced once, assertively, and the board's status
  element does not repeat it.

### Rejection and acceptance {#board-outcomes}

- **Rejection while the dialog is open.** The dialog returns to Choosing and
  stays open. The reason appears in an error alert above the buttons,
  referenced by the Move button's description, and is announced once
  through the status element. The column and position stay selected if they
  are still valid; otherwise the anchor and column rules apply, and their
  field errors announce themselves. The board shows the application's current
  order, including any reverted optimistic move. Focus does not move. The
  user can revise the choice and press Move again, which clears the alert
  and makes a new request, or press Cancel.
- **Rejection after the dialog closed.** The reason is announced, and the
  card shows it as text in its move status (`moveError` in the `card` slot,
  `data-move-error` on the card). It is referenced by the card's Move to…
  button description. The reason stays until the next request for that card
  or until the card is no longer shown. Reopening the dialog shows it in the
  error alert. Focus never moves.
- **Acceptance while the dialog is open.** After the next DOM update the
  dialog closes, focus goes to the card's Move to… button at its new
  position, the button is scrolled into view (`nearest`), and the board
  announces `moved` ("Fix login moved to Done, 1 of 1."). If the card is no
  longer movable, focus goes to the card element.
- **Acceptance after the dialog closed.** The board announces `moved` if the
  card is shown, and `movedOutOfView` if it is not. Focus never moves, apart
  from [focus continuity](#board-focus).
- **Acceptance of a card that is not shown** always announces
  `movedOutOfView`, whether the application removed the card before or in
  the same tick as the outcome. A removal after that DOM update is an
  ordinary record change and is not announced, which is why acceptance
  requires the records to be applied first. When a card with an outstanding request
  leaves `cards`, the board closes its dialog if open and recovers focus, but
  announces nothing until the outcome, so the user hears one result.
- **Announcement order.** Outcomes that settle in the same tick are combined
  into one status message, in the order they settled.

### Loading, empty, disabled, read-only, and error states

- **Read-only** is per card (`movable: false`) or for the whole board
  (`requestMove` not bound). A read-only card has no Move to… button. There
  is no board-wide `disabled` prop.
- **Empty column.** The column renders its heading and the `columnEmpty`
  slot, and is a valid destination with the single placement **End of
  column**.
- **Empty board.** With no columns, the scroll region shows the `empty` slot.
- **Error** is a rejected outcome. The board has no other error state.
- There is no loading state; the application renders its own.

### Async behavior

The board's only async work is waiting for outcomes. Each outstanding request
is keyed by card ID. An outcome for a card that is no longer shown is still
announced: the reason for a rejection, `movedOutOfView` for an acceptance.
Outcomes that arrive after unmount are ignored. Fresh `columns` and `cards`
can arrive at any time, including while a request is outstanding; the board
renders them immediately and does not treat them as an outcome
([B2](#board-decisions)). Ordering of concurrent saves belongs to the
application, as in the [DataGrid async guidance](/specs/data-grid#async-behavior).

## Consumer data

- **Ordinary records with stable IDs.** `columns` and `cards` are read by
  reference. The board never clones, sorts, deep-watches or mutates them.
  The whole card record is passed to the `card` slot, `suggestPlacement` and
  `describeMove`, so the application can read its own fields.
- **Order.** Columns render in `columns` order. Each column's cards render in
  `cards` array order, filtered by `columnId`. Positions are 1-based among
  the cards supplied for that column.
- **Filtered views.** The board knows only the cards it is given. A
  placement names a supplied card or the end of the supplied cards. An
  application showing a filtered subset decides what **end of column** and
  **before** mean in its full order (for example, after the last shown
  card), and documents it to its users.
- **Change detection** uses Vue reactivity: a new array or a reactive change
  to a read field. A new card object with the same ID, column and title is
  not a change.
- **Identity** is the card ID. An application that mints new IDs on save
  loses outstanding requests, focus continuity and error association for
  that card.

## Accessibility contract

### Semantics and relationships {#board-semantics}

- **Board.** The root contains one scroll surface: an element with
  `role="region"`, named by the fallthrough `aria-label` or
  `aria-labelledby`, and `tabindex="0"`, so keyboard users can scroll a
  board with no other focusable content ([B5](#board-decisions)). It
  scrolls in both directions.
- **Columns.** Each column is a `<section>` with `aria-labelledby` pointing
  at its heading (`h3` by default, `headingLevel`), so screen-reader users
  can move between columns by heading or region. The section has
  `tabindex="-1"` for focus recovery only.
- **Cards.** Each column's cards are an `<ol>` of `<li>` elements, so
  position and count are exposed as list semantics. Each `<li>` has
  `tabindex="-1"` for programmatic focus only. An empty column renders no
  list.
- **Move to… button.** A native `<button type="button">` whose visible text is
  `messages.moveButton` ("Move to…"), followed by visually hidden
  `messages.moveButtonContext(card)`, so its name is "Move to… Fix login"
  and contains its visible label. Its description references the card's
  move status (pending text or a late rejection) when present.
- **Dialog.** A modal `GhostDialog` titled `messages.dialogTitle(card)`
  ("Move Fix login") and described by the current position and any move
  notice. Fields are `GhostField`s with `GhostSelect` controls labelled
  **Column** and **Position**, with field errors through `GhostFieldError`.
  The move notice and rejection reason are `GhostInlineAlert`s with
  `announce="off"`; the board's status element announces them, so they are
  not read twice. Field errors come from `GhostFieldError`, which is a live
  alert, so the status element never repeats them.
- **Status elements.** The board renders a visually hidden polite status
  element in its root, and a second one inside the dialog. While the dialog
  is open, announcements go through the dialog's element, because a modal
  dialog hides content outside it from some screen readers. Otherwise they
  go through the root's element.

### Keyboard interaction {#board-keyboard}

The board adds no keys of its own and has no composite widget
([B4](#board-decisions)). Every focusable element is in the normal Tab
order: the scroll region, then for each column in order, each card's own
focusable content followed by its Move to… button.

| Context             | Key                                           | Behavior                                                                                |
| ------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------- |
| Scroll region       | Arrow keys, `PageUp`/`PageDown`, `Home`/`End` | Native scrolling.                                                                       |
| Move to… button     | `Enter`, `Space`                              | Opens the dialog.                                                                       |
| Dialog              | `Tab` / `Shift+Tab`                           | Moves within the dialog (focus is contained).                                           |
| Dialog              | `Escape`                                      | Cancel in Choosing; Close in Pending. An open select closes first, as in `GhostSelect`. |
| Column, Position    | `GhostSelect` keys                            | Open, move, type-ahead and choose, as documented for `GhostSelect`.                     |
| Move, Cancel, Close | `Enter`, `Space`                              | Activate.                                                                               |

Card content keys are the application's. The board never handles printable
characters.

### Focus behavior {#board-focus}

- **Opening** moves focus to the Column field, or to the Close button in the
  Pending state.
- **Closing** by Cancel, `Escape`, Close, an unchanged Move or an acceptance
  returns focus to the card's Move to… button, found by card ID wherever the
  card now is, and scrolls it into view. If the card no longer has the
  button, focus goes to the card element.
- **Rejection** never moves focus.
- **Focus continuity, by card ID.** A new order can make Vue move a card's
  element, which can drop focus, or recreate it, because each column is its
  own list and a card that changes column is a new element. If focus was in
  a card before an update and that card ID is still shown after it:
  - focus on the card's Move to… button or the card element is on that
    card's Move to… button (or card element) after the update, whether the
    element was moved or recreated;
  - focus inside slot content returns to the same element if it is still
    connected, otherwise to that card's Move to… button (or card element).

  The restored element is scrolled into view (`nearest`). This applies to
  every cause of reorder, including outcomes that arrive after the user left
  the dialog and changes made by other people.

  Focus in a column but outside its cards, such as on an application control
  in the column heading, returns to the same element when an update drops it
  and the element is still connected.

- **Recovery after removal.** If the card whose dialog owns focus, or a card
  containing focus, is no longer in `cards`, the board focuses, in order: the
  next card in that card's former column at its former position, else the
  previous card, else the column section. "Focuses a card" means its Move
  to… button, or the card element when it has none. If the column itself is
  gone, the board focuses the scroll region. Recovery runs once per update,
  against the order before the update.
- **Focus elsewhere.** When focus is outside the board's cards and dialog,
  outcomes, reorders and removals never move it.

### Assistive technology expectations

| Event                                          | Announcement                                                                                        |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Acceptance, card shown                         | Polite, `moved`: "Fix login moved to Done, 1 of 1."                                                 |
| Acceptance, card not shown                     | Polite, `movedOutOfView`: "Fix login moved. It is no longer shown."                                 |
| Rejection, at any time                         | Polite, the reason, once.                                                                           |
| Anchor left the selected column                | Assertive, by the Position field error: "Update docs is no longer in To do. Choose a new position." |
| Selected column no longer shown                | Assertive, by the Column field error: "Sprint 12 is no longer shown. Choose a column."              |
| Move with an empty field                       | Assertive, by the field error: "Choose a position." or "Choose a column."                           |
| The card's own position changed while choosing | Polite, `movedElsewhere`: "Fix login is now in Done, 1 of 3."                                       |
| Card removed while choosing                    | Polite, `noLongerShown` + `moveCanceled`: "Fix login is no longer shown. Move canceled."            |
| Card removed while a request is outstanding    | none until the outcome                                                                              |
| Card became read-only while choosing           | Polite, `noLongerMovable`: "Fix login can no longer be moved."                                      |
| Move notice appears or changes                 | Polite, the notice message.                                                                         |
| Request made, Cancel, Close, unchanged Move    | none                                                                                                |
| `announce(message)`                            | Polite, the message.                                                                                |

Focus on a Move to… button reads its name, and its description when the card
has pending text or a late rejection. Card content is read in list order.

## Rendering and customization

- `GhostBoard` renders the structure; the `card`, `columnHeading`,
  `columnEmpty`, `columnFooter` and `empty` slots provide content. Internal wrapper nesting
  is not public API.
- **Styling hooks.** `data-part` values on the board's own elements:
  `root`, `region`, `column`, `column-heading`, `column-count`, `cards`,
  `card`, `card-content`, `move-button`, `move-status`, `column-empty`,
  `column-toggle`, `column-footer`, `status`. State attributes on cards: `data-card-id`, `data-pending`,
  `data-move-error`, `data-movable`. On columns: `data-column-id`,
  `data-empty`, `data-collapsed`.
- **Hooks on reused components.** `GhostDialogContent`, `GhostField`,
  `GhostInlineAlert` and `GhostButton` already render their own `data-part`
  on their root, so the board marks those roots with `data-board-part`
  instead: `dialog` on the dialog content, `column-field` and
  `position-field` on the two field roots, `move-notice` (with `data-tone`)
  and `move-error` on the two alert roots, and `move-confirm` and
  `move-cancel` on the two button elements themselves.
- **Layout** is the consumer's: columns are laid out with CSS on the `region`
  and `column` parts. The board sets no layout styles. Column headings can
  be made sticky inside the scroll region.

### Theming the built-in dialog {#board-theming}

The board renders the headless `GhostDialog`, `GhostField`, `GhostSelect`,
`GhostInlineAlert` and `GhostButton` parts itself, and the dialog's content
cannot be replaced in the first delivery. Their usual part classes are
present, so the theme recipes style them when they render inside a theme
scope. (Corrected 2026-12-06: not every one of these parts carries its
recipe class yet; giving them those classes is prerequisite work for the
[themed recipe amendment](#board-themed-recipe-amendment).) Dialog and select content teleport out of the board, so:

- the recipes apply when the theme host is on `<html>` or `<body>`, or when
  `portalTo` points at an element inside the theme scope;
- the board's hooks (`move-button`, and the `data-board-part` values
  `move-confirm`, `move-cancel`, `column-field`, `position-field`,
  `move-notice` and `move-error`) let a
  stylesheet give the buttons their variants and the notice its tone, since
  the themed wrappers' `data-variant` attributes are not set on headless
  parts.

(Updated 2026-12-07, additive: the built-in controls now carry the class
and attributes of their standalone themed component. The Move to… button is
a `ghost-button` with `data-tone="neutral"` and `data-size="sm"`, Cancel a
`ghost-button` with `data-tone="neutral"`, Confirm the default solid
`ghost-button`, and the Column and Position triggers carry
`ghost-select-trigger`. None sets `data-themed`, so they stay unstyled
outside a theme scope. The hooks above still let a stylesheet override
them; no API changes.)

Card content is the consumer's and can use themed components such as
`GhostCard` directly.

### Motion {#board-motion}

`moveTransition` names a class prefix for animating reorders **within a
column**. When it is set, the board applies `<moveTransition>-move` to cards
that change position in the same column and animates them from their
previous on-screen position, as Vue's `TransitionGroup` does for moves (the
implementation may use its own FLIP step). A move
that arrives while an earlier one is still animating starts from the card's
current on-screen position. Enter and leave classes are not part of the
contract: a card that changes column is removed from its old column and
appears in its new one in the same update, with no leaving copy, so a card
ID is never rendered twice. The consumer's CSS honors
`prefers-reduced-motion`, and [focus continuity](#board-focus) applies
during animation. Without `moveTransition`, cards are not animated.

## Environment behavior

### SSR and hydration

- Server markup is deterministic for `columns`, `cards`, `headingLevel`,
  `messages` and the slots. There are no measurements or random IDs; IDs use
  the library's SSR-stable ID helper.
- No dialog renders on the server. Status elements render empty. Pending and
  late-rejection state exist only on the client.
- Hydration never moves focus or opens the dialog.

### Mobile and touch

- Move to… is a single tap, with the same dialog as keyboard and pointer, so
  no path needs a drag, a hold or a precise gesture.
- The themed example gives the Move to… button and dialog controls the
  shared `control.size.*` sizes, at least 24×24 CSS pixels.
- The dialog follows `GhostDialog` mobile behavior, and the fields follow
  `GhostSelect` touch behavior. There are no text inputs, so the virtual
  keyboard does not open.
- The scroll region scrolls natively by touch in both directions. The page
  does not scroll horizontally because of the board.

## Performance

- **Representative scale.** The performance fixture has 8 columns and 480
  cards (one column of 300, one empty), with 20 cards non-movable. The
  first delivery supports about 1,000 mounted cards; larger boards need a
  virtualization design.
- **Complexity.** Grouping cards by column and the ID-to-position index are
  O(columns + cards) per change of `columns` or `cards`. Position options are
  computed only while the dialog is open, in O(cards in the selected
  column). `describeMove` and `suggestPlacement` are called only as
  [described](#board-move-notice), never per card.
- **Listeners.** One `focusin` listener on the root supports focus
  continuity. There are no resize listeners; scroll listeners exist only
  during a pointer drag ([Environment](#board-drag-environment)).
- **Verification.** A Vitest benchmark covers grouping and indexing at the
  representative scale, and a browser test opens the dialog on the 300-card
  column and confirms a move.

## Composition

- Uses `GhostDialog` for the modal interaction, `GhostField` and
  `GhostSelect` for **Column** and **Position**, `GhostInlineAlert` for the
  move notice and rejection reason, `GhostButton` with `loading` for Move,
  and `GhostVisuallyHidden` for the status elements and the Move to…
  context.
- The themed example renders card content with `GhostCard`, and can offer
  Move to… from an app `GhostDropdownMenu` through `openMove`.
- Does not use `GhostScrollArea`: the board needs one named, focusable scroll
  surface in both directions, which a plain element with `role="region"`
  provides.
- Follows the editing pattern of DataGrid and Gantt: app-owned records,
  stable IDs, one request per completed choice, and ID-based focus recovery.
  It differs in keeping the interaction open while the request is pending,
  because a rejection must be revisable in place ([B2](#board-decisions),
  [B3](#board-decisions)).
- **Planning views.** The [traces](#board-traces) are the board's worked move
  for the planning-view move study. Pointer dragging shares only the private
  pointer session with Gantt and Scheduler
  ([Shared pointer session](#board-drag-session)).

## Worked fixture {#board-fixture}

The fixture is a triage board in LTR named "Triage board", with an
app-owned details panel before the board in page order.

| Column ID | Title       | Cards, in order                                                   |
| --------- | ----------- | ----------------------------------------------------------------- |
| `triage`  | Triage      | Crash on save (`crash`), Add CSV export (`csv`)                   |
| `todo`    | To do       | Fix login (`login`), Update docs (`docs`), Refactor auth (`auth`) |
| `doing`   | In progress | Upgrade Vue (`vue`)                                               |
| `done`    | Done        | none                                                              |

Every card is movable. Each trace starts from this fixture, and the
application applies an accepted move to its records before resolving.

A second fixture for app-provided placement is a sprint board with
**Backlog** (`backlog`): Add CSV export (`csv`), Fix login (`login`), Update
docs (`docs`); and **Sprint 12** (`s12`): Refactor auth (`auth`). Each card
record carries the app's assignee and estimate.

## Traces {#board-traces}

### Same-column reorder

1. Focus is on Refactor auth's **Move to… Refactor auth** button. Enter opens
   "Move Refactor auth", described "Currently in To do, 3 of 3." Column is
   **To do**; Position is **End of column (current position)**; the options
   are Before Fix login, Before Update docs, End of column. Focus is on
   Column.
2. The user chooses **Before Fix login** and presses Move. The board calls
   `requestMove` once with
   `{ cardId: 'auth', fromColumnId: 'todo', toColumnId: 'todo', placement: { kind: 'before', cardId: 'login' } }`.
   The Move button shows "Moving to To do…" and focus stays on it.
3. The application saves, updates its records, and resolves
   `{ status: 'accepted' }`. To do renders Refactor auth, Fix login, Update
   docs. The dialog closes, focus is on Refactor auth's Move to… button at
   position 1, and the board announces "Refactor auth moved to To do, 1 of 3."

### Cross-column move

1. On Fix login, the user chooses **In progress** (Position becomes **End of
   column**), then **Before Upgrade Vue**, and presses Move.
2. Request:
   `{ cardId: 'login', fromColumnId: 'todo', toColumnId: 'doing', placement: { kind: 'before', cardId: 'vue' } }`.
3. Accepted. To do renders Update docs, Refactor auth; In progress renders Fix
   login, Upgrade Vue. Focus is on Fix login's Move to… button in In
   progress. Announcement: "Fix login moved to In progress, 1 of 2."

### Empty target

1. On Upgrade Vue, the user chooses **Done**. Done is empty, so Position
   offers only **End of column**, which is selected.
2. Request:
   `{ cardId: 'vue', fromColumnId: 'doing', toColumnId: 'done', placement: { kind: 'end' } }`.
3. Accepted. In progress renders its `columnEmpty` content ("No cards");
   Done renders Upgrade Vue. Focus is on Upgrade Vue's Move to… button in
   Done. Announcement: "Upgrade Vue moved to Done, 1 of 1."

### Missing anchor

1. On Add CSV export, the user chooses **To do** and **Before Update docs**,
   and tabs to Move.
2. Before the user presses Move, the application receives a teammate's change
   and supplies records with Update docs in Done. The board keeps **To do**
   selected, re-creates Position empty, and shows "Update docs is no longer
   in To do. Choose a new position." as the Position field error, which
   announces itself. Focus stays on Move.
3. The user presses Move. Nothing is requested; "Choose a position." is shown
   and focus moves to Position. The user chooses **End of column** and
   presses Move. Request:
   `{ cardId: 'csv', fromColumnId: 'triage', toColumnId: 'todo', placement: { kind: 'end' } }`.
4. Accepted. Triage renders Crash on save; To do renders Fix login,
   Refactor auth, Add CSV export. The dialog closes, focus is on Add CSV
   export's Move to… button at the end of To do, and the board announces
   "Add CSV export moved to To do, 3 of 3."

If Update docs had left To do **after** the user pressed Move, the request
would already name `docs`. The application decides: in the fixture it
rejects with "Update docs moved. Choose a new position.", and the dialog
returns to Choosing. The status element announces the reason, the anchor
rule re-creates Position empty, and its field error announces itself.

### Rejected save

1. On Crash on save, the user chooses **Done**, **End of column**, and
   presses Move. Request:
   `{ cardId: 'crash', fromColumnId: 'triage', toColumnId: 'done', placement: { kind: 'end' } }`.
2. The application resolves
   `{ status: 'rejected', message: 'Crash on save needs a fix version before it can be done.' }`.
   The dialog stays open, **Done** and **End of column** stay selected, the
   reason appears in the error alert and is announced, and focus stays on
   Move. Crash on save is still first in Triage.
3. The user chooses **In progress** (Position becomes **End of column**) and
   presses Move. The alert clears and a new request is made:
   `{ cardId: 'crash', fromColumnId: 'triage', toColumnId: 'doing', placement: { kind: 'end' } }`.
   Accepted. Triage renders Add CSV export; In progress renders Upgrade
   Vue, Crash on save. The dialog closes, focus is on Crash on save's Move
   to… button in In progress, and the board announces "Crash on save moved
   to In progress, 2 of 2."
4. Alternatively, after step 2 the user presses Cancel. Nothing is
   requested, and focus returns to Crash on save's Move to… button in
   Triage.

If the application had moved Crash on save to Done optimistically in step 1,
the board would show it there while pending and back in Triage after the
application reverted it, with the same dialog behavior.

### Successful move after focus has left

1. On Fix login, the user chooses **Done** and presses Move. Request:
   `{ cardId: 'login', fromColumnId: 'todo', toColumnId: 'done', placement: { kind: 'end' } }`.
   The save takes a few seconds.
2. The user presses `Escape`. The button read **Close**, so the request
   stays outstanding. Focus returns to Fix login's Move to… button; the card
   shows "Moving to Done…" and `data-pending`.
3. The user tabs to Update docs' Move to… button.
4. The application updates its records and resolves accepted. To do renders
   Update docs, Refactor auth; Done renders Fix login. The board announces
   "Fix login moved to Done, 1 of 1." Focus stays on Update docs' Move to…
   button, now first in To do; if moving the list detached it, focus
   continuity restores it.
5. Variant: if focus had stayed on Fix login's Move to… button, focus is on
   Fix login's Move to… button in Done after the update, even though the
   card's element was recreated in the new column, and it is scrolled into
   view ([focus continuity](#board-focus)). The same holds with
   `moveTransition` set.
6. Variant: had the application rejected after step 3, the board would
   announce the reason and show it on Fix login's card. Focus stays on
   Update docs. Reopening Move to… on Fix login shows the reason in the
   dialog.

### Cancellation and source card removal

- **Cancel.** On Fix login, the user chooses Done and presses Cancel or
  `Escape`. Nothing is requested or announced, and focus is on Fix login's
  Move to… button.
- **Removed while choosing.** The dialog is open on Add CSV export (Triage,
  2 of 2) when the application supplies records without it. The dialog
  closes, the board announces "Add CSV export is no longer shown. Move
  canceled." and focuses Crash on save's Move to… button, the previous card,
  because no card followed it.
- **Removed while pending.** The same removal while a request is
  outstanding closes the dialog and recovers focus the same way, and
  announces nothing yet. The outcome is announced when it arrives: "Add CSV
  export moved. It is no longer shown." for an acceptance, or the reason
  for a rejection. This happens when the move put the card into a column
  the application's filter hides.
- **Read-only while choosing.** The application sets `movable: false` on Add
  CSV export. The dialog closes, the board announces "Add CSV export can no
  longer be moved.", and focuses the card element.

### Suggested placement and move notice

1. In the sprint fixture, on Add CSV export in Backlog, the user chooses
   **Sprint 12**. `suggestPlacement` returns `undefined`, so Position is **End
   of column**.
2. The card is assigned to Maya, who has 10 of 12 hours this sprint, and is
   estimated at 4 hours. `describeMove` returns
   `{ tone: 'warning', message: 'Maya would have 14 of 12 hours this sprint (2 hours over).' }`.
   The notice is shown and announced. Move stays available. Choosing
   **Before Refactor auth** keeps the same notice and does not announce it
   again; the user returns to **End of column**. If the app's capacity store
   changes while the dialog is open (for example Maya's availability drops
   to 10 hours), `describeMove` re-runs and the changed notice is announced.
3. The user presses Move. Request:
   `{ cardId: 'csv', fromColumnId: 'backlog', toColumnId: 's12', placement: { kind: 'end' } }`.
   The application remembers that Fix login followed Add CSV export in
   Backlog. Accepted: Sprint 12 renders Refactor auth, Add CSV export. Focus
   is on Add CSV export's Move to… button in Sprint 12, and the board
   announces "Add CSV export moved to Sprint 12, 2 of 2."
4. Later, on Add CSV export in Sprint 12, the user chooses **Backlog**.
   `suggestPlacement` returns `{ kind: 'before', cardId: 'login' }`, and
   **Before Fix login** is selected. The user can choose another position.
5. If Fix login had already left Backlog when the user chose Backlog, the
   suggestion would be invalid and **End of column** would be selected
   without an announcement. If Fix login leaves Backlog after it was
   selected, the [anchor rule](#board-anchor-rule) applies.
6. The app also offers **Return to backlog** in the card's own menu, which
   calls `openMove('csv', { toColumnId: 'backlog' })`. The dialog opens on
   **Backlog** with **Before Fix login** selected, or **End of column** if
   Fix login is already gone when the action opens. The user confirms with
   Move.

## Test plan

The fixtures above are the shared mounted fixtures for Vue and browser tests.
Browser tests assert real focus with `toBeFocused()` and accessible state.

**Framework-neutral unit tests (internal model).**

- Grouping and 1-based positions by column; duplicate IDs and unknown
  `columnId` handling.
- Position options for the card's own column, another column, an empty
  column and a column holding only the moving card; the current-position
  marker for each.
- "Unchanged" detection for every placement, including `before` the card
  that already follows it and `end` for the last card.
- Suggestion validation and fallback (own column to current position, other
  column to end) for `before` a missing card, the moving card, and a card in
  another column.
- Anchor and column rules against record changes, including an anchor that
  only moves within the column.
- `openMove` initial destinations: a valid column and placement, a missing
  column, a placement naming an absent card (falls back to end), and an
  omitted placement (uses `suggestPlacement`).

**Vue component tests.**

- Rendering of the fixture: sections named by headings, lists, counts,
  `data-*` and `data-board-part` hooks, the default slots, and no Move to… button without
  `requestMove` or on `movable: false`.
- `requestMove` is called once per confirmed, changed choice, and never for
  an unchanged choice, Cancel, `Escape`, an incomplete choice, removal, or a
  card with an outstanding request.
- Synchronous and promise outcomes; a throw, a rejected promise and an
  invalid value become `moveFailed`.
- Rejection while open keeps the dialog in Choosing with the draft; a new
  Move clears the alert. Rejection after close sets `moveError` on the card
  until the next request or removal.
- Out-of-order outcomes: requests for Fix login, then Update docs, closed
  in turn; Update docs is accepted first, then Fix login is rejected. Each
  outcome is announced once with its own card, and outcomes that settle in
  the same tick are combined into one message.
- Fresh records while pending: a reorder of other cards, and a move of the
  pending card by another cause, are rendered and not announced as an
  outcome; the later acceptance announces the card's actual position.
- Acceptance announcement reads positions after the DOM update; the
  development warning fires when an accepted card has not moved.
- Every `messages` member overrides its rendered or announced text.
- `suggestPlacement` is called only as specified. `describeMove` re-runs
  when the choice, `cards`, `columns` or app state it reads changes, including
  when no notice is showing; a notice is announced when it appears or
  changes, not on every run, and not again when it reappears after a
  rejection.
- Acceptance of a card that is not shown announces `movedOutOfView` in both
  orders: the app removes the card one tick before resolving, and in the same
  tick. Removal while pending announces nothing before the outcome.
- Cleared fields: the anchor rule and a removed column re-create the field
  empty with its error; focus moves to the new trigger only when it was in
  that field; the status element does not repeat field errors.
- Position options register the anchor title as `textValue`.
- Exposed methods: `focusCard` on a shown card (Move to… button, or card
  element when not movable) and on an absent card (`false`); `openMove` from
  an app control, with and without `initial`, and its `false` returns (not
  shown, not movable, no `requestMove`, dialog already open); `announce`
  through the root status element and, while the dialog is open, the
  dialog's element.
- Development warnings for a missing name, duplicate IDs, unknown columns and
  `movable: true` without `requestMove`.

**Browser tests (Playwright).**

- Each trace above, by keyboard: Tab to the Move to… button, `Enter` and
  `Space` to open, `GhostSelect` keys to choose, `Enter` on Move, `Escape` in
  Choosing and in Pending. Assert the requested payload, rendered order,
  announcement text and the focused element after each step.
- The same-column and cross-column traces by pointer click and by touch tap
  on a mobile viewport.
- Focus continuity: with focus on Update docs' button, accept a move that
  reorders To do, with and without `moveTransition`; assert `toBeFocused()`.
  With the dialog closed and focus on Fix login's button, accept a late move
  of Fix login from To do to Done, with and without `moveTransition`; focus
  is on Fix login's button in Done. Repeat with focus on a link in Fix
  login's slot content.
- Motion: with `moveTransition`, a same-column reorder applies the move
  class; a second update during the animation ends at the latest order; a
  cross-column move renders the card once, in its new column only, in the
  same update.
- Type-ahead in the Position field on the 300-card column.
- Opening Move to… from an app `GhostDropdownMenu` item through `openMove`,
  then closing, returns focus to the card's Move to… button.
- Themed example: with the dialog open, a computed style of the dialog
  surface and the Move button comes from the theme recipes.
- Recovery after removal: next card, previous card, column section and scroll
  region, with focus in the dialog and on a card.
- Announcements go through the dialog's status element while the dialog is
  open and through the root's element otherwise.
- At a narrow viewport, the named region scrolls horizontally, axe
  `scrollable-region-focusable` passes on a read-only board, and the page
  does not scroll horizontally.
- Axe with the dialog closed, open in Choosing, open in Pending, with a
  rejection alert, with a move notice, and with a late rejection on a card.
- The performance fixture: open the dialog on the 300-card column and
  confirm a move.

**Accessibility and AT.** Screen-reader checks (NVDA with Firefox, VoiceOver
with Safari) of column and card reading, the Move to… name and description,
the dialog, and every announcement in the table, before the manifest leaves
`experimental`. Include a rejection that arrives after the anchor left: the
intended order is the rejection reason (polite status) and then the Position
field error (assertive alert). If a screen reader drops the reason, the
implementation sends the reason first and delays the re-created field's
error until after it.

**Type tests.** `TCard` flows to the `card` slot, `suggestPlacement` and
`describeMove`; `BoardPlacement` and `BoardMoveOutcome` narrow by `kind` and
`status`; `requestMove` accepts a synchronous or promise return; `openMove`
accepts an optional `BoardMoveInitial`; `columns` and `cards` are required.

**SSR tests.** Server markup matches the hydrated client; no dialog, pending
state or announcement renders on the server; hydration does not move focus.

## Documentation plan

- Canonical spec at `docs/components/board-spec.md` and a public guide at
  `docs/components/board.md` with generated API tables.
- Executable examples under `examples/board/`: a headless board with
  same-column, cross-column and empty-column moves and a rejection, and a
  themed triage example. The themed example renders card content with
  themed `GhostCard`, styles the built-in dialog through the theme recipes
  and the board's parts ([Theming](#board-theming)), lays out columns with
  example-owned CSS on theme tokens, and animates same-column reorders with
  `moveTransition` and the motion tokens.
- Guide sections: why the board requests and the app orders, wiring
  `requestMove` to a save, accepted outcomes and record updates, rejection,
  optimistic updates, filtered views, suggested placement and move notices,
  opening Move to… from an app menu with `openMove`, theming the built-in
  dialog, and accessibility notes (Move to… as the path for every input, and
  adding app links that jump between columns with `focusCard` on large
  boards).
- A playground section exercising external reorders, a removed anchor, a
  slow save closed with `Escape`, and out-of-order outcomes.

## Compatibility and release impact

- New additive exports in `@ghostvue/vue`, released as `experimental` with a
  minor Changeset when implemented. This specification changes no existing
  component.
- **Room for later work.** `BoardPlacement` and `BoardMoveOutcome` are unions
  so placements such as **after** or **top**, or an outcome that suggests a
  different placement, can be added. Adding a union member is a type-level
  change for exhaustive consumer `switch` statements; such additions ship
  with a Changeset noting it. Dragging can produce the same
  `BoardMoveRequest`, so it does not require a change to `requestMove`.
- **Package boundary.** All code lives in `@ghostvue/vue`; no new package and
  no new runtime dependency. `@ghostvue/themes` gains nothing in the first
  delivery and is not required. The opt-in recipe stylesheet that follows
  lives in `@ghostvue/themes`
  ([themed recipe amendment](#board-themed-recipe-amendment)).

## Implementation gate {#board-implementation-gate}

Implementation proceeds in one piece of work, waiting for this
specification to be merged on `master` with `specStatus: approved`,
`approval.evidence`, and no blocking `unresolvedQuestions`:

1. **Headless board and themed triage example.** `GhostBoard`, its types,
   the Move to… dialog, outcomes, focus behavior, `moveTransition`, the
   tests in the [test plan](#test-plan), the guide, the headless and themed
   examples, playground coverage, the manifest and a Changeset.

Examples that compose the board with planning data, such as sprint
assignment and the schedule-to-board round trip, follow that work. The
dependent work is tracked outside the public issue queue, so this change adds
no `implementationGates` entry to `.github/release-scope.json`; this section
is the gate record.

## Open architectural questions

**Resolved 2026-12-05.** The maintainer approved each decision below as
written in [PR #790](https://github.com/zprue743/ghostvue/pull/790). The
alternatives stay listed as the record of what was considered.

### Decisions for review {#board-decisions}

1. **B1: `GhostBoard`, headless, one component.** A generic name rather than
   `GhostIssueBoard`, because nothing in the contract is specific to issues.
   Only the component and its types are exported; a `useGhostBoard` escape
   hatch waits for a demonstrated need.
2. **B2: Outcome through a `requestMove` callback.** The callback returns an
   outcome or a promise of one, so the board knows which answer belongs to
   which request even when fresh records arrive while it is pending.
   Alternative: an event plus an app-controlled errors prop, as in DataGrid
   and Gantt. That cannot tell an acceptance from an unrelated update of the
   same card, and cannot keep a dialog pending.
3. **B3: The dialog stays open while pending and can be closed.** Close does
   not cancel the request. One outstanding request per card; reopening shows
   it. Alternative: block closing until the outcome, which traps a user
   behind a slow save.
4. **B4: Native Tab order, no composite widget.** Columns are headed
   sections and cards are lists, so screen-reader users navigate by heading
   and list, and card content may hold the application's own controls.
   Sighted keyboard users reach later columns in linear Tab order; on large
   boards the application can add its own jump links that call `focusCard`,
   and the guide shows how. Alternative: a roving-focus grid with arrow keys
   between cards and columns, which needs an interaction mode for controls
   inside cards, or a built-in skip link per column.
5. **B5: One scroll surface.** The named board region, focusable, scrolls in
   both directions; columns do not scroll individually. Alternative:
   per-column scroll regions, each named and focusable, which adds a Tab
   stop per column.
6. **B6: Two `GhostSelect` fields, Column and Position, in a `GhostDialog`.**
   A field is cleared by re-creating it empty, and Position options
   type-ahead by card title, so no `GhostSelect` change is needed.
   Alternative: radio groups, which do not scale to long columns, or one
   combined list of every column and position.
7. **B7: An unchanged choice closes without a request,** as Gantt's
   unchanged Save does.
8. **B8: Outcomes are announced, requests are not.** The Move button shows
   pending text instead, as Gantt D5.
9. **B9: A late rejection stays on the card** until the next request for it,
   so a user who left the dialog can still find the reason. Alternative:
   announce only, which leaves no visible record.
10. **B10: No themed board recipe in the first delivery.** The themed
    example uses themed card content, styles the built-in dialog through the
    theme recipes, `portalTo` and the board's parts, and animates
    same-column reorders with the move-only `moveTransition` hook.
    Alternative: a `dialog` slot that lets the app render its own themed
    dialog, which is a larger contract. **Narrowed 2026-12-06:** an opt-in
    recipe stylesheet follows the first delivery; see the
    [themed recipe amendment](#board-themed-recipe-amendment).
11. **B11: Apps can open Move to… on a chosen column.** `openMove` takes an
    optional `BoardMoveInitial` for actions such as **Return to backlog**,
    with the suggestion checked when the action opens. The column field
    stays editable and the user still confirms.

## Approval {#approval}

Approved by @zprue743 on 2026-12-05 in
[PR #790](https://github.com/zprue743/ghostvue/pull/790), at the revision that
PR merges, after an independent first review and follow-up whose recommended
changes were all applied. Decisions B1–B11 take the option described in
[Open architectural questions](#open-architectural-questions). This is design
approval of the public API only. It releases the
[implementation gate](#board-implementation-gate) and is not merge approval
of any implementation.

The [pointer drag amendment](#board-pointer-drag-amendment) was approved by
@zprue743 on 2026-12-13, after an independent first
review and follow-up whose recommended changes were all applied. The
revision merged in [PR #840](https://github.com/zprue743/ghostvue/pull/840),
and the approval is recorded in
[PR #854](https://github.com/zprue743/ghostvue/pull/854). Decisions
PD1–PD10 take the option described in
[Decisions for review](#board-drag-decisions). This is design approval only.
It releases the [drag implementation gate](#board-drag-implementation-gate)
and is not merge approval of any implementation.

## Themed recipe stylesheet amendment (approved) {#board-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-06; target 0.6.0.** The maintainer chose
> an opt-in recipe stylesheet in `@ghostvue/themes` for each headless
> composite (Gantt, board and query builder) rather than themed wrapper
> components, in the order Gantt, board, query builder. This narrows
> [B10](#board-decisions) and the matching [non-goal](#non-goals): there is
> still no themed `GhostBoard` component, but there is a themed recipe for
> the headless one. Nothing in the approved public API above changes.

App builders on 0.5.0 reported copying about 130 lines of consumer CSS from
the guide into every themed app that uses the board. The recipe replaces
that copy.

### Contract {#board-recipe-contract}

- **File.** Source `packages/themes/src/ghost-board.css`, published as
  `@ghostvue/themes/recipes/board.css`. It is opt-in: it is not concatenated
  into `default.css` and the all-in `@ghostvue/themes` import does not load
  it, so apps that already style the board see no change until they import
  it. It needs a palette and `base.css`, as every recipe does.
- **Opt-in build path.** `copy-css.mjs` already publishes every
  `src/ghost-*.css` file to `dist/recipes/`. The Gantt recipe, which ships
  first, introduces the opt-in list: an opt-in recipe stays out of
  `themesCssImports` in `packages/vue/registry/primitives.registry.json`
  (which composes `default.css`) and is listed where
  `themes-css-imports.test.ts` excludes it from its every-recipe check. The
  board recipe adds one entry.
- **No new API.** No component, export, prop, slot, part or attribute is
  added. The recipe styles only the documented
  [styling hooks](#rendering-and-customization), including the
  `data-board-part` hooks on reused components, so internal wrapper nesting
  stays private.
- **Scope.** As in the other recipes, every selector on the board itself
  starts at a theme scope (`.ghost-theme` or `.ghost-themed-scope`) followed
  by the root marker `[data-ghost-board]` that the root already renders; this
  amendment makes it a documented, stable hook. Outside a theme scope the
  recipe does nothing. The Move to… dialog portals out of the root, so its
  rules start at the theme scope followed by `[data-board-part='dialog']`,
  and apply only under the host or `portalTo` conditions in
  [Theming the built-in dialog](#board-theming).
- **Cascade.** Every rule sits in the `ghostvue-theme` layer and every
  complete selector is wrapped in `:where()`, as in the other recipes, so any
  consumer rule wins and an app's existing board CSS keeps working when it
  adds the import.
- **Tokens.** Colors read semantic tokens only, so color modes and every
  `defineTheme` palette apply without mode branches. Sizes read `space.*`,
  `radius.*` and `control.size.*`, so `data-ghost-density` changes column
  gaps and card spacing. Logical properties make `dir="rtl"` mirror. Under
  `forced-colors: active`, pending, failed and focused cards stay
  distinguishable without relying on fill color.
- **Layout.** The recipe gives the `region` and `column` parts a default
  horizontally scrolling column layout with a token gap and a minimum column
  width an app can override through a custom property the recipe documents.
  Column headings stay sticky inside the scroll region. The page never
  scrolls horizontally; at 390 CSS pixels the region scrolls inside itself.
  An app that wants another layout overrides the two parts, as it does today.
- **Card content stays the app's.** The recipe styles the `card` frame
  (surface, border, focus-visible ring, `data-pending`, `data-move-error`,
  `data-movable`) and the `move-button` and `move-status` parts, never the
  slot content. Apps keep rendering themed components such as `GhostCard`
  inside it.
- **Built-in controls.** The Move to… button and the dialog's selects,
  fields, alerts and buttons are themed by the standalone recipe classes
  those controls carry (separate prerequisite work), so `board.css` only adds
  what the board itself owns: the confirm and cancel button variants and the
  notice tone through the `data-board-part` hooks. It sets those only through
  input custom properties that the button and inline alert recipes read with
  a fallback and never declare, so the order in which an app imports
  `board.css`, `button.css` and `inline-alert.css` does not matter. No such
  inputs exist today (the private `--_ghost-button-*` and
  `--_ghost-inline-alert-*` properties are declared by those recipes on the
  same element), so the board recipe's build adds them to the two control
  recipes.
  (Updated 2026-12-24, additive: `board.css` also paints each card's
  `move-button` as a neutral outline button, with a transparent fill, the
  `action.neutral.border` border and `action.neutral.bg` text, through the
  same zero-specificity button inputs, so per-card controls never outweigh
  the page's primary action while Confirm stays solid and a consumer rule
  still wins.)
- **Motion.** The recipe does not animate moves. Same-column reorders stay
  with the move-only `moveTransition` hook ([Motion](#board-motion)), so
  apps keep control of it.

### Evidence {#board-recipe-evidence}

- Visual reference tests of the triage fixture with the recipe at each
  density, in light and dark, at 1280 and 390 CSS pixels, in `dir="rtl"` and
  under forced colors, with a pending card, a failed move, an empty column
  and the open Move to… dialog.
- An axe scan of the themed board and the open dialog.
- A test that a consumer rule with a single class selector overrides a
  recipe declaration.
- A bundle budget entry for `recipes/board.css`, and a minor Changeset for
  `@ghostvue/themes`.
- Docs: the guide leads its styling section with the import, the themed
  triage example uses the recipe instead of its own CSS, and the consumer CSS
  stays documented as the path for apps that do not use `@ghostvue/themes`.
  The guide's [Not in this release](/components/board#not-yet) line changes
  when the recipe ships.

## Pointer drag amendment (approved) {#board-pointer-drag-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-13** in
> [PR #854](https://github.com/zprue743/ghostvue/pull/854), accepting the decisions
> [PD1–PD10](#board-drag-decisions) as written; see [Approval](#approval).
> This amendment adds direct pointer and touch dragging of cards to
> `GhostBoard`, beside the **Move to…** dialog. Approval removed the Direct
> dragging non-goal and updated [Performance](#performance),
> [Composition](#composition) and the [state model](#state-model) to match.
> The [implementation gate](#board-drag-implementation-gate) records the
> order of the dependent work; approval does not assign an implementation
> release.

People expect to drag cards on a board. Dragging is a faster path for
pointer and touch users. It ends in the same [`requestMove`](#board-move-request)
call and outcome handling as **Move to…**. **Move to…** stays the keyboard
and assistive-technology path, and the path for anyone who cannot press,
hold or drag precisely. Nothing about it changes: its button, dialog, focus
rules and announcements stay as specified above. Dragging follows the
[Gantt gestures](/specs/gantt#gantt-gestures) and
[Scheduler dragging](/specs/scheduler#scheduler-dragging) contracts wherever
the board has the same problem, and says where and why it differs.

### Public API additions {#board-drag-api}

| Addition                     | Kind                       | Contract                                                                                                                                                                                                                      |
| ---------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pointerDrag`                | Prop, `boolean`            | Default `true` (release condition in [gate step 3](#board-drag-implementation-gate)). `false` removes every drag target, behavioral inline style and drag listener; **Move to…** is unchanged ([PD1](#board-drag-decisions)). |
| `data-dragging`              | Attribute on root and card | Present on the root and on the dragged card while a drag is active.                                                                                                                                                           |
| `--ghost-board-drag-x`, `-y` | Custom properties on card  | Set on the dragged card while active. See [Drag preview](#board-drag-preview).                                                                                                                                                |
| `data-drop-target`           | Attribute on column        | The column of the current changed drop target.                                                                                                                                                                                |
| `data-drop-before`           | Attribute on card          | The card the dragged card would be placed before.                                                                                                                                                                             |
| `data-drop-end`              | Attribute on column        | The current changed drop target is the end of this column, including an empty column.                                                                                                                                         |
| `data-drop-notice`           | Attribute on card, column  | `info` or `warning`: the tone of the [move notice](#board-move-notice) for the current target, on the dragged card and the target column.                                                                                     |

No type, slot, slot prop, event, exposed method or `BoardMessages` member is
added. Every drop is an ordinary `BoardMoveRequest`, and every mid-drag
announcement reuses an existing message. No `data-part` is added: drop
indicators are attributes on the existing `column` and `card` parts, so the
`<ol>` keeps only card `<li>` children and its list count stays the card
count ([PD6](#board-drag-decisions)). A later change to the
[themed recipe](#board-themed-recipe-amendment) can style every attribute
and custom property above.

### Drag targets {#board-drag-targets}

- **Which cards.** A card is a drag target when `pointerDrag` is `true`,
  `requestMove` is bound, the card is movable, it has no outstanding
  request, and no Move to… dialog is open. A card with a late rejection
  (`data-move-error`) can be dragged; its next request clears the reason, as
  it does from the dialog.
- **Where on the card.** The whole card surface is the target, except a
  press that starts on an interactive element inside the card: the Move to…
  button, or a link, button, form control, `summary`, `[contenteditable]`
  element, or element with a `tabindex` inside slot content. Such a press
  never starts a drag and keeps its default behavior
  ([PD2](#board-drag-decisions)). A press whose `pointerdown` slot content
  stopped or default-prevented never starts a drag either, so an app can
  keep a custom non-focusable widget, or text it wants selectable, out of
  the drag target. The guide documents `@pointerdown.stop` with
  `user-select: text` for that.
- **Pointer (mouse, pen).** A primary-button press on a target becomes
  active after 4 CSS pixels of movement in any direction (Euclidean
  distance). A mouse or pen press is default-prevented, so it starts no text
  selection, native drag or focus change. Less movement is a click, which
  focuses the card element, as the browser does today when a card is
  clicked.
- **Touch.** Press and hold anywhere on the target for 500 ms with less than
  8 CSS pixels of movement to activate. Movement of 8 pixels or more before
  activation abandons the hold, and the browser scrolls normally. Movable
  cards carry behavioral inline styles, as Gantt bars do: `touch-action:
pan-x pan-y`, `user-select: none` and `-webkit-touch-callout: none`. A
  long press opens no callout or context menu. `-webkit-touch-callout`
  inherits, so links inside a movable card open no callout either. Each
  movable card has a
  non-passive `touchmove` listener, as each Gantt bar does, because a
  blocking listener added after a touch starts cannot stop scrolling in
  every browser; it prevents scrolling only while a drag is active.
- **One drag at a time.** A new press while a press is pending replaces
  it, as in Gantt and Scheduler, so a lost `pointerup` never leaves the
  next press dead. A press on another card while a drag is active is
  ignored. A second touch point cancels the drag.

### Drop target {#board-drop-target}

The board resolves the drop target from the pointer position and the
rendered layout, in the board's own terms: a column and a
[`BoardPlacement`](#board-types).

- **Outside the board.** When the pointer is outside the scroll region's
  visible box (its padding box clipped to the viewport), there is no target.
- **Column.** Among the columns whose horizontal extent contains the
  pointer, the one whose vertical extent contains it, or else the one
  nearest vertically. When no column's horizontal extent contains the
  pointer (in a gap, or beyond the first or last column), the column nearest
  horizontally. This covers side-by-side columns and a stacked narrow
  layout. Hidden columns (no rendered box) are never targets.
- **Placement.** **Before** the first card in that column, other than the
  dragged card, whose vertical midpoint is below the pointer; otherwise
  **end of column**. An empty column, or a column holding only the dragged
  card, offers only the end. Boxes are read as rendered, including a
  running [move animation](#board-motion). Each column is expected to stack
  its cards in the block direction, as every documented layout does. The
  rule is "the first card in current record order", not "the first box
  found": while a reorder animation runs in the column, rendered midpoints
  need not be sorted in record order, so placement scans the column's cards
  in record order instead of searching their boxes.
- **Unchanged target.** A target equal to the card's current position, by
  the same rule as an unchanged **Move** ([B7](#board-decisions)), is no
  target: no indicator is shown and release requests nothing.
- **Live records.** The target is resolved again on every pointer frame,
  after every DOM update while the drag is active, and when the region, the
  document or any ancestor scroll container scrolls (by auto-scroll, a
  wheel, or the application). Records that changed but have not rendered
  yet are checked again at release ([Release](#board-drag-release)), so a
  release never names a card that has left the column, and the anchor rule
  of the dialog is not needed during a drag.
- **Direction.** Targets come from rendered boxes, so `dir="rtl"` and any
  column order need no special case.

### Drag preview and indicators {#board-drag-preview}

- **The card stays in its list.** The board never reorders records or DOM
  during a drag. The dragged card stays in its column and position, keeps
  its list semantics and focusable descendants, and gets `data-dragging`.
  The root gets `data-dragging` too, so a stylesheet can set a cursor or
  suppress selection for the whole board.
- **Following the pointer.** `--ghost-board-drag-x` and
  `--ghost-board-drag-y` on the dragged card hold, in CSS pixels, the offset
  that keeps the point of the card where it was pressed under the pointer,
  whatever scrolled since activation: the region, the document or an
  ancestor scroll container. The board sets no `transform` or `translate`
  itself; a consumer or recipe rule such as
  `translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y)` moves
  it. Without consumer or recipe CSS for these hooks a drag works the same
  but shows nothing; the guide gives the minimal rules, and the
  [implementation gate](#board-drag-implementation-gate) ties the default
  to the recipe styling them.
- **Indicators.** For a changed target, the target column gets
  `data-drop-target`, and either the anchor card gets `data-drop-before` or
  the column gets `data-drop-end`. Exactly one column and at most one card
  carry these attributes at a time, and none when there is no target. A
  stylesheet draws the insertion line with pseudo-elements that take no
  layout space, so showing an indicator never moves the cards it is
  measured against.
- **Move notice during a drag.** While a changed target is shown,
  `describeMove` is evaluated for it under the same rules as in the dialog
  ([Move notice](#board-move-notice)): reactive, synchronous, never
  blocking. Its message is shown in the dragged card's `move-status` part,
  in place of any late rejection text for the duration of the drag, and its
  tone is on the card and on the target column as `data-drop-notice`, so
  the tone stays visible when auto-scroll takes the source card out of
  view. A late rejection's `data-move-error` and `moveError` slot prop are
  unchanged during the drag; `data-drop-notice` takes precedence for
  styling `move-status` while it is present. The card's Move to… button
  description follows `move-status`, as it does today. A notice is not
  announced while the pointer moves between targets
  ([PD5](#board-drag-decisions)).
- **After release** every drag attribute and custom property is removed in
  the same update. The card shows its authoritative position until the
  application supplies new records; the board never shows a proposal as if
  it were accepted, as in Gantt and Scheduler. An application that wants
  the card to stay where it was dropped while saving applies the move
  optimistically in its records ([Move request](#board-move-request)).

### Edge auto-scroll {#board-drag-auto-scroll}

The board has one scroll surface that scrolls in both directions
([B5](#board-decisions)), so auto-scroll works on both axes.

- While a drag is active and the pointer is within 32 CSS pixels of an edge
  of the region's visible box, the region scrolls toward that edge on
  animation frames, faster closer to the edge (up to 16 CSS pixels per
  frame), each axis independently. Near a corner, both axes scroll.
- The visible box is the region's padding box clipped to the viewport, read
  on every frame, because a board region can be taller than the viewport and
  the page can scroll during a drag. The board supplies this box to
  the [shared session](#board-drag-session) through `readZone()`, which the
  session calls each frame; the session never measures layout.
- **Past the edge.** The scroll step runs at full speed when the pointer is
  past the zone's edge. While the pointer is outside the visible box there
  is no drop target ([Drop target](#board-drop-target)), so the region
  keeps scrolling toward that side with no indicator, and a release there
  requests nothing. Moving back inside shows the target again.
- The target updates as new columns and cards come into view. Scrolling
  stops when the pointer leaves the edge zone, at the region's scroll limit
  on that axis, on release and on cancellation. It never scrolls the page
  or an ancestor and never hands off to page scrolling. Page and ancestor
  scrolling by other means (a wheel, a second input, the application) is
  followed by the board itself, not by the shared session
  ([Environment](#board-drag-environment)).
- A board whose region does not scroll vertically, because the application
  lets it grow with the page, gets horizontal auto-scroll only. This is the
  default layout of the [themed recipe](#board-themed-recipe-amendment) and
  of the guide unless the region gets a block size. In it, a touch user
  cannot reach a target below the fold during a drag, because touch
  scrolling is blocked while a drag is active and the page never
  auto-scrolls; **Move to…** is the path to such a target. The guide says
  so and shows how to give the region a block size so both axes work.

### Release and outcome {#board-drag-release}

- **Re-check at release.** Before requesting, the board waits for the
  pending Vue update to reach its props (one `nextTick`), then applies the
  rules of [Cancellation and changes during a drag](#board-drag-cancel) to
  the current `columns` and `cards`, so a replaced array is seen as well as
  an in-place mutation, even if no update has rendered since they changed (for example, when the application changes records in its own
  `pointerup` handler or a socket callback in the same task). A card whose
  column changed by another cause, that is no longer rendered, or that
  became not movable cancels as that section says, with its announcement,
  and requests nothing. If the resolved target column is gone, or the
  resolved anchor is no longer in it in the current records, the release
  requests nothing and announces nothing.
- **Request.** Otherwise, on release over a changed target, the board
  removes the preview and calls `requestMove` once with a
  `BoardMoveRequest` built from the current records: `fromColumnId` is the
  card's column at release, and `placement` is the resolved placement, so
  `before` never names the moving card and names a card that is in
  `toColumnId` at that moment. The request and outcome rules of
  [Move request](#board-move-request) apply unchanged.
- **The click after a drag.** The `click` the browser dispatches with the
  release of an active drag, whether it requests, requests nothing or
  follows a cancellation, is stopped in the capture phase and
  default-prevented, so slot content and links in the card do not
  activate. A press that never activated produces an ordinary click.
- **No request.** Release with no target, over an unchanged target, or
  after cancellation calls nothing and announces nothing.
- **State.** The card enters **Outstanding (closed)** from the
  [state model](#state-model): it shows `messages.pending` and
  `data-pending`, and it has no drag target until the outcome. No dialog
  opens.
- **Notice at release.** If the release target had a move notice, its
  message is announced politely once, after the request is made. This is
  the only announcement tied to a request, and it exists because a drop
  has no confirmation step in which the notice could be read. The notice
  never blocks the request; an application that does not allow the move
  rejects it ([PD4](#board-drag-decisions), [PD5](#board-drag-decisions)).
  A notice and an outcome that settles before the notice has been rendered
  in the status element (an in-memory application can settle in the same
  or the next tick) are announced as one status message, notice first, so
  neither replaces the other unheard.
- **Acceptance.** As an acceptance after the dialog closed
  ([Rejection and acceptance](#board-outcomes)): `moved`, or
  `movedOutOfView` when the card is not shown. Focus follows the card by
  [focus continuity](#board-focus).
- **Rejection.** As a rejection after the dialog closed: the reason is
  announced once and shown on the card in `move-status` (`moveError`,
  `data-move-error`) until its next request ([B9](#board-decisions)). The
  card shows the application's order, including a reverted optimistic move.
  While the card is still movable it can be dragged again or moved with
  Move to…, which shows the reason in its error alert. Focus never moves.

### Cancellation and changes during a drag {#board-drag-cancel}

- **Cancellation and interruption.** `Escape`, `pointercancel`, lost pointer
  capture on the region, window blur, the page becoming hidden, a second
  touch point, `pointerDrag` becoming `false`, or unmount discards the
  preview and indicators, stops auto-scroll, releases listeners, and calls
  nothing. `Escape` is default-prevented only while a drag is active, so an
  enclosing dialog stays open. None of these is announced; the card
  visibly returns.
- **`openMove` during a drag.** When the call opens the dialog (it returns
  `true`), the drag is canceled silently first, then the dialog opens as
  specified for [`openMove`](#board-suggested-placement); the dialog
  opening is the feedback. When it returns `false` the drag continues. `Enter` or `Space`
  on the dragged card's focused Move to… button during a drag
  ([PD7](#board-drag-decisions)) follows the same rule. The browser `click`
  after a cancelled drag is suppressed as at
  [release](#board-drag-release).
- **Source data changes.** On every `columns` or `cards` update the dragged
  card is looked up by ID. Only an active drag is announced; a pending press
  that is abandoned has shown nothing.
  - Its column changed by another cause: cancel, and announce
    `movedElsewhere` and `moveCanceled` ("Fix login is now in Done, 1 of 3.
    Move canceled.").
  - Only its index within its column, its title, or other cards and columns
    changed: the drag continues on the same ID and the target is resolved
    again.
  - It is no longer rendered in the board: it left `cards`, or its
    `columnId` now names no column in `columns` (the board does not render
    such a card, even though it is still in `cards`). Cancel, announce
    `noLongerShown` and `moveCanceled`, and recover focus as in
    [Focus behavior](#board-focus), which focuses the scroll region when the
    source column itself is gone.
  - It became not movable, or `requestMove` was unbound: cancel, announce
    `noLongerMovable`, and focus the card element if focus was on its Move
    to… button.
  - The target column or anchor card changed or left: not a cancellation;
    the target is resolved again.

### Focus and keyboard {#board-drag-focus}

- **Activation** moves focus to the dragged card's Move to… button without
  scrolling, as Gantt and Scheduler focus the dragged row. A drag is a
  deliberate move into the board, and after an accepted drop
  [focus continuity](#board-focus) keeps focus on that card's button in its
  new column, so a keyboard user can continue from there.
- **During a drag** focus does not move. `Escape` cancels; the board
  handles no other key, and the focused Move to… button's own activation
  follows the [`openMove` rule](#board-drag-cancel). The board adds no key, so the [keyboard table](#board-keyboard)
  is unchanged: there is no keyboard drag mode, and **Move to…** is the
  keyboard path ([PD8](#board-drag-decisions)).
- **After release or cancellation** focus stays on the Move to… button,
  subject to focus continuity and recovery after removal.

### Announcements during a drag {#board-drag-announcements}

| Event                                                              | Announcement (polite)                                                         |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Drag activates, target changes, notice shown while dragging        | none; the preview and indicators are visible, and **Move to…** is the AT path |
| `Escape`, interruption, `openMove`, release with no changed target | none; the card visibly returns                                                |
| Release with a changed target                                      | none for the request ([B8](#board-decisions)), except the notice below        |
| Release target had a move notice                                   | The notice message, once, after the request is made.                          |
| Outcome of a dropped move                                          | As for any outstanding request: `moved`, `movedOutOfView`, or the reason.     |
| Dragged card's column changed by another cause                     | `movedElsewhere` + `moveCanceled`.                                            |
| Dragged card no longer rendered (left `cards`, or its column left) | `noLongerShown` + `moveCanceled`.                                             |
| Dragged card became read-only or `requestMove` was unbound         | `noLongerMovable`.                                                            |

Announcements go through the root's status element, since no dialog is
open during a drag.

### Shared pointer session {#board-drag-session}

Gantt and Scheduler each own a private pointer session:
`packages/vue/src/gantt-pointer-session.ts` (from the Gantt gestures) and
`packages/vue/src/scheduler-pointer-session.ts` (from
[#824](https://github.com/zprue743/ghostvue/pull/824)). Both own the same
mechanics: a pending phase with a 4 px pointer threshold and a 500 ms, 8 px
touch hold; pointer capture on the host's scroll surface; `Escape`, lost
capture, blur, hidden page and second-touch cancellation; a non-passive
`touchmove` block after activation; per-frame coalescing; 32 px edge
auto-scroll at up to 16 px per frame; and listener cleanup on every exit
path. They differ in:

| Aspect                | Gantt session                                    | Scheduler session                             | Board needs                                                                                    |
| --------------------- | ------------------------------------------------ | --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Axis and threshold    | Horizontal only                                  | Vertical only                                 | Both, threshold by Euclidean distance                                                          |
| What it reports       | Snapped whole days (imports `snapDayOffset`)     | Raw vertical pixels; the controller snaps     | Raw pointer position and scroll delta on both axes                                             |
| Edge zone             | Inline edges minus sticky task cells, read once  | Top and bottom edges, read once               | All four edges, clipped to the viewport, supplied by the board through `readZone()` each frame |
| Scroll by other means | Not followed until the next pointer move         | Followed through a `scroll` listener          | Region scroll followed by the session; page and ancestor scroll by the board's own listener    |
| Lost capture          | Any `lostpointercapture` for the pointer cancels | Only the container's own capture loss cancels | The container's own, as in Scheduler                                                           |

Three options were considered. Sizes are gzip bytes from the same
`bundleFixture` measurement that `pnpm size` uses, on a production build of
`master` at the time of writing. The `GhostBoard` fixture measured 30.11 kB
against its 33.10 kB budget, and the full `@ghostvue/vue` entry 186.09 kB
against 200.70 kB.

| Option                               | Session cost on `GhostBoard`                                                  | Full `@ghostvue/vue` entry                                                    | Gantt and Scheduler                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Reuse one session unchanged          | Not viable: each is single-axis in threshold, auto-scroll and output.         | —                                                                             | —                                                                   |
| **Generalize** both into one session | +1.14 kB (measured with a two-axis prototype, 1.31 kB standalone)             | One session instead of two: about −0.6 kB (both today: 1.93 kB together)      | Code moves; per-component fixtures within about ±0.2 kB (estimated) |
| Add a board-only copy                | About +1.0 to +1.1 kB (measured: Scheduler's copy +0.96 kB, Gantt's +1.10 kB) | Three copies: 2.66 kB together (measured), about 1.35 kB more than one shared | Unchanged                                                           |

**Proposed: build on the shared session** ([PD9](#board-drag-decisions)).
One private module, `packages/vue/src/pointer-drag-session.ts`, replaces
the two copies. It is specified and implemented as separate work, as
the [recommendation](/plans/planning-move-resize#recommendation) of the
planning move and resize exploration says: the extraction moves Gantt and Scheduler onto it and has value
without the board. This amendment does not define the session's options or
results, does not perform the extraction, and its approval does not
approve it; it is the second of that recommendation's extraction triggers.
The board relies on the session for: a press on both axes with a Euclidean
threshold, the 500 ms, 8 px touch hold, pointer capture on the region,
per-frame coalescing, raw pointer positions and region scroll deltas, the
cancellation list, and the 32 px, up to 16 px per frame auto-scroll step on
both axes. The board owns everything else: which cards and presses are
targets, target resolution, the preview offset, indicators, the notice, the
record rules, the click after a drag, the auto-scroll zone (supplied
through `readZone()`, narrowing N1 of the exploration) and following page
and ancestor scroll (narrowing N2). Neither narrowing adds board-only code
to the session, so the `GhostGantt` and `GhostScheduler` fixtures do not
grow for the board; `GhostScheduler` is near its budget.

**Board drag code.** Target resolution, indicators, the preview offset, the
notice, the zone, page-scroll following and the mid-drag record rules add
an estimated 1.5 to 2.5 kB gzip, plus the session's own size on
`GhostBoard` (measured as +1.14 kB with a two-axis prototype before N1 and
N2; re-measured against the landed session). With both, the `GhostBoard`
fixture is expected at about 32.8 to 33.8 kB, which can exceed its
33.10 kB budget. The board PR changes no byte of the shared session, and
`GhostGantt` and `GhostScheduler` fixture sizes are unchanged by it. The
implementation PR runs `pnpm size:write` only if the measured size exceeds
the budget, and justifies the new budget in review. The full entry stays
well within its budget.

### Environment, performance and composition {#board-drag-environment}

- **SSR.** Server markup gains only the behavioral inline styles on movable
  cards, which depend on props alone. No drag state, attribute or listener
  exists on the server, and hydration starts no drag.
- **Listeners.** A delegated `pointerdown` and `contextmenu` listener on the
  region, and the per-card non-passive `touchmove` listener above. Session
  listeners exist only from a press until its end. There are still no
  resize listeners. The session's `scroll` listener on the region and one
  board-owned capturing `scroll` listener on the window (which also hears
  ancestor scroll containers) exist only while a drag is active, and are
  removed on release, every cancellation and unmount. Page-scroll following
  is not a session option that Gantt or Scheduler turn on.
- **Cost per frame.** O(columns) box reads to find the column, a binary
  search over card boxes in that column when its layout is monotonic, and a
  linear scan in record order while a `moveTransition` reorder is running in
  it (rendered midpoints can then be out of order), one box read for the
  edge zone,
  and attribute changes on at most two old and two new elements.
  `describeMove` runs only when the target changes or the state it reads
  changes. Pointer moves are coalesced per animation frame.
- **Motion.** Dragging is direct manipulation, not animation, so
  `prefers-reduced-motion` does not disable it. `moveTransition` applies to
  the reorder an accepted drop produces, as it does for **Move to…**.
- **Composition.** The board keeps its own outcome model; Gantt and
  Scheduler keep theirs. Only the private pointer session is shared, and
  the board uses it as the extraction defines it.

### Traces {#board-drag-traces}

These use the [worked fixture](#board-fixture).

1. **Cross-column drop.** The user presses Fix login with a mouse and moves
   right. After 4 pixels the drag activates, focus moves to Fix login's
   Move to… button, and the card and root get `data-dragging`. Over In
   progress, above the midpoint of Upgrade Vue, In progress gets
   `data-drop-target` and Upgrade Vue `data-drop-before`. On release:
   `{ cardId: 'login', fromColumnId: 'todo', toColumnId: 'doing', placement: { kind: 'before', cardId: 'vue' } }`.
   Fix login shows "Moving to In progress…". Accepted: the board announces
   "Fix login moved to In progress, 1 of 2." and focus is on Fix login's
   Move to… button in In progress.
2. **Same-column and unchanged.** Dragging Refactor auth above Fix login's
   midpoint requests
   `{ cardId: 'auth', fromColumnId: 'todo', toColumnId: 'todo', placement: { kind: 'before', cardId: 'login' } }`.
   Dragging it only below Update docs' midpoint is its current position: no
   indicator, and release requests nothing.
3. **Empty column by touch.** The user holds Upgrade Vue for 500 ms, drags
   to Done, and lifts. Done gets `data-drop-target` and `data-drop-end`
   while over it. Request:
   `{ cardId: 'vue', fromColumnId: 'doing', toColumnId: 'done', placement: { kind: 'end' } }`.
   A quick swipe on the same card instead scrolls the region.
4. **Rejected drop.** Crash on save dropped at the end of Done is rejected
   with "Crash on save needs a fix version before it can be done." The
   reason is announced, Crash on save stays first in Triage with the reason
   in its move status, and focus stays on its Move to… button.
5. **Notice.** In the sprint fixture, Add CSV export dragged over Sprint 12
   shows "Maya would have 14 of 12 hours this sprint (2 hours over)." in its
   move status with `data-drop-notice="warning"`, without an announcement.
   Released there, the request is made, then the notice is announced once;
   the outcome is announced when it arrives.
6. **Escape and external change.** During a drag of Update docs, `Escape`
   cancels silently and nothing is requested. In a second drag, a
   teammate's change moves Update docs to Done: the drag is canceled and the
   board announces "Update docs is now in Done, 1 of 1. Move canceled."

### Test plan {#board-drag-test-plan}

**Shared session.** The session's unit suite, run per axis, and the Gantt
and Scheduler regression evidence belong to the extraction, not to this
amendment.

**Board model (unit).** Target resolution from given boxes: side-by-side
and stacked columns, gaps and outer edges, outside the region, a hidden
column, before and end placements, the dragged card skipped, an empty
column, a column holding only the dragged card, unchanged detection for
every placement, and RTL box order. The zone function returns the region's
padding box clipped to the viewport, and reflects a page scroll or a region
resize during a drag.

**Vue component tests.**

- Drag targets: no target without `requestMove`, on `movable: false`, on a
  card with an outstanding request, while the dialog is open, or with
  `pointerDrag: false`; no drag from the Move to… button, a link, a button,
  an input or a `tabindex` element in slot content; behavioral inline
  styles only on movable cards.
- `requestMove` is called once per release over a changed target, with the
  request built from records current at release, and never for no target,
  an unchanged target, or any cancellation.
- Re-check at release: the application changes the card's column, removes
  the anchor from the target column, or removes the target column in its
  own `pointerup` handler before any update renders, both by an in-place
  mutation and by a replaced `cards` array; release cancels with the
  matching announcement, or requests nothing.
- The click after an active drag (requested, no target, or cancelled) does
  not reach a `click` handler in slot content; a press without activation
  does.
- A press on slot content that stops or default-prevents `pointerdown`
  starts no drag.
- A stale pending press is replaced by a new press.
- The window `scroll` listener exists only while a drag is active.
- Indicator attributes: exactly one target column and at most one anchor or
  end marker; all drag attributes and custom properties removed in the
  release update.
- Records changing mid-drag: each case in
  [Cancellation and changes during a drag](#board-drag-cancel), with its
  announcement and focus result; the target re-resolved when the anchor
  leaves.
- Move notice: shown in `move-status` with `data-drop-notice` on the card
  and target column, `data-move-error` unchanged, not announced while
  moving, announced once after the request at release; with a synchronous
  outcome, the notice and the outcome are one status message, notice
  first.
- Outcomes after a drop follow the Outstanding (closed) rules, including
  out-of-order outcomes for two dropped cards.
- `openMove` during a drag cancels it silently and opens the dialog when it
  returns `true`, and leaves the drag running when it returns `false`.

**Browser tests (Playwright).** Assert real focus with `toBeFocused()`, the
request payload, rendered order and announcement text.

- Each trace above by mouse; traces 1, 2 and 3 by touch on a mobile viewport,
  including that a swipe before the hold scrolls the region and no drag
  starts, and that a long press opens no context menu.
- Edge auto-scroll horizontally and vertically on a constrained region, and
  at a corner: the region's scroll offsets change, the target follows new
  columns, the page's scroll offset does not change, and scrolling stops at
  each limit and on release. With the pointer past an edge and outside the
  region, the region keeps scrolling, no indicator shows and release
  requests nothing.
- A page scroll and an ancestor scroll container's scroll with the pointer
  stationary: the target is resolved again and `--ghost-board-drag-x/-y`
  keep the pressed point under the pointer.
- A card whose slot content has a `click` handler: dragging and dropping it
  does not run the handler.
- A drag in `dir="rtl"`, and with `moveTransition` set.
- Removing the dragged card's source column from `columns` mid-drag, with
  the card kept in `cards`: the drag cancels, `noLongerShown` and
  `moveCanceled` are announced, focus moves to the scroll region if it was
  on the card, and release requests nothing.
- A drop while destination cards are crossing during a `moveTransition`
  reorder of that column: placement is before the first card in record
  order whose rendered midpoint is below the pointer, the same result as
  the linear rule, not whatever card a binary search lands on.
- A click on a card without movement focuses the card element; text in a
  link inside a card still activates the link.
- Axe with a drag active (indicators shown) and after a rejected drop.
- Performance fixture: drag a card into the 300-card column and release
  before a card in the middle; one request.

**Accessibility and AT.** With NVDA and Firefox and VoiceOver and Safari,
confirm that a pointer drag produces only the announcements in the table
above, that the Move to… button's description during a drag reads the
notice without being announced, that a notice and a fast outcome are both
heard after a drop, and that **Move to…** behaves as before.

**SSR tests.** Server markup with and without `pointerDrag` matches the
hydrated client; no drag attribute renders on the server.

**Bundle.** `pnpm size` on the board PR records `GhostBoard` and shows
`GhostGantt` and `GhostScheduler` unchanged.

### Implementation gate {#board-drag-implementation-gate}

Implementation waits for this amendment to be merged on `master` with its
approval recorded in `approval.evidence` and its `unresolvedQuestions`
entry removed, and for the shared pointer session to be on `master` with
Gantt and Scheduler running on it. That session is separate work with its
own specification, the approved
[shared pointer drag session note](/plans/pointer-drag-session), whose
[section 7](/plans/pointer-drag-session#board) maps each need above to its
contract. Then, in order:

1. **Build on the extracted shared session.** Board drag code starts only
   once `packages/vue/src/pointer-drag-session.ts` is on `master`. If it
   has not landed when the board work is otherwise ready, the board work
   waits. It does not add a board-only copy, fork either existing session,
   or perform the extraction itself. If the landed session lacks something
   this amendment relies on, the gap is closed in the session's own
   specification first. If the extraction is declined, PD9 returns to the
   maintainer before any board drag code is written.
2. **Board pointer drag.** `pointerDrag`, the drag targets, drop target,
   preview, indicators, auto-scroll, release, cancellation and announcement
   rules above, on the shared session; the board supplies `readZone()` and
   owns the page-scroll listener. With the tests above. The guide drops
   dragging from **Not in this release**, documents the hooks, the
   `translate` rule, the minimal CSS, the slot opt-out and the region block
   size, and the headless and themed examples style the indicators with
   example-owned CSS. Manifest updates and a minor Changeset for
   `@ghostvue/vue` that names the `pointerDrag` opt-out and the minimal CSS.
3. **Default and recipe ship together.** Step 2 is not released with
   `pointerDrag` defaulting to `true` until
   `@ghostvue/themes/recipes/board.css` styles the drag hooks: the
   `translate` rule on the `[data-dragging]` card, a visible indicator for
   `data-drop-target`, `data-drop-before` and `data-drop-end` that takes no
   layout space, and both `data-drop-notice` tones. Both ship in the same
   release ([PD1](#board-drag-decisions)). If they cannot, step 2 ships with
   the default `false`, its manifest, guide and Changeset say opt-in, and
   the later change of the default to `true` ships with the recipe under its
   own minor Changeset.

Styling the drag hooks in `@ghostvue/themes/recipes/board.css` is separate
work on the [themed recipe amendment](#board-themed-recipe-amendment) and
does not wait for step 2's examples, but step 3 ties the release of the
default to it. As for the first delivery, the
dependent work is tracked outside the public issue queue, so this amendment
adds no `implementationGates` entry to `.github/release-scope.json`.

### Decisions for review {#board-drag-decisions}

1. **PD1: On by default, with an opt-out, released with recipe styling.**
   Every movable card can be dragged unless `pointerDrag` is `false`.
   `GhostBoard` is experimental, and a board without drag is the surprise
   this amendment fixes. Because every drag hook is unstyled without CSS,
   the default ships in the same release as `recipes/board.css` styling of
   the hooks, or stays `false` until then
   ([gate step 3](#board-drag-implementation-gate)). Alternative: opt in
   with `pointerDrag`, which leaves existing boards unchanged.
2. **PD2: The whole card is the target.** Interactive descendants and
   presses that slot content stopped or default-prevented are excluded, a
   mouse press starts no text selection, movable cards are not
   text-selectable (`user-select: none`), as Gantt bars and Scheduler
   events are, and the click after a drag is suppressed. Alternative: a `drag-handle` part inside the card, which
   keeps card text selectable but gives a smaller target.
3. **PD3: Targets from rendered boxes, nothing outside the region.**
   Placement uses card midpoints in the board's own terms, and release
   outside the region is no target. Alternative: always drop on the nearest
   column, which turns an abandoned drag into a move.
4. **PD4: A drop requests at once.** No confirmation; the outcome follows
   the Outstanding (closed) rules. Alternative: open **Move to…** prefilled
   with the dropped target for confirmation.
5. **PD5: The notice is shown during the drag and announced at release.**
   Alternatives: announce each notice change while dragging, which is noisy
   when crossing columns; or open **Move to…** for confirmation when the
   release target has a `warning` notice.
6. **PD6: Indicators are attributes on existing parts.** No element is
   added to a card list. Alternative: a `drop-indicator` part, which would
   be a non-`<li>` child of the `<ol>` or an extra list item that some
   screen readers count.
7. **PD7: Activation focuses the dragged card's Move to… button,** as Gantt
   and Scheduler focus the dragged row. Alternative: leave focus where it
   was, which loses the moved card for a keyboard user after the drop.
8. **PD8: No keyboard drag mode.** **Move to…** stays the keyboard and AT
   path, and no announcement is added for drag start, target changes or
   cancellation, as in Gantt and Scheduler. Alternative: a grab-and-arrow
   keyboard mode, which needs the cell-style navigation the
   [B4](#board-decisions) decision declined.
9. **PD9: Build on the shared pointer session,** extracted and specified
   separately; the board adds no copy and does not perform the extraction.
   Alternatives: a board-only copy, or reuse of one existing session, which
   is not viable as is ([Shared pointer session](#board-drag-session)).
10. **PD10: Two-axis auto-scroll of the one region.** The board supplies
    the zone each frame through the session's host-supplied zone callback
    (`readZone()` in the exploration's narrowing N1) and follows page and ancestor
    scroll with its own listener; it never scrolls the page. Alternative:
    horizontal only, which cannot reach cards below a constrained region's
    fold.

## 0.9.0 additions (approved) {#board-additions}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25.** The `columnFooter` slot and
> `collapsedColumns` are built. The text merged in
> [PR #1110](https://github.com/zprue743/ghostvue/pull/1110), after an independent
> review, is accepted as written, with decisions B12 to B15. Where it differs from the
> [non-goals](#non-goals), types, props and decisions above, this section applies.
> The text above has changed with the build of each addition. This is design approval
> only and not merge approval of any implementation.

A [public audit](https://github.com/zprue743/ghostvue/issues/1061) compared the
board with full issue trackers. This section answers each gap. Columns, cards and
their order stay with the application, so much of the list already works and needs
an example rather than an API.

### Answers {#board-additions-answers}

| Capability                                   | Answer                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quick add at the end of a column             | **Add** the [`columnFooter`](#board-additions-footer) slot. There is no place below the cards today.                                                                                                                                                                                                                                                                                                        |
| Collapsed columns                            | **Add** [`v-model:collapsedColumns`](#board-additions-collapse).                                                                                                                                                                                                                                                                                                                                            |
| Limits on work in progress                   | **Already there.** `describeMove` warns before the move, `requestMove` can reject it with a reason, and the `columnHeading` slot shows "3 of 4". The guide puts the three together.                                                                                                                                                                                                                         |
| Reordering columns                           | **Recipe.** `columns` is the application's array. Two buttons in the `columnFooter` slot change it and `announce()` says the result. [Focus continuity](#board-focus) keeps the pressed button focused, so the first and last columns use `aria-disabled`, not `disabled`. In the heading the buttons would become part of the column's name. Dragging a column is not now: it needs a second kind of drag. |
| Moving a card with a key, without the dialog | **Recipe.** The application listens for its own shortcut, finds the card through `data-card-id`, changes its records as it would for `requestMove`, and calls `announce()`. The board still takes no keys of its own ([B4](#board-decisions)).                                                                                                                                                              |
| Moving several cards at once                 | **Recipe** with checkboxes in the `card` slot and the application's own action, which changes its records once. A selection model and a request for several cards are not now, because each card can be accepted or rejected on its own.                                                                                                                                                                    |
| Swimlanes                                    | **Not in 0.9.0.** [Added in 0.10.0](#board-additions-0-10). Lanes change the column and list semantics, the drop target and the request, which would need a lane. A filter, or one board for each group, covers small cases.                                                                                                                                                                                |
| Moving to another board                      | **Not now.** Two boards share no records, request or status element. The application can offer "Move to another board…" in the card and remove the card itself.                                                                                                                                                                                                                                             |
| Virtualized cards                            | **Not now.** The [supported size](#performance) is 1,000 cards. Dropping before a card needs its box, and a list count needs its items. A long column can load more from its footer.                                                                                                                                                                                                                        |
| A composable without the component           | **Not now,** as in [B1](#board-decisions). None of the answers above needs one.                                                                                                                                                                                                                                                                                                                             |

### API {#board-additions-api}

```ts
export interface BoardMessages {
  // … existing members …
  /** Visible text of a column's toggle. "Cards" */
  columnToggle: string
  /** Visually hidden text after `columnToggle`, so the name is "Cards in To do". */
  columnToggleContext: (column: BoardColumn) => string
}
```

| Prop                      | Type                       | Default     | Contract                                                                              |
| ------------------------- | -------------------------- | ----------- | ------------------------------------------------------------------------------------- |
| `collapsedColumns`        | `readonly BoardColumnId[]` | `undefined` | `v-model`. The columns whose cards are hidden. Order has no meaning.                  |
| `defaultCollapsedColumns` | `readonly BoardColumnId[]` | `undefined` | Turns collapsing on without `collapsedColumns`, and sets the columns collapsed first. |

| Event                     | Payload                    | When                                                                     |
| ------------------------- | -------------------------- | ------------------------------------------------------------------------ |
| `update:collapsedColumns` | `readonly BoardColumnId[]` | The user presses a toggle. A new array: the current one with one change. |

| Slot           | Props                  | Contract                                                                |
| -------------- | ---------------------- | ----------------------------------------------------------------------- |
| `columnFooter` | `BoardColumnSlotProps` | Content after the cards of every expanded column, including empty ones. |

The build of `collapsedColumns` changed two sentences above: it is the only
v-model, and `update:collapsedColumns` is the only event.

### Column footer {#board-additions-footer}

- The slot renders in a part `column-footer`, the last child of the column's section,
  after the `cards` list or the `column-empty` content. Without the slot there is no
  element. It is outside the `<ol>`, so the list count stays the card count.
- **Tab order.** Its controls come after the column's last card. The board adds no key
  and no name.
- **Focus.** The footer is in the column and outside its cards, so
  [focus continuity](#board-focus) already covers it.
- **Dragging.** The footer is not a target of its own. A pointer over it resolves to the
  end of that column, by the existing [placement rule](#board-drop-target). A press
  on it never starts a drag, because it is not in a card.
- **Quick add** is the application's. Its form adds the record to `cards` with the
  column's ID, or shows its own error. It then either keeps focus in the field for the
  next card and calls `announce("Write tests added to To do, 4 of 4.")`, or calls
  `focusCard` after `nextTick`. The board creates nothing and has no pending state for it.
- **Load more** fits here too. The count in the heading is the supplied cards, so an
  application that has loaded a part shows its own total in `columnHeading`.

### Collapsed columns {#board-additions-collapse}

**The toggle.**

- It exists in every column when either prop is supplied, also as an empty array.
  Otherwise no markup changes.
- It is a native button after the heading, not inside it, because the
  `columnHeading` slot can hold the application's own controls. Its name is
  `columnToggle` followed by `columnToggleContext`, "Cards in To do", like the Move to…
  button. `aria-expanded` says the rest, so the name does not change.
- `aria-controls` points to the `cards` list while the column is expanded and has cards.
- It carries the classes and attributes of a neutral small `ghost-button`, as Move to…
  does. Its icon is `aria-hidden`.

**A collapsed column.**

- It keeps its section, heading, count and toggle, and gets `data-collapsed`. Its
  cards, the `columnEmpty` slot and the footer are **not rendered**. State inside
  card content is lost, as when a card changes column.
- It is still a destination. **Move to…** lists it and its positions as usual. A drag
  over it always resolves to the end of the column, because it has no
  card boxes, and shows `data-drop-target` and `data-drop-end`.
- **Nothing expands by itself**: not a drop, a hover while dragging, an acceptance or
  `focusCard`. The application can expand a column in `requestMove` or in its own code.
- An ID that names no column is ignored and kept in the emitted array, so a
  column that comes back is still collapsed.

**Pressing the toggle** emits, and in the uncontrolled mode changes the state. Focus
stays on the toggle. Nothing is announced, since `aria-expanded` changes under focus.

**Cards that are supplied but not rendered.** Above, a card that is "no longer shown"
is one that is not in `cards` or has no column. A card in a collapsed column is a third case. One rule covers it: **whenever focus is on
or in such a card, or would go to it, it goes to its column's toggle**, whatever the
cause. The pending text and a late reason are on the card, so they are visible
once the column is expanded.

| Situation                                                                                                         | Result                                                                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A move into a collapsed column is accepted                                                                        | `moved` with the position, as for any column. Focus that would go to the card goes to the toggle.                                                                                             |
| A card with focus enters a collapsed column before or without an outcome, by an optimistic change or a teammate's | Focus goes to that column's toggle in the same update. Nothing is announced beyond what the outcome says.                                                                                     |
| A move is rejected after its card's column collapsed                                                              | The reason is announced, and is on the card when the column is expanded.                                                                                                                      |
| The column of the open dialog's card collapses                                                                    | The dialog stays open and works. On closing, focus goes to the toggle.                                                                                                                        |
| The application collapses a column that contains focus                                                            | Focus goes to the column's toggle. If focus was on a control in the heading it stays there.                                                                                                   |
| The column of the dragged card collapses                                                                          | The drag is canceled, and focus goes to the toggle. Nothing is announced: the user's own action or the toggle's state says what happened.                                                     |
| `focusCard(id)` or `openMove(id)` for such a card                                                                 | `false`, and nothing changes. The application removes the column from `collapsedColumns`, waits for `nextTick` and calls again. This needs the controlled prop. The guide's jump links do so. |

If collapsing is turned off or the column is gone, the existing
[recovery](#board-focus) applies.

**Server rendering.** Both props are plain data, so the server renders the same
columns as the client. An application that remembers the state in the browser
sets it after mounting, or keeps it in a cookie.

### Styling {#board-additions-styling}

New parts: `column-footer` and `column-toggle`. New attribute on `column`:
`data-collapsed`. The recipe gives the footer the column's inline padding, makes a
collapsed column as narrow as its heading allows when columns are side by side, and
draws the drop state of a collapsed column on its frame, because it has no
list to draw a line in. The heading text stays horizontal.

### Traces {#board-additions-traces}

These start from the [worked fixture](#board-fixture).

1. **Quick add.** The footer of To do has a field and an Add button. The user types
   "Write tests" and presses `Enter`. The application adds the card and calls
   `announce`. To do has 4 cards, the field is empty and still has focus.
2. **Move into a collapsed column.** Done is collapsed. The user opens Move to… on Fix
   login, chooses Done and End of column, and presses Move. After the acceptance the
   board announces "Fix login moved to Done, 1 of 1.", the heading reads "1 card", and
   focus is on "Cards in Done", collapsed. `Enter` expands it and `Tab` goes to "Move to… Fix login".
3. **Drop on a collapsed column.** Upgrade Vue is dropped on Done. The request is
   `{ cardId: 'vue', fromColumnId: 'doing', toColumnId: 'done', placement: { kind: 'end' } }`.
4. **Collapse under focus.** Focus is on Update docs' Move to… button when the
   application sets `collapsedColumns` to `['todo']`. Focus is on "Cards in To do".

### Guardrails {#board-additions-guardrails}

Each line is a test the build must bring.

| Invariant                                                       | A violation                                        | Evidence                                                                                                      |
| --------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Without the slot and the props, markup and events do not change | An empty footer or a toggle in every board         | Unit: the fixture before and after                                                                            |
| The list count is the card count                                | The footer is an `<li>`                            | Unit and browser: the accessibility tree with a footer                                                        |
| A drop over the footer ends at the end of that column           | It has no target, or a line jumps under the footer | Browser: drop on the footer, with and without cards                                                           |
| Focus is never lost to the page when a column collapses         | `document.activeElement` is the body               | Browser: each row of the table above, with an optimistic move, and with the state controlled and uncontrolled |
| A supplied card in a collapsed column is never reported as gone | "Fix login is no longer shown." after a good move  | Unit: accept, reject and app change, each while collapsed                                                     |
| Nothing expands by itself                                       | `focusCard` emits an update                        | Unit: no emission from any method, outcome or drag                                                            |
| A refused controlled update leaves the column as it is          | The cards vanish while the prop still says shown   | Unit: a parent that ignores the event                                                                         |
| The toggle is named by its column and tells its state           | Six buttons named "Cards"                          | Unit for name, `aria-expanded` and `aria-controls`; axe in both states                                        |
| Server and client render the same                               | A hydration warning                                | SSR: collapsed, expanded and unknown IDs                                                                      |

Manual screen reader checks of the toggle and of focus after a move into a
collapsed column are planned. None is recorded.

### Compatibility and size {#board-additions-compatibility}

- Everything is optional and additive. No request, outcome or exposed method changes.
- **Size.** `GhostBoard` measured 37.06 kB before these additions, which were estimated
  at 0.6 to 0.9 kB gzip, and at about 0.2 kB in the recipe. With both built it measures
  38.87 kB, and the recipe 1.9 kB. Each fixture has its own budget.
- **Build order.** `columnFooter`, then `collapsedColumns`. The guide's examples for limits, a move shortcut and several cards need no product code and can come first. The one for column order uses the footer.
- With the same build, the "Column management" [non-goal](#non-goals) lost the word
  "collapsing".

### Decisions for review {#board-additions-decisions}

1. **B12: A footer slot, not a quick-add feature.** Alternative: an input with an add
   request and an outcome. It would fix the fields, and most applications need more
   than a title.
2. **B13: The board owns the collapsed state's behavior.** Alternative: a recipe in which
   the application leaves the cards of a collapsed column out of `cards`. Then the
   count is 0, a move into it is announced as "no longer shown", and focus goes to
   another card.
3. **B14: Collapsed cards are not rendered.** Alternative: keep them hidden, which keeps
   the state of their content and also the cost of a long Done column.
4. **B15: Nothing expands by itself.** Alternative: expand while a drag rests on the
   column, which moves the layout under the pointer.

## 0.10.0 additions (approved) {#board-additions-0-10}

> [!IMPORTANT]
> **Approved 2026-12-27** by @zprue743 in
> [PR #1323](https://github.com/zprue743/ghostvue/pull/1323), with decisions B16 to B18.
> **Implemented** in [PR #1344](https://github.com/zprue743/ghostvue/pull/1344), with the
> [details](#board-additions-0-10-build) the build added. Where this section differs from the
> [non-goals](#non-goals), types and [drop target](#board-drop-target), this section applies.

### Answers {#board-additions-0-10-answers}

| Capability           | Answer                                                                                                                                                                                                                                                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Swimlanes            | **Add** [`lanes`](#board-additions-0-10-lanes).                                                                                                                                                                                                                                                                                                      |
| Moves between boards | **Not needed.** Two teams on one screen are one board with a lane for each. It then has one request, one status element and one focus order. Two `GhostBoard`s share none of these, so a drag between them would need all three a second time. A board on another page is an action in the card, as [today](#board-additions-answers).               |
| Cards not in the DOM | **Not now.** Cards have different heights, a drop reads the boxes of the cards around it, and the list count needs its items. [Collapsed columns](#board-additions-collapse), **Load more** in the footer and filters keep a board below the [supported](#performance) 1,000 cards. A report of a real board that these do not help would reopen it. |
| Collapsible lanes    | **Left out.** They can follow the pattern of collapsed columns later. Until then an application leaves a lane out of `lanes`.                                                                                                                                                                                                                        |
| Reordering lanes     | **An example is enough,** as for columns: `lanes` is the application's array.                                                                                                                                                                                                                                                                        |

### API {#board-additions-0-10-api}

```ts
export type BoardLaneId = string

/** One app-owned lane, such as a team or a priority. */
export interface BoardLane {
  readonly id: BoardLaneId
  /** Plain text. The lane's heading and its name in announcements. */
  readonly title: string
}

export interface BoardMoveRequest {
  // … existing members …
  /** Both are present when `lanes` is supplied. */
  readonly fromLaneId?: BoardLaneId
  readonly toLaneId?: BoardLaneId
}

export interface BoardPosition {
  // … existing members …
  /** With lanes, `index` and `count` are those of the column in this lane. */
  readonly lane?: BoardLane
}

export interface BoardColumnSlotProps {
  // … existing members …
  readonly lane?: BoardLane
}

export interface BoardPlacementContext {
  // … existing members …
  readonly toLane?: BoardLane
}

export interface BoardMoveInitial {
  // … existing members …
  /** Omit to keep the card's lane. */
  readonly toLaneId?: BoardLaneId
}

export interface BoardLaneSlotProps {
  readonly lane: BoardLane
  /** Cards in the lane. */
  readonly count: number
}

export interface BoardMessages {
  // … existing members …
  /** Label of the lane field. "Lane" */
  laneField: string
  /** Error of the lane field. "Choose a lane." */
  chooseLane: string
  /** "Team B is no longer shown. Choose a lane." */
  laneLeft: (laneTitle: string) => string
}
```

| Prop       | Type                                        | Default     | Contract                                                                      |
| ---------- | ------------------------------------------- | ----------- | ----------------------------------------------------------------------------- |
| `lanes`    | `readonly BoardLane[]`                      | `undefined` | Turns lanes on. Lane order is array order.                                    |
| `cardLane` | `(card: TCard) => BoardLaneId \| undefined` | `undefined` | The lane of a card. Synchronous, without side effects. Required with `lanes`. |

| Slot          | Props                | Contract                                              |
| ------------- | -------------------- | ----------------------------------------------------- |
| `laneHeading` | `BoardLaneSlotProps` | Content of the lane's heading. Default: `lane.title`. |

Messages that name a place use the lane in their defaults: `currentPosition` and `moved` through
`position.lane`, and `pending` and `columnToggleContext` through a second, optional argument.
"Fix login moved to Done in Team B, 1 of 1."

### Lanes {#board-additions-0-10-lanes}

**User task.** A lead sees the work of two teams by status, and gives a card to the other team.

**Structure.**

- Each lane is a `<section>` named by its heading, at `headingLevel`. It holds every column's section, whose headings are
  one level deeper, 6 at most. The parts are `lane` and `lane-heading`.
- A column in a lane keeps its heading, count, list, toggle and footer. The section's name
  is its heading and the lane's: "To do 2 cards Team A". The Move to… button does not change.
- So a screen reader user goes from lane to lane and then from column to column by heading, and hears "list, 3 items" for
  one team and one status.
- An empty cell shows the `columnEmpty` slot. A lane without cards still shows its columns, so cards can move there.
- **A card without a known lane** is not rendered, and development builds warn once. An application that has such cards
  adds a lane, such as "No team". `lanes` without `cardLane` is ignored with a warning. With `lanes` as an empty
  array no lane exists, so no card is shown.

**Order.** The cards of one cell are in `cards` order. `end` means after the last card of that cell, so
the application inserts after that card and not at the end of the whole column.

**Move to….**

- A **Lane** field comes before Column, a `GhostSelect` like it, and starts with the card's own lane. Focus on opening goes to
  Lane.
- Changing the lane keeps the column and chooses the position again, as a change of column does today.
  `suggestPlacement` gets the lane. `describeMove` finds it in the request.
- A chosen lane that leaves `lanes` clears the field and shows `laneLeft`, as `columnLeft` does.
- An unchanged Move is one with the same lane, column and position.

**Dragging.** The pointer gives the lane first: the one whose vertical extent contains it, or else the
nearest. In that lane the existing [column and placement rules](#board-drop-target)
apply. `data-drop-target` is on the column in that lane.

**Focus.** [Focus continuity](#board-focus) is by card ID, so it also holds when a card changes lane. After a removal
the next card in the same cell gets focus, else the previous one, else the cell's section. If the column is
gone it is the scroll region, as today. If only the lane is gone it is the scroll region too.

**Collapsed columns.** `collapsedColumns` collapses a column in every lane, because statuses
are the same everywhere. Each lane has the toggle. Focus stays on the one that was pressed, and a card that
cannot take focus gives it to the toggle in its own lane.

### Styling {#board-additions-0-10-styling}

New parts: `lane` and `lane-heading`. The recipe stacks the lanes, keeps the columns of all lanes in line, and draws a line between lanes. In
the narrow layout columns stack inside their lane. The root has `data-lanes` when lanes are used.

### Traces {#board-additions-0-10-traces}

These use the [worked fixture](#board-fixture) with the lanes Team A (`a`) and Team B (`b`). Fix login and Update docs are in
Team A, and Refactor auth is in Team B. All three are in To do.

1. **Move to….** On Fix login the user chooses Team B, keeps To do, chooses Before Refactor auth, and presses Move. The request is
   `{ cardId: 'login', fromColumnId: 'todo', toColumnId: 'todo', placement: { kind: 'before', cardId: 'auth' }, fromLaneId: 'a', toLaneId: 'b' }`.
   After the acceptance the board announces "Fix login moved to To do in Team B, 1 of 2." Focus is on its Move to… button.
2. **Drag.** Update docs is dropped on the empty In progress column of Team B. `placement` is `end`, `toLaneId` is `b`.
3. **Refused.** The application rejects with "Team B has no room this week." The dialog stays open with the reason, as today.

### Guardrails {#board-additions-0-10-guardrails}

Each line is a test the build must bring.

| Invariant                                                 | A violation                                   | Evidence                                                                           |
| --------------------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------- |
| Without `lanes`, markup, requests and text do not change  | `toLaneId: undefined` in each request         | Unit: the existing fixtures before and after, with deep equality                   |
| Drag and dialog send equal requests                       | The drag leaves out the lane                  | Browser: traces 1 and 2 both ways                                                  |
| A drop lands in the lane under the pointer                | It takes the nearest column of the lane above | Browser: lanes of different heights, the gap between them, stacked columns, RTL    |
| Counts and positions are those of the cell                | "4 of 6" in a list with 2 cards               | Unit: position, heading, dialog, announcement                                      |
| Focus follows a card into another lane                    | `document.activeElement` is the body          | Browser: outcome, a change by someone else, removal of a card, a column and a lane |
| Headings go down one level at a time and names are unique | Two regions named "To do"                     | Unit for levels 2 to 6; axe                                                        |
| Collapsing one status collapses it in all lanes           | Team B still shows Done                       | Browser: the toggle in each lane, focus on it                                      |
| Server and client render the same                         | A hydration warning                           | SSR: lanes, an empty lane, collapsed columns                                       |

Manual screen reader checks of headings and lists in lanes and of the Lane field are planned. None is recorded. No
prototype was made.

### Compatibility and size {#board-additions-0-10-compatibility}

- Everything is optional. Code that supplies `lanes` must save `toLaneId`. The guide says so first.
- An application with its own `moved` or `pending` text keeps it, without the lane, until it reads the new values.
- **Size.** `GhostBoard` measures 39.2 kB of its 39.5 kB budget. Lanes are estimated at 1.5 to 2.2 kB compressed, 4 to 6%, and
  about 0.2 kB in the recipe. A build that needs more stops and asks.

### Details from the build {#board-additions-0-10-build}

The contract above left these open. Each one follows from it:

- `movedElsewhere` names the lane in its default text through `position.lane`, and `anchorLeft` gets the lane as a third,
  optional argument: "Refactor auth is no longer in To do in Team B. Choose a new position."
- Each lane has `data-lane-id`, as a column has `data-column-id`. The Lane field and its list are `lane-field` in
  `data-board-part` and `lane` in `data-board-list`.
- If the chosen lane and column leave in one update, both fields are cleared and both say so.
- If the application turns lanes off while the dialog is open, the Lane field goes away and the other choices stay. If it
  turns them on, the field starts with the card's own lane.
- `GHOST087` is the warning for `lanes` without `cardLane`. `GHOST088` is the one for a card without a known lane, once for
  each missing lane. Two lanes with one ID give `GHOST052`, as columns do, and the first one is shown.
- `@ghostvue/core/board` checks moves with lanes on a server: `indexBoard` takes the lanes and `cardLane`,
  `isValidBoardPlacement` and `isUnchangedBoardMove` take a lane ID, and `boardCards` returns the cards of one cell. All of them are optional.
- In the recipe a collapsed column takes half of the minimum width and does not depend on its text, so that all
  lanes keep one set of tracks. The narrow layout starts below a board width of 30rem.

### Decisions for review {#board-additions-0-10-decisions}

1. **B16: Lanes hold columns.** Alternative: columns that hold lanes, which puts one status together
   for a screen reader but splits what people compare, one team's work.
2. **B17: The lane comes from a function,** as for the scheduler's
   [resources](/specs/scheduler#scheduler-additions-0-10-resources). A board can then switch from teams to priorities
   without new records. Alternative: a `laneId` field.
3. **B18: One board, not two.** Alternative: a group component around several boards, with its own request and status.
