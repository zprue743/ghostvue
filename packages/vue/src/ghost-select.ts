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

/** Value accepted by `modelValue` / `defaultValue` for a {@link GhostSelect} root. */
export type GhostSelectValueInput<Multiple extends boolean = false> =
  Multiple extends true ? readonly string[] : string

/**
 * Value emitted by `update:modelValue` for a {@link GhostSelect} root.
 *
 * `Seed` is the type of `defaultValue`. A scalar select emits `undefined` only
 * when a native form reset runs with no string `defaultValue`, so a string
 * seed narrows the scalar payload to `string`. The conditional distributes, so
 * a `string | undefined` seed keeps `string | undefined`.
 */
export type GhostSelectModelValue<
  Multiple extends boolean = false,
  Seed = undefined,
> = Multiple extends true
  ? string[]
  : Seed extends string
    ? string
    : string | undefined

/** Props accepted by {@link GhostSelect}. */
export interface GhostSelectProps<
  Multiple extends boolean = false,
  Seed extends GhostSelectValueInput<Multiple> | undefined =
    GhostSelectValueInput<Multiple> | undefined,
> {
  /** Enables multiple-value selection in `string[]`. Read once at setup. @default false */
  // The SFC compiler needs the explicit boolean to cast a bare attribute to true.
  multiple?: Multiple & boolean
  /**
   * Controlled selected value. An initial `undefined` is uncontrolled. In
   * single mode, a later `undefined` clears the selection.
   */
  modelValue?: GhostSelectValueInput<Multiple> | undefined
  /**
   * Initial value when uncontrolled. Native form reset restores it in
   * controlled mode too. A string `defaultValue` narrows the scalar
   * `update:modelValue` payload to `string`, because the select can then never
   * emit `undefined`.
   */
  // `Seed` already includes `undefined` when the caller's type does. Adding
  // `| undefined` here would let inference drop it from a bound
  // `string | undefined` and narrow the payload unsoundly.
  defaultValue?: Seed
  /** Visually hidden submit input `name`. */
  name?: string | undefined
  /** External `<form>` id to associate with. */
  form?: string | undefined
  /** Disables trigger and options; omits value from submit. @default false */
  disabled?: boolean
  /** Native constraint validation when `name` is set. @default false */
  required?: boolean
  /** Sets `aria-invalid` on the trigger. @default false */
  invalid?: boolean
  /** Controlled listbox open state. */
  open?: boolean | undefined
  /** Initial open state when `open` is omitted. @default false */
  defaultOpen?: boolean
  /** Placeholder text when nothing is selected. */
  placeholder?: string | undefined
  /** Overridable internal strings (`required` message, `listSeparator`). */
  messages?: GhostSelectMessages | undefined
  /**
   * Label of a chosen value while no mounted option has it, such as on the
   * server or before a `lazy` list first opens. Called for each chosen value
   * whenever the labels are worked out, so keep it fast. Return `undefined`
   * for a value you cannot name.
   */
  getLabel?: ((value: string) => string | undefined) | undefined
}

/** Scoped slot props passed to {@link GhostSelectValue}'s default slot. */
export interface GhostSelectValueSlotProps {
  values: readonly string[]
  labels: readonly string[]
}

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

export interface GhostSelectContextBase {
  isOpen: Ref<boolean>
  open: () => void
  close: () => void
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  placeholder: ComputedRef<string | undefined>
  messages: ComputedRef<GhostSelectMessages | undefined>
  selectedValues: ComputedRef<readonly string[]>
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
  select: (value: string) => void
  isSelected: (value: string) => boolean
  isOptionDisabled: (value: string) => boolean
  optionOrder: ComputedRef<string[]>
  getOptionText: (value: string) => string | undefined
  handleTypeahead: (event: KeyboardEvent) => boolean
  focusOptionByValue: (value: string) => void
  focusFirstEnabledOption: (fromEnd?: boolean) => void
  /**
   * Set by the trigger when it opens the list: `true` when focus should
   * start on the last enabled option (ArrowUp) if nothing is selected.
   */
  openFocusFromEnd: Ref<boolean>
  labelVersion: Ref<number>
  /**
   * Whether a `lazy` list has not created its options yet. The content sets
   * it in development only, for a warning.
   */
  optionsPending: Ref<boolean>
}

export interface GhostSelectSingleContext extends GhostSelectContextBase {
  readonly multiple: false
  selectedValue: Ref<string | undefined>
}

export interface GhostSelectMultipleContext extends GhostSelectContextBase {
  readonly multiple: true
  selectedValue: Readonly<Ref<readonly string[]>>
  replaceSelection: (values: readonly string[]) => void
}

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
  /** Separator joining selected option labels in multiple mode. @default ', ' */
  listSeparator?: string
}

interface GhostSelectStateOptions<Multiple extends boolean> {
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
  /** Label of a chosen value while no registered option has it. */
  getLabel?: ((value: string) => string | undefined) | undefined
  /** Called with the new value, or a new array of values in multiple mode. */
  onValueChange?: (value: GhostSelectModelValue<Multiple>) => void
  /** Called when the select opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** The rendered hidden input, in single mode. */
  getFormInput?: () => HTMLInputElement | null
  /** The rendered hidden inputs, in multiple mode. */
  getFormInputs?: () => readonly (HTMLInputElement | null)[]
}

/** The runtime flag must be present when the return type promises an array. */
export type UseGhostSelectOptions<Multiple extends boolean = false> =
  GhostSelectStateOptions<Multiple> &
    (
      | { multiple: MaybeRefOrGetter<Multiple> }
      | (false extends Multiple
          ? { multiple?: MaybeRefOrGetter<Multiple | undefined> }
          : never)
    )
