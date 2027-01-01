import {
  isVNode,
  type Component,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
  type VNode,
} from 'vue'

import type { GhostTreeSelectItemOf } from './ghost-tree-select'
import { resolveTextDirection } from './text-direction'

/** Single (`string | undefined`) or multiple (`string[]`) selection. */
export type GhostTreeSelectionMode = 'single' | 'multiple'

/**
 * Committed selection. `string | undefined` in `'single'` mode and `string[]`
 * in `'multiple'` mode.
 */
export type GhostTreeValue = string | string[] | undefined

/**
 * Value emitted by `update:modelValue` for a {@link GhostTree}. Single mode
 * emits `undefined` only with `allowDeselect`. The conditional distributes, so
 * props that are only known at runtime give the union of the possible types.
 */
export type GhostTreeModelValue<
  Mode extends GhostTreeSelectionMode = 'single',
  Deselect extends boolean = false,
> = Mode extends 'multiple'
  ? string[]
  : Deselect extends true
    ? string | undefined
    : string

/** Writing direction used to map `ArrowRight` / `ArrowLeft`. */
export type GhostTreeDirection = 'ltr' | 'rtl'

/**
 * Pointer action of a {@link GhostTreeTrigger}: `'both'` selects and (for
 * branches with `expandOnClick`) toggles, `'toggle'` only toggles expansion,
 * `'select'` only selects.
 */
export type GhostTreeTriggerAction = 'both' | 'toggle' | 'select'

/** Valid `as` targets for {@link GhostTree}. */
export type GhostTreeElement = string | Component

/** Valid `as` targets for {@link GhostTreeItem}. */
export type GhostTreeItemElement = string | Component

/** Valid `as` targets for {@link GhostTreeTrigger}. */
export type GhostTreeTriggerElement = string | Component

/** Valid `as` targets for {@link GhostTreeGroup}. */
export type GhostTreeGroupElement = string | Component

/** Payload of the `select` event. `selected` is the requested next state. */
export interface GhostTreeSelectPayload {
  value: string
  selected: boolean
}

/** Payload of the `toggle` event. `expanded` is the requested next state. */
export interface GhostTreeTogglePayload {
  value: string
  expanded: boolean
}

/** Props for the {@link GhostTree} root component. */
export interface GhostTreeProps {
  /**
   * Tag name or component rendered for the `role="tree"` container.
   * @default 'ul'
   */
  as?: GhostTreeElement
  /**
   * Single or multiple selection. `'multiple'` sets `aria-multiselectable`.
   * @default 'single'
   */
  selectionMode?: GhostTreeSelectionMode
  /**
   * Controlled selection (`v-model`). Omit for uncontrolled mode.
   * @default undefined
   */
  modelValue?: GhostTreeValue
  /**
   * Initial uncontrolled selection.
   * @default undefined
   */
  defaultValue?: GhostTreeValue
  /**
   * Controlled expanded branch values (`v-model:expanded`). Omit for
   * uncontrolled mode.
   * @default undefined
   */
  expanded?: string[] | undefined
  /**
   * Initial expanded branch values when `expanded` is omitted.
   * @default []
   */
  defaultExpanded?: string[]
  /**
   * In `'single'` mode, re-activating the selected node clears the selection.
   * @default false
   */
  allowDeselect?: boolean
  /**
   * Items are checkboxes: they have `aria-checked` in place of
   * `aria-selected`. Needs `selectionMode="multiple"`.
   * @default false
   */
  checkable?: boolean
  /**
   * Pointer clicks on a branch row (or a `'both'` trigger) also toggle expansion.
   * @default true
   */
  expandOnClick?: boolean
  /**
   * `ArrowDown` / `ArrowUp` wrap at the ends of the visible node list.
   * @default false
   */
  loop?: boolean
  /**
   * Explicit writing direction. When omitted, the root's computed CSS
   * `direction`, or `'ltr'` during SSR.
   * @default undefined
   */
  dir?: GhostTreeDirection | undefined
  /**
   * Disables every interaction in the tree.
   * @default false
   */
  disabled?: boolean
}

/** Props passed to the {@link GhostTree} default slot. */
export interface GhostTreeSlotProps {
  /**
   * Current selection: a `string` or `undefined` in `'single'` mode, a
   * `string[]` in `'multiple'` mode.
   */
  modelValue: GhostTreeValue
  /** Values of the branches that are currently expanded. */
  expanded: string[]
  /**
   * Value of the item that most recently received focus, or `undefined`
   * before any item has been focused. Focus movement never changes the
   * selection or expansion.
   */
  focusedValue: string | undefined
  /** Whether the item with this value is selected. */
  isSelected: (value: string) => boolean
  /** Whether the branch with this value is expanded. */
  isExpanded: (value: string) => boolean
  /**
   * Runs the item's selection action, as `Enter` does: selects it, toggles it
   * in `'multiple'` mode, or clears it in `'single'` mode when
   * `allowDeselect` is set. Never changes expansion. Ignored for disabled
   * items.
   */
  select: (value: string) => void
  /**
   * Expands a collapsed branch or collapses an expanded one. Ignored for
   * disabled items.
   */
  toggleExpanded: (value: string) => void
  /**
   * Expands every collapsed, enabled sibling branch of the item with this
   * value in one `update:expanded` change, as the `*` key does.
   */
  expandAllSiblings: (value: string) => void
}

/** Methods and state exposed by a template ref to {@link GhostTree}. */
export interface GhostTreeExposed {
  /** Rendered `role="tree"` root element, or `null` before mount. */
  readonly element: HTMLElement | null
  /** Focuses the current roving tab stop item, if any. */
  focus(options?: FocusOptions): void
  /**
   * Calls `blur()` on the root element. Keyboard focus normally rests on a
   * `GhostTreeItem`, so use that item's ref to move focus off an item.
   */
  blur(): void
}

/** Props for {@link GhostTreeItem}. */
export interface GhostTreeItemProps {
  /**
   * Tag name or component rendered for the `role="treeitem"` node.
   * @default 'li'
   */
  as?: GhostTreeItemElement
  /** Unique, stable key used in `modelValue`, `expanded`, and focus tracking. */
  value: string
  /**
   * Disables selection, expansion, and roving focus for this node only.
   * @default false
   */
  disabled?: boolean
  /**
   * Explicit typeahead label. Defaults to the trigger text, or the item's own
   * text excluding nested groups.
   * @default undefined
   */
  textValue?: string | undefined
  /**
   * The item is partly checked. Only has an effect in a `checkable` tree, where
   * it wins over the model for display.
   * @default false
   */
  indeterminate?: boolean
}

/** Checkbox state of an item in a `checkable` tree, as in `aria-checked`. */
export type GhostTreeCheckedState = 'true' | 'false' | 'mixed'

/** Props passed to the {@link GhostTreeItem} default slot. */
export interface GhostTreeItemSlotProps {
  /** The item is selected. */
  selected: boolean
  /** The item is partly checked. Always `false` without `checkable`. */
  indeterminate: boolean
  /** The item's group is open. */
  expanded: boolean
  /** The item holds DOM focus. */
  focused: boolean
  /** The item or its tree is disabled. */
  disabled: boolean
  /** The item has a group to open. */
  expandable: boolean
  /** 1-based depth in the tree. */
  level: number
  /** Selects the item, as activating it does. */
  select: () => void
  /** Opens or closes the item's group. */
  toggle: () => void
}

/** Methods and state exposed by a template ref to {@link GhostTreeItem}. */
export interface GhostTreeItemExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Props for {@link GhostTreeTrigger}. */
export interface GhostTreeTriggerProps {
  /**
   * Tag name or component for the non-focusable row or disclosure target.
   * @default 'span'
   */
  as?: GhostTreeTriggerElement
  /**
   * Pointer click behavior.
   * @default 'both'
   */
  action?: GhostTreeTriggerAction
  /**
   * Local disable flag, combined with the item and root `disabled`.
   * @default false
   */
  disabled?: boolean
}

/** Props passed to the {@link GhostTreeTrigger} default slot. */
export interface GhostTreeTriggerSlotProps {
  /** The item is selected. */
  selected: boolean
  /** The item is partly checked. Always `false` without `checkable`. */
  indeterminate: boolean
  /** The item's group is open. */
  expanded: boolean
  /** The item or its tree is disabled. */
  disabled: boolean
  /** The item has a group to open. */
  expandable: boolean
  /** 1-based depth in the tree. */
  level: number
  /** Selects the item, as activating it does. */
  select: () => void
  /** Opens or closes the item's group. */
  toggle: () => void
}

/**
 * Methods and state exposed by a template ref to {@link GhostTreeTrigger}.
 * `focus()` delegates to the owning `role="treeitem"` element.
 */
export interface GhostTreeTriggerExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Props for {@link GhostTreeGroup}. */
export interface GhostTreeGroupProps {
  /**
   * Tag name or component rendered for the `role="group"` child container.
   * @default 'ul'
   */
  as?: GhostTreeGroupElement
  /**
   * Skips themed height transitions (`data-animation="off"`).
   * @default false
   */
  disableAnimation?: boolean
}

/** Methods and state exposed by a template ref to {@link GhostTreeGroup}. */
export interface GhostTreeGroupExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/**
 * A mounted `GhostTreeItem` as seen by {@link useGhostTree}. Getters keep the
 * registry free of reactive copies: the composable reads current prop values
 * and DOM elements only when it needs them (navigation, typeahead, recovery).
 */
export interface GhostTreeNodeRecord {
  readonly value: string
  /** Value of the closest ancestor `GhostTreeItem`, or `undefined` at root level. */
  readonly parentValue: string | undefined
  getElement: () => HTMLElement | null
  /** The item's own `disabled` prop (the root flag is applied separately). */
  isDisabled: () => boolean
  /** `true` once a `GhostTreeGroup` belongs to the item. */
  isExpandable: () => boolean
  /** Label used by printable-character typeahead. */
  getTextValue: () => string
}

/**
 * One item of a {@link GhostTreeVirtualItems}, in the shape of the items of
 * GhostTreeSelect. Extend it with the fields that the slot shows.
 */
export interface GhostTreeVirtualItem {
  /** Stable key, unique in the whole tree. */
  readonly value: string
  /** Shown by default, and used when typing to find an item. */
  readonly label: string
  readonly disabled?: boolean
  readonly children?: readonly GhostTreeVirtualItem[]
  /** The item has children that are not in `children` yet. */
  readonly hasChildren?: boolean
  /** Its children are being loaded. */
  readonly loading?: boolean
}

/** Props for {@link GhostTreeVirtualItems}. */
export interface GhostTreeVirtualItemsProps<
  TItem extends GhostTreeVirtualItem = GhostTreeVirtualItem,
> {
  /** The root items in order. The array is not changed. */
  items: readonly TItem[]
  /**
   * Values of partly checked items. Only has an effect in a `checkable` tree.
   * @default []
   */
  indeterminate?: readonly string[]
  /**
   * Rows mounted past each edge of the visible ones, at least 1.
   * @default 5
   */
  overscan?: number
}

/** Slot props of {@link GhostTreeVirtualItems}. */
export interface GhostTreeVirtualItemSlotProps<
  TItem extends GhostTreeVirtualItem = GhostTreeVirtualItem,
> extends GhostTreeItemSlotProps {
  /** The item of this row. */
  item: GhostTreeSelectItemOf<TItem>
}

/** Methods exposed by a template ref to {@link GhostTreeVirtualItems}. */
export interface GhostTreeVirtualItemsExposed {
  /**
   * Scrolls the least distance that shows the row, without moving focus.
   * Returns `false` if the item is unknown or inside a closed branch.
   */
  scrollToItem: (value: string) => boolean
}

/** Options for {@link useGhostTree}. */
export interface UseGhostTreeOptions {
  selectionMode?: MaybeRefOrGetter<GhostTreeSelectionMode | undefined>
  modelValue?: MaybeRefOrGetter<GhostTreeValue>
  defaultValue?: MaybeRefOrGetter<GhostTreeValue>
  expanded?: MaybeRefOrGetter<string[] | undefined>
  defaultExpanded?: MaybeRefOrGetter<string[] | undefined>
  allowDeselect?: MaybeRefOrGetter<boolean | undefined>
  loop?: MaybeRefOrGetter<boolean | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  dir?: MaybeRefOrGetter<GhostTreeDirection | undefined>
  /** Tree root element; used to resolve the inherited writing direction. */
  rootElement?: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** Called with the new value. */
  onValueChange?: (value: GhostTreeValue) => void
  /** Called with the expanded values. */
  onExpandedChange?: (expanded: string[]) => void
  /** Called when a person selects an item. */
  onSelect?: (payload: GhostTreeSelectPayload) => void
  /** Called when a person expands or collapses an item. */
  onToggle?: (payload: GhostTreeTogglePayload) => void
}

/** Reactive state and helpers returned by {@link useGhostTree}. */
export interface UseGhostTreeReturn {
  /** Authoritative committed selection (controlled prop or internal state). */
  modelValue: ComputedRef<GhostTreeValue>
  /** Authoritative expanded branch values. */
  expanded: ComputedRef<string[]>
  /** Value of the item that owns (or last owned) keyboard focus. */
  focusedValue: Ref<string | undefined>
  /** Value of the single item that renders `tabindex="0"`. */
  tabStopValue: ComputedRef<string | undefined>
  /** Effective writing direction (`'ltr'` during SSR unless explicit). */
  dir: ComputedRef<GhostTreeDirection>
  disabled: ComputedRef<boolean>
  isSelected: (value: string) => boolean
  isExpanded: (value: string) => boolean
  /** Root or item `disabled`. */
  isDisabled: (value: string) => boolean
  select: (value: string) => void
  /** Expands or collapses the item with this value. */
  setExpanded: (value: string, expanded: boolean) => void
  toggleExpanded: (value: string) => void
  expandAllSiblings: (value: string) => void
  /** Registers a node; returns the matching unregister function. */
  registerNode: (record: GhostTreeNodeRecord) => () => void
  /** Moves `focusedValue` (and DOM focus when mounted) to `value`. */
  focusNode: (value: string, options?: FocusOptions) => boolean
  /** Root keydown handler implementing the APG Tree View keyboard contract. */
  handleKeydown: (event: KeyboardEvent) => void
  /** Root focusin handler that tracks the focused item. */
  handleFocusIn: (event: FocusEvent) => void
  /** Visible enabled values in rendered document order. */
  getNavigableValues: () => string[]
}

/** Context shared from {@link GhostTree} with every descendant part. */
export interface GhostTreeContext {
  tree: UseGhostTreeReturn
  expandOnClick: ComputedRef<boolean>
  /** Items are checkboxes: `checkable` in `'multiple'` mode. */
  checkable: ComputedRef<boolean>
  /** Place of an item in a {@link GhostTreeVirtualItems}. */
  getRow?: (value: string) => GhostTreeVirtualRow | undefined
}

/** What an item without nested markup knows from the data. */
export interface GhostTreeVirtualRow {
  readonly level: number
  readonly isExpandable: () => boolean
}

/**
 * Context shared from a {@link GhostTreeItem} with its own trigger(s), group,
 * and nested items (which read it as their parent).
 */
export interface GhostTreeItemContext {
  value: ComputedRef<string>
  level: ComputedRef<number>
  element: ComputedRef<HTMLElement | null>
  /** `false` for a partly checked item, whatever the model holds. */
  selected: ComputedRef<boolean>
  /** Checkbox state, or `undefined` when the tree is not `checkable`. */
  checked: ComputedRef<GhostTreeCheckedState | undefined>
  expanded: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  expandable: ComputedRef<boolean>
  /** Effective `role="group"` id used by `aria-controls`. */
  groupId: ComputedRef<string>
  /** Effective labelling trigger id, when a labelling trigger exists. */
  labelTriggerId: ComputedRef<string | undefined>
  /** Item-generated id for the first labelling trigger. */
  defaultTriggerId: ComputedRef<string>
  /** Item-generated id for the group. */
  defaultGroupId: ComputedRef<string>
  /**
   * Registers a labelling trigger (`action` other than `'toggle'`). Returns
   * `true` when it is the first one and should use `defaultTriggerId`.
   */
  registerLabelTrigger: (token: symbol, id: () => string) => boolean
  unregisterLabelTrigger: (token: symbol) => void
  registerGroup: (token: symbol, id: () => string) => void
  unregisterGroup: (token: symbol) => void
  select: () => void
  toggle: () => void
  /** Pointer activation shared by the item row and its triggers. */
  activate: (action: GhostTreeTriggerAction) => void
}

export const ghostTreeContextKey: InjectionKey<GhostTreeContext> =
  Symbol('ghost-tree')

/** The item context with what only the package's own parts read. */
export interface TreeItemInjection extends GhostTreeItemContext {
  /** See `useOpeningMark`. */
  opening: Readonly<Ref<boolean>>
}

export const ghostTreeItemContextKey: InjectionKey<TreeItemInjection> =
  Symbol('ghost-tree-item')

/** Component `name` shared by the headless and themed tree parts. */
export const GHOST_TREE_GROUP_NAME = 'GhostTreeGroup'
export const GHOST_TREE_TRIGGER_NAME = 'GhostTreeTrigger'

/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el` so themed wrappers resolve to
 * their inner element).
 */
export function resolveTreeHtmlElement(target: unknown): HTMLElement | null {
  if (typeof HTMLElement === 'undefined') {
    return null
  }
  if (target instanceof HTMLElement) {
    return target
  }
  if (typeof target === 'object' && target !== null) {
    if ('element' in target && target.element instanceof HTMLElement) {
      return target.element
    }
    if ('$el' in target && target.$el instanceof HTMLElement) {
      return target.$el
    }
  }
  return null
}

/**
 * Resolves the effective writing direction for a tree, SSR-safe.
 *
 * Priority: explicit `dir`, then the computed CSS `direction` of `element` (or
 * of `<html>` when no element is given), then `'ltr'`.
 */
export function resolveTreeDir(
  explicitDir: GhostTreeDirection | undefined,
  element?: HTMLElement | null,
): GhostTreeDirection {
  const target =
    element ??
    (typeof document === 'undefined' ? null : document.documentElement)
  return resolveTextDirection(target, explicitDir)
}

/** Structure of one item's direct slot output, read before the item renders. */
export interface GhostTreeItemSlotStructure {
  hasGroup: boolean
  /** Consumer `id` on the first group, if any. */
  groupId: string | undefined
  hasLabelTrigger: boolean
  /** Consumer `id` on the first labelling trigger, if any. */
  labelTriggerId: string | undefined
}

function componentName(type: unknown): string | undefined {
  if (typeof type !== 'object' || type === null) {
    return undefined
  }
  if ('name' in type && typeof type.name === 'string') {
    return type.name
  }
  if ('__name' in type && typeof type.__name === 'string') {
    return type.__name
  }
  return undefined
}

function readStringProp(vnode: VNode, key: string): string | undefined {
  const value: unknown = vnode.props?.[key]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/**
 * Scans the vnodes an item is about to render for its own `GhostTreeGroup`
 * and labelling `GhostTreeTrigger`.
 *
 * Why: an item's attributes (`aria-expanded`, `aria-controls`,
 * `aria-labelledby`) are serialized before its child parts run `setup()`, so
 * runtime registration alone cannot produce them in server-rendered HTML.
 * Reading the slot's vnode types gives the same answer on the server and in
 * the hydration render, while registration stays the client source of truth
 * (it also covers parts hidden inside consumer wrapper components, which this
 * shallow scan cannot see). Matching is by component name so the themed
 * wrappers in `@ghostvue/themes` are recognized too. The scan descends
 * through elements and fragments but never into component slots, so nested
 * items and their parts are not mistaken for this item's own.
 */
export function scanTreeItemSlot(
  nodes: readonly unknown[] | undefined,
): GhostTreeItemSlotStructure {
  const result: GhostTreeItemSlotStructure = {
    hasGroup: false,
    groupId: undefined,
    hasLabelTrigger: false,
    labelTriggerId: undefined,
  }
  const visit = (items: readonly unknown[]): void => {
    for (const item of items) {
      if (Array.isArray(item)) {
        visit(item)
        continue
      }
      if (!isVNode(item)) {
        continue
      }
      const name = componentName(item.type)
      if (name === GHOST_TREE_GROUP_NAME) {
        if (!result.hasGroup) {
          result.hasGroup = true
          result.groupId = readStringProp(item, 'id')
        }
        continue
      }
      if (name === GHOST_TREE_TRIGGER_NAME) {
        if (!result.hasLabelTrigger && item.props?.['action'] !== 'toggle') {
          result.hasLabelTrigger = true
          result.labelTriggerId = readStringProp(item, 'id')
        }
        continue
      }
      if (name === undefined && Array.isArray(item.children)) {
        visit(item.children)
      }
    }
  }
  if (nodes) {
    visit(nodes)
  }
  return result
}
