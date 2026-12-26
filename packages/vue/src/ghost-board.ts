import type { GhostPortalTarget } from './ghost-portal'

/*
 * Public GhostBoard contracts (docs/components/board-spec.md, "Types (exact
 * contracts)"). The board renders app-owned columns and cards and requests
 * moves; it never decides an order, so every type here describes either a
 * record the board reads or a request the application answers.
 */

/** Stable column identity. Never an array index or DOM position. */
export type BoardColumnId = string

/** Stable card identity. Never an array index or DOM position. */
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
  /** Number of cards supplied for the column. */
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
  /** Visually hidden text after `columnToggle`, so the name is "Cards in To do". */
  columnToggleContext: (column: BoardColumn) => string
  /** Visible text of each card's action. "Move to…" */
  moveButton: string
  /** Visually hidden text after `moveButton`, so the name is "Move to… Fix login". */
  moveButtonContext: (card: BoardCard) => string
  /** Dialog title. "Move Fix login" */
  dialogTitle: (card: BoardCard) => string
  /** Dialog description. "Currently in To do, 2 of 3." */
  currentPosition: (position: BoardPosition) => string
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
  /** Visible pending text on the card and in the dialog. "Moving to Done…" */
  pending: (toColumn: BoardColumn) => string
  /** Column field error on Move with no column. "Choose a column." */
  chooseColumn: string
  /** Position field error on Move with no position. "Choose a position." */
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
   * Level of each column heading.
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
