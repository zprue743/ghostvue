import type { Placement, Strategy } from '@floating-ui/dom'
import type {
  Component,
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
} from 'vue'

import { resolvePopoverHtmlElement } from './ghost-popover'

/** @see resolvePopoverHtmlElement */
export const resolveSelectHtmlElement = resolvePopoverHtmlElement

/**
 * Id of the `role="listbox"` element inside the content with `contentId`.
 * The trigger's `aria-controls` must name the popup itself; the content root
 * is a presentational positioning wrapper.
 */
export function ghostSelectListboxId(contentId: string): string {
  return `${contentId}-listbox`
}

export type GhostSelectTriggerElement = string | Component
export type GhostSelectContentElement = string | Component
export type GhostSelectOptionElement = string | Component
export type GhostSelectGroupElement = string | Component
export type GhostSelectLabelElement = string | Component

export type GhostSelectPlacement = Placement
export type GhostSelectStrategy = Strategy

export type GhostSelectPadding =
  number | { top?: number; right?: number; bottom?: number; left?: number }

export type GhostSelectOffsetOptions =
  | number
  | { mainAxis?: number; crossAxis?: number; alignmentAxis?: number | null }

export interface GhostSelectFlipOptions {
  mainAxis?: boolean
  crossAxis?: boolean
  fallbackPlacements?: GhostSelectPlacement[]
  padding?: GhostSelectPadding
  boundary?: Element | Element[]
}

export interface GhostSelectShiftOptions {
  mainAxis?: boolean
  crossAxis?: boolean
  padding?: GhostSelectPadding
  boundary?: Element | Element[]
}

export interface GhostSelectOptionRecord {
  value: string
  textValue: string
  disabled: boolean
  getElement: () => HTMLElement | null
}

/**
 * Value accepted by `modelValue` / `defaultValue` for a root: a string in
 * single mode, a readonly string array with `multiple`.
 */
export type GhostSelectValueInput<Multiple extends boolean = false> =
  Multiple extends true ? readonly string[] : string

/**
 * Value emitted by `update:modelValue`: `string | undefined` in single mode,
 * a new receiver-owned `string[]` with `multiple` (never `undefined`).
 */
export type GhostSelectModelValue<Multiple extends boolean = false> =
  Multiple extends true ? string[] : string | undefined

/** Context fields shared by single and multiple roots. */
export interface GhostSelectContextBase {
  /**
   * The selection in model order with duplicates removed (first occurrence
   * kept); `[]` or one value in single mode. Value text, `aria-selected`, and
   * the form mirrors read this. May be the parent's controlled array itself,
   * so it is readonly.
   */
  selectedValues: ComputedRef<readonly string[]>
  isOpen: Ref<boolean>
  open: () => void
  close: () => void
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  placeholder: ComputedRef<string | undefined>
  /** Separator for the default multiple value text. @default ', ' */
  listSeparator: ComputedRef<string>
  defaultTriggerId: ComputedRef<string>
  defaultContentId: ComputedRef<string>
  triggerId: ComputedRef<string>
  contentId: ComputedRef<string>
  triggerElement: Ref<HTMLElement | null>
  contentElement: Ref<HTMLElement | null>
  triggerRegistered: Ref<boolean>
  openedAtMount: Ref<boolean>
  setTriggerElement: (element: HTMLElement | null) => void
  setContentElement: (element: HTMLElement | null) => void
  setTriggerId: (id: string | null) => void
  setContentId: (id: string | null) => void
  setTriggerRegistered: (registered: boolean) => void
  registerOption: (
    value: string,
    textValue: string,
    disabled: boolean,
    getElement: () => HTMLElement | null,
  ) => void
  unregisterOption: (value: string) => void
  setOptionDisabled: (value: string, disabled: boolean) => void
  setOptionTextValue: (value: string, textValue: string) => void
  /**
   * Single mode: selects `value` and closes. Multiple mode: toggles
   * membership and leaves the list open.
   */
  select: (value: string) => void
  isSelected: (value: string) => boolean
  isOptionDisabled: (value: string) => boolean
  optionOrder: ComputedRef<string[]>
  getOptionText: (value: string) => string | undefined
  handleTypeahead: (event: KeyboardEvent) => void
  focusOptionByValue: (value: string) => void
  focusFirstEnabledOption: (fromEnd?: boolean) => void
  /**
   * Set by the trigger when it opens the list: `true` when focus should
   * start on the last enabled option (ArrowUp) if nothing is selected.
   */
  openFocusFromEnd: Ref<boolean>
  labelVersion: Ref<number>
}

/** Context provided by a single-value root. */
export interface GhostSelectSingleContext extends GhostSelectContextBase {
  readonly multiple: false
  selectedValue: Ref<string | undefined>
}

/** Context provided by a `multiple` root. */
export interface GhostSelectMultipleContext extends GhostSelectContextBase {
  readonly multiple: true
  /** Readonly so the parent's array is never mutated or reassigned through the context. */
  selectedValue: Readonly<Ref<readonly string[]>>
  /**
   * Replaces the whole selection with a new, duplicate-free copy of `values`.
   * The given array is never stored or emitted, so a frozen or parent-owned
   * array is safe to pass.
   */
  replaceSelection: (values: readonly string[]) => void
}

/**
 * Select context, discriminated by the setup-fixed `multiple` flag. Narrow on
 * `ctx.multiple` before writing the selection.
 */
export type GhostSelectContext =
  GhostSelectSingleContext | GhostSelectMultipleContext

export const ghostSelectContextKey: InjectionKey<GhostSelectContext> =
  Symbol('ghost-select')

export interface GhostSelectTriggerExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

export interface GhostSelectContentExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

export interface GhostSelectOptionExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

export interface GhostSelectExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Overridable internal strings for {@link GhostSelect}. */
export interface GhostSelectMessages {
  /** Native constraint validation message when `required` and empty. @default 'Select a value.' */
  required?: string
  /** Joins option labels in the default multiple value text. @default ', ' */
  listSeparator?: string
}

export interface UseGhostSelectOptions<Multiple extends boolean = false> {
  /**
   * Selects the `string[]` model. Read once at setup; later changes are
   * ignored and reported with GHOST019 in development. Pass the matching
   * `Multiple` type argument, for example `useGhostSelect<true>(…)`.
   */
  multiple?: MaybeRefOrGetter<boolean | undefined>
  modelValue?: MaybeRefOrGetter<GhostSelectValueInput<Multiple> | undefined>
  defaultValue?: MaybeRefOrGetter<GhostSelectValueInput<Multiple> | undefined>
  open?: MaybeRefOrGetter<boolean | undefined>
  defaultOpen?: MaybeRefOrGetter<boolean | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  name?: MaybeRefOrGetter<string | undefined>
  form?: MaybeRefOrGetter<string | undefined>
  placeholder?: MaybeRefOrGetter<string | undefined>
  messages?: MaybeRefOrGetter<GhostSelectMessages | undefined>
  onValueChange?: (value: GhostSelectModelValue<Multiple>) => void
  onOpenChange?: (open: boolean) => void
  /** Single mode: the form mirror for custom validity. */
  getFormInput?: () => HTMLInputElement | null
  /**
   * Multiple mode: the rendered form mirrors in `formInputs` order, for
   * custom validity on the required-bearing mirror.
   */
  getFormInputs?: () => readonly HTMLInputElement[]
}
