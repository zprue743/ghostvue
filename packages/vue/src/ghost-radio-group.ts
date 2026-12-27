import type {
  Component,
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
} from 'vue'

export type GhostRadioGroupOrientation = 'horizontal' | 'vertical'

/** Valid `as` targets for {@link GhostRadioGroup}. */
export type GhostRadioGroupElement = string | Component

/** Props for {@link GhostRadioGroup}. */
export interface GhostRadioGroupProps {
  /**
   * Controlled selected value. Omit for uncontrolled mode. Once it has held a
   * value, `undefined` means that nothing is chosen.
   * @default undefined
   */
  modelValue?: string | undefined
  /**
   * Initial selected value when `modelValue` is omitted. Form reset restores
   * this captured seed.
   * @default undefined
   */
  defaultValue?: string | undefined
  /** Shared native `name` for item inputs. */
  name?: string | undefined
  /** Disables the whole group. */
  disabled?: boolean
  /** Required semantics propagated to item inputs. */
  required?: boolean
  /** Invalid semantics for Field integration (`aria-invalid` on root). */
  invalid?: boolean
  /**
   * Layout and roving arrow-key orientation.
   * @default 'vertical'
   */
  orientation?: GhostRadioGroupOrientation
  /**
   * Root host element.
   * @default 'fieldset'
   */
  as?: GhostRadioGroupElement
}

/** Props for {@link GhostRadioGroupItem}. */
export interface GhostRadioGroupItemProps {
  /** Option value; must be unique within the group. */
  value: string
  /** Disables this option only. */
  disabled?: boolean
}

/**
 * Props for {@link GhostRadioCard}, a card-shaped member of
 * {@link GhostRadioGroup}. Other attributes go to the inner radio input, except
 * `class`, `style` and `data-visual-state`, which stay on the `<label>` root.
 */
export interface GhostRadioCardProps {
  /**
   * Option value, passed to the inner radio. Stable, unique in the group, and
   * the submitted value.
   */
  value: string
  /**
   * Disables this card. The card is also disabled when the group is.
   * @default false
   */
  disabled?: boolean
}

/** Methods exposed by {@link GhostRadioGroup}. */
export interface GhostRadioGroupExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Methods exposed by {@link GhostRadioGroupItem}. */
export interface GhostRadioGroupItemExposed {
  readonly element: HTMLInputElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Members exposed from a template ref to {@link GhostRadioCard}. */
export interface GhostRadioCardExposed {
  /** The `<label>` card root after mount, or `null` before mount. */
  readonly element: HTMLLabelElement | null
  /** The inner radio input after mount, or `null` before mount. */
  readonly inputElement: HTMLInputElement | null
  /** Focuses the inner radio. A disabled radio does not take focus. */
  focus(options?: FocusOptions): void
  /** Blurs the inner radio. */
  blur(): void
}

/** Options for {@link useGhostRadioGroup}. */
export interface UseGhostRadioGroupOptions {
  modelValue?: MaybeRefOrGetter<string | undefined>
  defaultValue?: MaybeRefOrGetter<string | undefined>
  name?: MaybeRefOrGetter<string | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  orientation?: MaybeRefOrGetter<GhostRadioGroupOrientation | undefined>
  /** Called with the new value. */
  onValueChange?: (value: string) => void
}

/** Reactive state returned by {@link useGhostRadioGroup}. */
export interface UseGhostRadioGroupReturn {
  /** The selected value. */
  selectedValue: Ref<string | undefined>
  name: ComputedRef<string>
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  orientation: ComputedRef<GhostRadioGroupOrientation>
  /** Selects the radio with this value. */
  select: (value: string) => void
  /** Whether the radio with this value is selected. */
  isSelected: (value: string) => boolean
  /** Whether the item with this value is disabled. */
  isItemDisabled: (value: string) => boolean
  /** Adds an item. Call it when the item mounts. */
  registerItem: (
    value: string,
    disabled: boolean,
    getElement: () => HTMLInputElement | null,
  ) => void
  /** Updates whether a registered item is disabled. */
  setItemDisabled: (value: string, disabled: boolean) => void
  /**
   * Pass the `getElement` the item registered with, so that an item which no
   * longer owns the value cannot remove the one that does.
   */
  unregisterItem: (
    value: string,
    getElement?: () => HTMLInputElement | null,
  ) => void
  /** Sets the checked state of a radio element back to the group value. */
  restoreItemDom: (value: string) => void
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
  /** Changes whenever a registered item changes. Read it in a computed that depends on the items. */
  registryVersion: Ref<number>
}

/** Shared context between radio group parts. */
export interface GhostRadioGroupContext {
  readonly selectedValue: Ref<string | undefined>
  name: ComputedRef<string>
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  select: (value: string) => void
  isSelected: (value: string) => boolean
  isItemDisabled: (value: string) => boolean
  registerItem: (
    value: string,
    disabled: boolean,
    getElement: () => HTMLInputElement | null,
  ) => void
  setItemDisabled: (value: string, disabled: boolean) => void
  /**
   * Pass the `getElement` the item registered with, so that an item which no
   * longer owns the value cannot remove the one that does.
   */
  unregisterItem: (
    value: string,
    getElement?: () => HTMLInputElement | null,
  ) => void
  restoreItemDom: (value: string) => void
  registryVersion: Ref<number>
}

export const ghostRadioGroupContextKey: InjectionKey<GhostRadioGroupContext> =
  Symbol('ghost-radio-group')
