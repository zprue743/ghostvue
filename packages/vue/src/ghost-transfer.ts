/** One item of a transfer. Extra fields reach the `item` slot with their types. */
export interface GhostTransferItem {
  /** Stable identity, unique in `items`. */
  readonly value: string
  readonly label: string
  /** Keeps the item on its side. */
  readonly disabled?: boolean
}

/** The list an item is in: `target` holds the values of the model. */
export type GhostTransferSide = 'source' | 'target'

/** Text that GhostTransfer renders or announces. */
export interface GhostTransferMessages {
  add: (count: number) => string
  remove: (count: number) => string
  /** Announced after an accepted move into the target list. */
  added: (count: number, targetLabel: string) => string
  /** Announced after an accepted move out of the target list. */
  removed: (count: number, targetLabel: string) => string
  /** Accessible name of a filter field. */
  filterLabel: (listLabel: string) => string
  /** Announced when a filter changes. */
  filterResults: (count: number) => string
  /** Marked items of a list, hidden ones included. */
  count: (marked: number, total: number) => string
  /** Shown in a list without items. */
  empty: string
  /** Shown when a filter hides every item. */
  noMatches: string
}

export interface GhostTransferProps<
  TItem extends GhostTransferItem = GhostTransferItem,
> {
  /** Every item of both lists, in the order they are shown. */
  items: readonly TItem[]
  /** Controlled values in the target list. */
  modelValue?: readonly string[] | undefined
  /** Initial uncontrolled values and form reset baseline. Copied at setup. */
  defaultValue?: readonly string[] | undefined
  /** Visible heading and accessible name of the source list. */
  sourceLabel: string
  /** Visible heading and accessible name of the target list. */
  targetLabel: string
  /** Shows a filter field above each list. */
  filterable?: boolean
  /** Matching rule. Defaults to labels that contain the query, ignoring case. */
  filter?: ((item: TItem, query: string) => boolean) | undefined
  /** Disables lists, filters and buttons. Nothing is submitted. */
  disabled?: boolean
  /** Marks the target list as invalid. */
  invalid?: boolean
  /** Submits one entry per target value under this form field name. */
  name?: string | undefined
  /** Id of an external form. */
  form?: string | undefined
  /** Text overrides. */
  messages?: Partial<GhostTransferMessages> | undefined
}

/** Props of the `item` slot. */
export interface GhostTransferItemSlotProps<
  TItem extends GhostTransferItem = GhostTransferItem,
> {
  /** The item of this option. */
  item: TItem
  /** The list it is in: `source` or `target`. */
  side: GhostTransferSide
  /** Whether the next move takes the item, unless a filter hides it. */
  marked: boolean
}

/** Slots of GhostTransfer. */
export interface GhostTransferSlots<
  TItem extends GhostTransferItem = GhostTransferItem,
> {
  /** Content of an option. Must not contain controls. */
  item?(props: GhostTransferItemSlotProps<TItem>): unknown
}

/** Template ref contract for GhostTransfer. */
export interface GhostTransferExposed {
  readonly element: HTMLElement | null
  /** Focuses the source list, or the target list when the source is empty. */
  focus: (options?: FocusOptions) => void
}

export const defaultGhostTransferMessages: GhostTransferMessages = {
  add: (count) => `Add ${String(count)} selected`,
  remove: (count) => `Remove ${String(count)} selected`,
  added: (count, targetLabel) => `${String(count)} added to ${targetLabel}.`,
  removed: (count, targetLabel) =>
    `${String(count)} removed from ${targetLabel}.`,
  filterLabel: (listLabel) => `Filter ${listLabel}`,
  filterResults: (count) => (count === 1 ? '1 item' : `${String(count)} items`),
  count: (marked, total) => `${String(marked)} of ${String(total)} selected`,
  empty: 'No items',
  noMatches: 'No matches',
}
