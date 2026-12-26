import {
  isVNode,
  type Component,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from 'vue'

/**
 * Value accepted by `modelValue` / `defaultValue` for a {@link GhostListbox}
 * root: `string` in single mode, `readonly string[]` in multiple mode.
 */
export type GhostListboxValueInput<Multiple extends boolean = false> =
  Multiple extends true ? readonly string[] : string

/** Value emitted by `update:modelValue` for a {@link GhostListbox} root. */
export type GhostListboxModelValue<Multiple extends boolean = false> =
  Multiple extends true ? string[] : string | undefined

/**
 * Multiple mode only: what a plain click or tap does. `'toggle'` adds or
 * removes the option; `'replace'` makes it the only selected option.
 */
export type GhostListboxSelectionBehavior = 'toggle' | 'replace'

/** Which arrow keys move focus; rendered as `aria-orientation`. */
export type GhostListboxOrientation = 'vertical' | 'horizontal'

/** Host elements accepted by the {@link GhostListbox} root. */
export type GhostListboxElement = 'div' | 'ul' | 'ol'

/** Valid `as` targets for {@link GhostListboxOption}. */
export type GhostListboxOptionElement = string

/** Valid `as` targets for {@link GhostListboxGroup}. */
export type GhostListboxGroupElement = string | Component

/** Valid `as` targets for {@link GhostListboxLabel}. */
export type GhostListboxLabelElement = string | Component

/** Props accepted by {@link GhostListbox}. */
export interface GhostListboxProps<Multiple extends boolean = false> {
  /**
   * Host element. Options inside a `ul` / `ol` root use `as="li"`; groups
   * are supported only with the default `div`.
   * @default 'div'
   */
  as?: GhostListboxElement
  /**
   * Multiple selection (`string[]` model). Read once at setup.
   * @default false
   */
  // The SFC compiler needs the explicit boolean to cast a bare attribute to true.
  multiple?: Multiple & boolean
  /** Controlled selection. `undefined` is uncontrolled. */
  modelValue?: GhostListboxValueInput<Multiple> | undefined
  /** Initial selection in uncontrolled mode. Copied at setup. */
  defaultValue?: GhostListboxValueInput<Multiple> | undefined
  /**
   * Single mode only: arrow keys, `Home` / `End`, and typeahead also select
   * the newly focused option.
   * @default false
   */
  selectionFollowsFocus?: boolean
  /**
   * Multiple mode only: what a plain click or tap does.
   * @default 'toggle'
   */
  selectionBehavior?: GhostListboxSelectionBehavior
  /**
   * Which arrow keys move focus. Horizontal arrows follow reading direction.
   * @default 'vertical'
   */
  orientation?: GhostListboxOrientation
  /**
   * Arrow keys wrap from the last option to the first and back.
   * @default false
   */
  loop?: boolean
  /**
   * Disables every option. The selection stays visible and unchanged.
   * @default false
   */
  disabled?: boolean
}

/** Props passed to the {@link GhostListbox} default slot. */
export interface GhostListboxSlotProps {
  /** Current selection in model order, duplicates removed. */
  selectedValues: readonly string[]
  /** Value of the tab-stop option, or `undefined` when the root is the stop. */
  activeValue: string | undefined
}

/** Methods and state exposed by a template ref to {@link GhostListbox}. */
export interface GhostListboxExposed {
  /**
   * The `role="listbox"` host after mount, or `null` before mount and after
   * unmount.
   */
  readonly element: HTMLElement | null
  /** Focuses the current tab stop (the active option, or the root). */
  focus(options?: FocusOptions): void
  /**
   * Moves the tab stop and DOM focus to the option with `value` and scrolls
   * it into view (`block: 'nearest'`) unless `options.preventScroll` is set.
   * Returns `false` when that option is not mounted or is disabled. Never
   * changes the selection.
   */
  focusOption(value: string, options?: FocusOptions): boolean
  /**
   * Removes DOM focus from whichever element inside the listbox holds it
   * (usually the active option). Does nothing when focus is elsewhere.
   */
  blur(): void
}

/** Props accepted by {@link GhostListboxOption}. */
export interface GhostListboxOptionProps {
  /**
   * Host element. Use `li` inside a `ul` / `ol` root.
   * @default 'div'
   */
  as?: GhostListboxOptionElement
  /** Identity of the option. Unique within the root; `''` is unsupported. */
  value: string
  /**
   * Text used for typeahead. Defaults to the option's trimmed text content.
   * @default undefined
   */
  textValue?: string | undefined
  /**
   * The option cannot be focused or selected. A selected disabled option
   * stays selected.
   * @default false
   */
  disabled?: boolean
}

/** Props passed to the {@link GhostListboxOption} default slot. */
export interface GhostListboxOptionSlotProps {
  /** The option is selected. */
  selected: boolean
  /** The option or its listbox is disabled. */
  disabled: boolean
  /** The option is the listbox's tab stop. */
  active: boolean
  /** The option holds DOM focus. */
  focused: boolean
}

/** Methods and state exposed by a template ref to {@link GhostListboxOption}. */
export interface GhostListboxOptionExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Props accepted by {@link GhostListboxGroup}. */
export interface GhostListboxGroupProps {
  /**
   * Host element for the `role="group"` container.
   * @default 'div'
   */
  as?: GhostListboxGroupElement
}

/** Methods and state exposed by a template ref to {@link GhostListboxGroup}. */
export interface GhostListboxGroupExposed {
  readonly element: HTMLElement | null
}

/** Props accepted by {@link GhostListboxLabel}. */
export interface GhostListboxLabelProps {
  /**
   * Host element for the group label.
   * @default 'div'
   */
  as?: GhostListboxLabelElement
}

/** Methods and state exposed by a template ref to {@link GhostListboxLabel}. */
export interface GhostListboxLabelExposed {
  readonly element: HTMLElement | null
}

/**
 * A mounted option as the listbox registry sees it. Getters read current
 * prop values and DOM nodes only when navigation, ranges, or typeahead need
 * them, so the registry holds no reactive copies.
 * @internal
 */
export interface ListboxOptionRecord {
  readonly value: string
  getElement: () => HTMLElement | null
  /** The option's own `disabled` prop (the root flag is applied separately). */
  isDisabled: () => boolean
  getTextValue: () => string
}

/**
 * State the root shares with its parts. Internal: not exported from the
 * package entry.
 * @internal
 */
export interface ListboxContext {
  readonly multiple: boolean
  readonly hostTag: ComputedRef<string>
  readonly disabled: ComputedRef<boolean>
  readonly activeValue: ComputedRef<string | undefined>
  readonly focusedValue: Ref<string | undefined>
  isSelected: (value: string) => boolean
  /** Root, own, or duplicate-value disabled. */
  isOptionDisabled: (value: string, record: ListboxOptionRecord) => boolean
  registerOption: (record: ListboxOptionRecord) => () => void
  /** Bumps the registry after an option element mounts. */
  notifyOptionMounted: () => void
}

/** @internal */
export const ghostListboxContextKey: InjectionKey<ListboxContext> =
  Symbol('ghost-listbox')

/**
 * Label registration a {@link GhostListboxGroup} offers its label.
 * @internal
 */
export interface ListboxGroupContext {
  readonly defaultLabelId: ComputedRef<string>
  registerLabel: (id: () => string) => () => void
}

/** @internal */
export const ghostListboxGroupContextKey: InjectionKey<ListboxGroupContext> =
  Symbol('ghost-listbox-group')

/**
 * Resolves a DOM element from either a raw element or a component ref
 * (preferring exposed `.element` over `.$el` so themed wrappers resolve to
 * their inner element).
 */
export function resolveListboxHtmlElement(target: unknown): HTMLElement | null {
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

/** Component `name` shared by the headless and themed label parts. */
export const GHOST_LISTBOX_LABEL_NAME = 'GhostListboxLabel'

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

/**
 * Finds a `GhostListboxLabel` among a group's slot vnodes, descending through
 * elements and fragments but not into other components. Matching is by
 * component name, so the themed wrapper is recognized too.
 * @internal
 */
export function findListboxLabelInSlot(nodes: unknown): {
  found: boolean
  id: string | undefined
} {
  const visit = (
    items: readonly unknown[],
  ): { found: boolean; id: string | undefined } | undefined => {
    for (const item of items) {
      if (Array.isArray(item)) {
        const nested = visit(item)
        if (nested) return nested
        continue
      }
      if (!isVNode(item)) {
        continue
      }
      const name = componentName(item.type)
      if (name === GHOST_LISTBOX_LABEL_NAME) {
        const id: unknown = item.props?.['id']
        return {
          found: true,
          id: typeof id === 'string' && id.length > 0 ? id : undefined,
        }
      }
      if (name === undefined && Array.isArray(item.children)) {
        const nested = visit(item.children)
        if (nested) return nested
      }
    }
    return undefined
  }
  return (
    (Array.isArray(nodes) ? visit(nodes) : undefined) ?? {
      found: false,
      id: undefined,
    }
  )
}
