import type {
  BoardCard,
  BoardCardId,
  BoardColumn,
  BoardColumnId,
  BoardLane,
  BoardLaneId,
  BoardMoveOutcome,
  BoardMoveRequest,
  BoardPlacement,
  BoardPosition,
} from '@ghostvue/core/board'

import type { GhostPortalTarget } from './ghost-portal'

/*
 * Public GhostBoard contracts (docs/components/board-spec.md, "Types (exact
 * contracts)"). The board renders app-owned columns and cards and requests
 * moves; it never decides an order, so every type here describes either a
 * record the board reads or a request the application answers. The records and
 * requests live in `@ghostvue/core/board`, so a server can use them.
 */
export type {
  BoardCard,
  BoardCardId,
  BoardColumn,
  BoardColumnId,
  BoardLane,
  BoardLaneId,
  BoardMoveOutcome,
  BoardMoveRequest,
  BoardPlacement,
  BoardPosition,
} from '@ghostvue/core/board'

/** Input to `suggestPlacement`. */
export interface BoardPlacementContext<TCard extends BoardCard = BoardCard> {
  readonly card: TCard
  /** The destination column the user has just selected, or the card's own column on open. */
  readonly toColumn: BoardColumn
  /** With lanes: the lane the user has just selected, or the card's own lane on open. */
  readonly toLane?: BoardLane
}

/** A destination to preselect when an app action opens Move to…. */
export interface BoardMoveInitial {
  readonly toColumnId: BoardColumnId
  /** Omit to keep the card's lane. */
  readonly toLaneId?: BoardLaneId
  /** Omit to use `suggestPlacement` for that column, then its fallback. */
  readonly placement?: BoardPlacement
}

/** App-supplied guidance about a chosen destination, shown before confirmation. */
export interface BoardMoveNotice {
  readonly tone: 'info' | 'warning'
  /** Complete, localized sentence. */
  readonly message: string
}

/** Props of the `card` slot. */
export interface BoardCardSlotProps<TCard extends BoardCard = BoardCard> {
  /** The app's card record, unchanged. */
  readonly card: TCard
  /** The card's 1-based position among the cards supplied for its column. */
  readonly position: BoardPosition
  /** `true` while a request for this card is outstanding. */
  readonly pending: boolean
  /** The reason from a rejection that arrived after the dialog closed. */
  readonly moveError: string | undefined
}

/** Props of the `columnHeading`, `columnEmpty` and `columnFooter` slots. */
export interface BoardColumnSlotProps {
  /** The app's column record, unchanged. */
  readonly column: BoardColumn
  /** Number of cards supplied for the column, or for the column in `lane`. */
  readonly count: number
  /** The app's lane record, unchanged. Present when `lanes` is supplied. */
  readonly lane?: BoardLane
}

/** Props of the `laneHeading` slot. */
export interface BoardLaneSlotProps {
  /** The app's lane record, unchanged. */
  readonly lane: BoardLane
  /** Cards in the lane. */
  readonly count: number
}

/**
 * Localizable text. Every member has an English default. This is the only
 * label override path: every string the board renders or announces itself
 * comes from one of these members.
 */
export interface BoardMessages {
  /** Visible text of a column's toggle. "Cards" */
  columnToggle: string
  /**
   * Visually hidden text after `columnToggle`, so the name is "Cards in To do",
   * or "Cards in To do in Team A" with lanes.
   */
  columnToggleContext: (column: BoardColumn, lane?: BoardLane) => string
  /** Visible text of each card's action. "Move to…" */
  moveButton: string
  /** Visually hidden text after `moveButton`, so the name is "Move to… Fix login". */
  moveButtonContext: (card: BoardCard) => string
  /** Dialog title. "Move Fix login" */
  dialogTitle: (card: BoardCard) => string
  /**
   * Dialog description. "Currently in To do, 2 of 3.", or "Currently in To do
   * in Team A, 2 of 2." with lanes.
   */
  currentPosition: (position: BoardPosition) => string
  /** Label of the lane field. "Lane" */
  laneField: string
  /** Label of the Column field. "Column" */
  columnField: string
  /** Label of the Position field. "Position" */
  positionField: string
  /** Position option text. "Before Fix login" */
  beforeOption: (anchor: BoardCard) => string
  /** Position option text. "End of column" */
  endOption: string
  /** Marks the option matching where the card already is. "End of column (current position)" */
  currentOption: (label: string) => string
  /** Confirm button. "Move" */
  confirm: string
  /** Secondary button while choosing. "Cancel" */
  cancel: string
  /** Secondary button while a request is outstanding. "Close" */
  close: string
  /**
   * Visible pending text on the card and in the dialog. "Moving to Done…", or
   * "Moving to Done in Team B…" with lanes.
   */
  pending: (toColumn: BoardColumn, toLane?: BoardLane) => string
  /** Error of the lane field. "Choose a lane." */
  chooseLane: string
  /** Column field error on Move with no column. "Choose a column." */
  chooseColumn: string
  /** Position field error on Move with no position. "Choose a position." */
  choosePosition: string
  /**
   * "Update docs is no longer in To do. Choose a new position.", or "… in To do
   * in Team A. …" with lanes.
   */
  anchorLeft: (
    anchorTitle: string,
    column: BoardColumn,
    lane?: BoardLane,
  ) => string
  /** "Team B is no longer shown. Choose a lane." */
  laneLeft: (laneTitle: string) => string
  /** "Sprint 12 is no longer shown. Choose a column." */
  columnLeft: (columnTitle: string) => string
  /**
   * Acceptance. "Fix login moved to Done, 1 of 1.", or "Fix login moved to Done
   * in Team B, 1 of 1." with lanes.
   */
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
  /**
   * The card moved by another cause while the dialog was open. "Fix login is now
   * in Done, 1 of 3.", or "… in Done in Team B, 1 of 3." with lanes.
   */
  movedElsewhere: (card: BoardCard, position: BoardPosition) => string
  /** Default empty-column content. "No cards" */
  emptyColumn: string
  /** Default count text in each column heading. "3 cards" */
  columnCount: (count: number) => string
}

/** Methods available from a template ref to `GhostBoard`. */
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

/** Column heading level. */
export type BoardHeadingLevel = 2 | 3 | 4 | 5 | 6

/**
 * Props of `GhostBoard`. `TCard` is the app's card record type, inferred
 * from `cards`.
 */
export interface GhostBoardProps<TCard extends BoardCard> {
  /** App-owned columns. Column order is array order. Never sorted, cloned or mutated. */
  columns: readonly BoardColumn[]
  /** App-owned cards. Order within a column is array order. Never sorted, filtered, cloned or mutated. */
  cards: readonly TCard[]
  /**
   * App-owned lanes, such as teams. Lane order is array order. Any array, also
   * an empty one, turns lanes on: each lane shows every column with the cards
   * that `cardLane` puts in it, moves can change the lane, and each request
   * carries `fromLaneId` and `toLaneId`, which the application must save.
   * @default undefined
   */
  lanes?: readonly BoardLane[] | undefined
  /**
   * The ID of a card's lane. Synchronous and free of side effects. Required
   * with `lanes`. A card without a known lane is not rendered.
   * @default undefined
   */
  cardLane?: ((card: TCard) => BoardLaneId | undefined) | undefined
  /**
   * Makes the board movable: called once per confirmed, changed move and
   * answered with an outcome or a promise of one. Without it no card offers
   * Move to….
   * @default undefined
   */
  requestMove?:
    | ((
        request: BoardMoveRequest,
      ) => BoardMoveOutcome | PromiseLike<BoardMoveOutcome>)
    | undefined
  /**
   * Initial placement each time a destination column is chosen. An invalid
   * or missing suggestion falls back to the current position in the card's
   * own column and to the end of any other column.
   * @default undefined
   */
  suggestPlacement?:
    | ((context: BoardPlacementContext<TCard>) => BoardPlacement | undefined)
    | undefined
  /**
   * Guidance shown for the current complete, changed choice before
   * confirmation. Synchronous and free of side effects; re-evaluated
   * reactively.
   * @default undefined
   */
  describeMove?:
    | ((request: BoardMoveRequest, card: TCard) => BoardMoveNotice | undefined)
    | undefined
  /**
   * The columns whose cards are hidden (`v-model:collapsedColumns`). Order has
   * no meaning, and an ID that names no column is ignored and kept. Any array,
   * also an empty one, gives every column a toggle.
   * @default undefined
   */
  collapsedColumns?: readonly BoardColumnId[] | undefined
  /**
   * The columns collapsed first when `collapsedColumns` is omitted. Any array,
   * also an empty one, gives every column a toggle.
   * @default undefined
   */
  defaultCollapsedColumns?: readonly BoardColumnId[] | undefined
  /**
   * Level of each column heading. With `lanes`, the level of each lane heading;
   * column headings are then one level deeper, 6 at most.
   * @default 3
   */
  headingLevel?: BoardHeadingLevel
  /**
   * Class prefix for animating reorders within a column: `<prefix>-move` is
   * applied while a card slides from its previous on-screen position.
   * @default undefined
   */
  moveTransition?: string | undefined
  /**
   * Lets people drag movable cards with a pointer or touch, beside Move to….
   * The drag hooks (`data-dragging`, `data-drop-*`, `--ghost-board-drag-x/-y`)
   * show nothing without CSS: the `@ghostvue/themes/recipes/board.css` recipe
   * or your own rules style them. `false` removes every drag target,
   * behavioral inline style and drag listener.
   * @default true
   */
  pointerDrag?: boolean
  /**
   * Teleport target for the dialog and its select lists, so they can render
   * inside a theme scope.
   * When not set, the nearest `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
  /**
   * Overrides for labels, descriptions and announcements.
   * @default undefined
   */
  messages?: Partial<BoardMessages> | undefined
}

/** Slots of `GhostBoard`. */
export interface GhostBoardSlots<TCard extends BoardCard> {
  /**
   * Card content. May hold the app's own links and buttons. Bindings:
   * `BoardCardSlotProps<TCard>` (`card`, `position`, `pending`, `moveError`).
   * Default: `card.title`.
   */
  card?: (props: BoardCardSlotProps<TCard>) => unknown
  /** Column heading content. Must render text; it names the column. Default: the title and count. */
  columnHeading?: (props: BoardColumnSlotProps) => unknown
  /** Content of the lane's heading. Must render text; it names the lane. Default: `lane.title`. */
  laneHeading?: (props: BoardLaneSlotProps) => unknown
  /** Content of a column with no cards. Default: `messages.emptyColumn`. */
  columnEmpty?: (props: BoardColumnSlotProps) => unknown
  /**
   * Content after the cards of every expanded column, including empty ones, such as a
   * quick-add form or a load-more button. Renders outside the card list, so
   * the list count stays the card count. Without the slot there is no
   * element. The app adds records and moves focus itself.
   */
  columnFooter?: (props: BoardColumnSlotProps) => unknown
  /** Content of the scroll region when `columns` is empty. */
  empty?: () => unknown
}
