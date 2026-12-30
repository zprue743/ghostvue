/** One person in a {@link GhostAvatarGroupProps.items | GhostAvatarGroup}. */
export interface GhostAvatarGroupItem {
  /** Stable and unique in the group. */
  readonly id: string
  /** Full name. It is what assistive technology reads. */
  readonly name: string
  /** Image URL, as on `GhostAvatar`. */
  readonly src?: string | undefined
}

export interface GhostAvatarGroupMessages {
  /** What assistive technology reads for the count. ``(n) => `${n} more` `` */
  overflow: (hiddenCount: number) => string
}

export interface GhostAvatarGroupProps<
  TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem,
> {
  /** The people, in display order. Extra fields reach the slots. */
  items: readonly TItem[]
  /**
   * The most avatars to show; the count comes in addition. Rounded down.
   * Omitted, all are shown.
   */
  max?: number | undefined
  /**
   * The real size of the group when `items` holds only some of it. Ignored when
   * it is below `items.length`.
   */
  total?: number | undefined
  /** Text overrides, merged over the defaults. */
  messages?: Partial<GhostAvatarGroupMessages>
}

export interface GhostAvatarGroupItemSlotProps<
  TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem,
> {
  /** The person's record from `items`. */
  readonly item: TItem
  /** Position among the shown people, starting at 0. */
  readonly index: number
}

export interface GhostAvatarGroupOverflowSlotProps<
  TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem,
> {
  /** The loaded people who are not shown. Shorter than the count with `total`. */
  readonly hiddenItems: readonly TItem[]
  /** The number of people who are not shown. */
  readonly hiddenCount: number
  /** `messages.overflow` for the count. */
  readonly label: string
}

export interface GhostAvatarGroupSlots<
  TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem,
> {
  /**
   * One person. Replaces the avatar and its hidden name, so it supplies the
   * name.
   */
  item?(slotProps: GhostAvatarGroupItemSlotProps<TItem>): unknown
  /**
   * The count of hidden people. Replaces the visible count and its hidden
   * label.
   */
  overflow?(slotProps: GhostAvatarGroupOverflowSlotProps<TItem>): unknown
}

/** Template ref contract for `GhostAvatarGroup`. */
export interface GhostAvatarGroupExposed {
  /** The list after mount; null before mount and while there is nobody. */
  readonly element: HTMLUListElement | null
}
