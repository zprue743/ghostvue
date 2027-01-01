import type { Component, ComputedRef, InjectionKey, Ref } from 'vue'

import type {
  GhostPopoverFlipOptions,
  GhostPopoverOffsetOptions,
  GhostPopoverPlacement,
  GhostPopoverShiftOptions,
  GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostPortalTarget } from './ghost-portal'
import type { GhostTreeTogglePayload } from './ghost-tree'
import type { ComboboxDialogContext } from './use-combobox-dialog-trigger'
import type { TreeSelectNode, TreeSelectRow } from './tree-select-view'

/** One item of the hierarchy. Extend it for fields that the slots show. */
export interface GhostTreeSelectItem {
  /** Unique in the whole tree. */
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
  readonly children?: readonly GhostTreeSelectItem[]
  /** The item has children that are not in `children` yet. */
  readonly hasChildren?: boolean
  /** Its children are being loaded. */
  readonly loading?: boolean
}

/** `TItem` and the types of all its descendants. */
export type GhostTreeSelectItemOf<TItem> =
  | TItem
  | (TItem extends { readonly children?: readonly (infer TChild)[] | undefined }
      ? [TChild] extends [TItem]
        ? never
        : // Children declared as `never` leave nothing to infer.
          unknown extends TChild
          ? never
          : GhostTreeSelectItemOf<TChild>
      : never)

/** Text that GhostTreeSelect shows, announces or uses as a name. */
export interface GhostTreeSelectMessages {
  /** Accessible name and placeholder of the search field. */
  search: string
  /** Accessible name of the tree. */
  tree: string
  loading: string
  /** Shown when there are no items and no search. */
  empty: string
  /** Shown when no item matches the search. */
  noMatches: string
  /** Announced when the number of matches changes. */
  matches: (count: number) => string
  /** Native validation message of a required field without a choice. */
  required: string
}

/**
 * Value emitted by `update:modelValue`. With a string `defaultValue`, a form
 * reset cannot clear the field, so the payload is `string`.
 */
export type GhostTreeSelectModelValue<Seed = undefined> = Seed extends string
  ? string
  : string | undefined

export interface GhostTreeSelectProps<
  TItem extends GhostTreeSelectItem = GhostTreeSelectItem,
  Seed extends string | undefined = string | undefined,
> {
  /** Root items, shown in array order. */
  items: readonly TItem[]
  /** Controlled value of the chosen item. */
  modelValue?: string | undefined
  /**
   * Initial uncontrolled value. A form reset restores the current one, also in
   * controlled mode. A string narrows the `v-model` type to `string`.
   */
  // `Seed` already includes `undefined` when the type of the passed value does.
  // With `| undefined` here, inference would drop it.
  defaultValue?: Seed
  /** Controlled open state. */
  open?: boolean | undefined
  /** Initial open state. */
  defaultOpen?: boolean
  /** Controlled values of the expanded branches. */
  expanded?: readonly string[] | undefined
  /** Initial expanded branches. */
  defaultExpanded?: readonly string[]
  /** Controlled search text. */
  search?: string | undefined
  /** Initial search text. */
  defaultSearch?: string
  /** Shows the search field. */
  searchable?: boolean
  /** Whether an item matches. Defaults to labels that contain the query, ignoring case. */
  filter?:
    ((item: GhostTreeSelectItemOf<TItem>, query: string) => boolean) | undefined
  /** Only items without children can be chosen. */
  leafOnly?: boolean
  /** The whole tree, or a server search, is loading. */
  loading?: boolean
  /** Text of GhostTreeSelectValue without a choice. */
  placeholder?: string | undefined
  /** Disables the field. Nothing is submitted. */
  disabled?: boolean
  /** Native validation. Needs `name`. */
  required?: boolean
  /** Marks the trigger as invalid. */
  invalid?: boolean
  /** Form field name. */
  name?: string | undefined
  /** Id of an external form. */
  form?: string | undefined
  /** Text overrides. */
  messages?: Partial<GhostTreeSelectMessages> | undefined
}

/** Props of the `value` slot. */
export interface GhostTreeSelectValueSlotProps<
  TItem extends GhostTreeSelectItem = GhostTreeSelectItem,
> {
  /** The chosen item, or `undefined` while `items` does not contain it. */
  item: GhostTreeSelectItemOf<TItem> | undefined
  /** The chosen value. */
  value: string
  /** From the root to the item. Empty while the item is unknown. */
  path: readonly GhostTreeSelectItemOf<TItem>[]
}

/** Props of the `item` slot. */
export interface GhostTreeSelectItemSlotProps<
  TItem extends GhostTreeSelectItem = GhostTreeSelectItem,
> {
  /** The item of this row. */
  item: GhostTreeSelectItemOf<TItem>
  /** Depth in the tree, starting at 1. */
  level: number
  /** Whether it is the choice. */
  selected: boolean
  /** Whether its branch is open. */
  expanded: boolean
  /** Whether the item matches the current search. */
  match: boolean
}

/** Slots of GhostTreeSelect. */
export interface GhostTreeSelectSlots<
  TItem extends GhostTreeSelectItem = GhostTreeSelectItem,
> {
  default?(): unknown
  /** Text of the choice, rendered in GhostTreeSelectValue. */
  value?(props: GhostTreeSelectValueSlotProps<TItem>): unknown
  /** Content of a tree row. Must not contain controls. */
  item?(props: GhostTreeSelectItemSlotProps<TItem>): unknown
}

/** Valid `as` targets for GhostTreeSelectTrigger. */
export type GhostTreeSelectTriggerElement = string | Component

export interface GhostTreeSelectTriggerProps {
  /** Tag name or component rendered for the closed field. */
  as?: GhostTreeSelectTriggerElement
  /** Disables the trigger only. */
  disabled?: boolean
}

export interface GhostTreeSelectContentProps {
  /** Preferred placement relative to the trigger. */
  placement?: GhostPopoverPlacement
  /** Distance from the trigger, in pixels or as Floating UI offsets. */
  offset?: GhostPopoverOffsetOptions | boolean | undefined
  /**
   * Moves the content to the other side when it would overflow.
   * With `true`, it counts the last 8px before the edge as full.
   */
  flip?: boolean | GhostPopoverFlipOptions
  /**
   * Moves the content sideways to keep it in view.
   * With `true`, it stays 8px away from the edge.
   */
  shift?: boolean | GhostPopoverShiftOptions
  /** CSS positioning strategy. */
  strategy?: GhostPopoverStrategy
  /** Renders the content in `portalTo` instead of in place. */
  portal?: boolean
  /** Where the open content is rendered. */
  portalTo?: GhostPortalTarget
}

/** Template ref contract for GhostTreeSelect. */
export interface GhostTreeSelectExposed {
  /** Focuses the trigger. */
  focus: (options?: FocusOptions) => void
}

/** Template ref contract for the trigger, value and content parts. */
export interface GhostTreeSelectPartExposed {
  readonly element: HTMLElement | null
}

export const defaultGhostTreeSelectMessages: GhostTreeSelectMessages = {
  search: 'Search',
  tree: 'Options',
  loading: 'Loading',
  empty: 'No options',
  noMatches: 'No matches',
  matches: (count) => (count === 1 ? '1 match' : `${String(count)} matches`),
  required: 'Select a value.',
}

/** @internal Shared by the parts. Not exported from the package entry. */
export interface GhostTreeSelectContext extends ComboboxDialogContext {
  value: Readonly<Ref<string | undefined>>
  /** The chosen item, or `undefined` while it is not in `items`. */
  chosen: ComputedRef<TreeSelectNode | undefined>
  /** The label of the choice, or the last one known for it. */
  chosenLabel: ComputedRef<string | undefined>
  placeholder: ComputedRef<string | undefined>
  messages: ComputedRef<GhostTreeSelectMessages>
  searchable: ComputedRef<boolean>
  search: Ref<string>
  /** The text the rows were filtered with, `''` outside a search. */
  query: ComputedRef<string>
  loading: ComputedRef<boolean>
  rows: ComputedRef<readonly TreeSelectRow[]>
  matchCount: ComputedRef<number>
  /** Values of the open branches in the current view. */
  openBranches: ComputedRef<string[]>
  setExpanded: (expanded: string[]) => void
  onToggle: (payload: GhostTreeTogglePayload) => void
  /** Chooses an item, or opens or closes a branch with `leafOnly`. */
  activate: (value: string) => void
  slots: () => Readonly<GhostTreeSelectSlots>
}

export const ghostTreeSelectContextKey: InjectionKey<GhostTreeSelectContext> =
  Symbol('ghost-tree-select')
