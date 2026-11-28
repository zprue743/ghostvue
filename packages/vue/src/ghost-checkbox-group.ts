import type {
  Component,
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
} from 'vue'

/** Valid `as` targets for {@link GhostCheckboxGroup}. */
export type GhostCheckboxGroupElement = string | Component

/** Props for {@link GhostCheckboxGroup}. */
export interface GhostCheckboxGroupProps<TValue extends string> {
  /**
   * Controlled selection. `undefined` is uncontrolled. `[]` is a defined
   * empty selection. Accepts readonly and frozen arrays; never mutated.
   */
  modelValue?: readonly TValue[] | undefined
  /**
   * Uncontrolled seed and form-reset baseline. Shallow-copied once at setup;
   * later prop changes and later mutation of the passed array are ignored.
   * @default []
   */
  defaultValue?: readonly TValue[]
  /**
   * Native `name` applied to every member input. Without a group `name`,
   * members without their own `name` submit nothing.
   */
  name?: string | undefined
  /**
   * Disables every member input natively. On a `fieldset` root it also sets
   * the native `disabled` attribute.
   * @default false
   */
  disabled?: boolean
  /**
   * Group-level error hook for Field or form integration. Sets
   * `data-state="invalid"` and `aria-invalid="true"` on the root.
   * @default false
   */
  invalid?: boolean
  /**
   * Root host. A `fieldset` needs no role. Any other host gets `role="group"`.
   * @default 'fieldset'
   */
  as?: GhostCheckboxGroupElement
}

/** Emits for {@link GhostCheckboxGroup}. */
export interface GhostCheckboxGroupEmits<TValue extends string> {
  'update:modelValue': [value: TValue[]]
}

/** Methods and state exposed from a template ref to {@link GhostCheckboxGroup}. */
export interface GhostCheckboxGroupExposed {
  /** The root element after mount, or `null` before mount. */
  readonly element: HTMLElement | null
  /** Focuses the first enabled checked member in DOM order, else the first enabled member. */
  focus(options?: FocusOptions): void
  /** Blurs the active member if it is inside the group. */
  blur(): void
}

/** Options for {@link useGhostCheckboxGroup}. */
export interface UseGhostCheckboxGroupOptions<TValue extends string = string> {
  modelValue?: MaybeRefOrGetter<readonly TValue[] | undefined>
  defaultValue?: MaybeRefOrGetter<readonly TValue[] | undefined>
  name?: MaybeRefOrGetter<string | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  invalid?: MaybeRefOrGetter<boolean | undefined>
  onValueChange?: (value: TValue[]) => void
}

/** Reactive state and handlers returned by {@link useGhostCheckboxGroup}. */
export interface GhostCheckboxGroupContext<TValue extends string = string> {
  readonly selectedValues: Ref<readonly TValue[]>
  readonly name: ComputedRef<string | undefined>
  readonly disabled: ComputedRef<boolean>
  readonly invalid: ComputedRef<boolean>
  isSelected: (value: string) => boolean
  setSelected: (value: TValue, checked: boolean) => void
  toggle: (value: TValue) => void
  registerMember: (
    id: symbol,
    value: string,
    disabled: boolean,
    getElement: () => HTMLInputElement | null,
    restoreDom: () => void,
  ) => void
  updateMember: (id: symbol, value: string, disabled: boolean) => void
  unregisterMember: (id: symbol) => void
  restoreAllMemberDom: () => void
  applyFormReset: () => void
  readonly registryVersion: Ref<number>
}

export interface GhostCheckboxGroupRegisteredMember {
  value: string
  disabled: boolean
  getElement: () => HTMLInputElement | null
  restoreDom: () => void
}

export interface GhostCheckboxGroupInternalContext extends GhostCheckboxGroupContext {
  readonly members: Map<symbol, GhostCheckboxGroupRegisteredMember>
  notifyMemberBeforeUnmount: (id: symbol, input: HTMLInputElement) => void
}

// Private context key: v1 keeps group root wiring scoped to GhostCheckboxGroup.
export const ghostCheckboxGroupContextKey: InjectionKey<GhostCheckboxGroupInternalContext> =
  Symbol('ghost-checkbox-group')
