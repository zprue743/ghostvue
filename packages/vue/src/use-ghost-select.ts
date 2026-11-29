import {
  computed,
  shallowReactive,
  shallowRef,
  toRaw,
  toValue,
  watch,
  type ComputedRef,
  type CSSProperties,
  type Ref,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostSelectModelValue,
  GhostSelectOptionRecord,
  UseGhostSelectOptions,
} from './ghost-select'
import { isImeComposing } from './is-ime-composing'
import { sortByDocumentOrder } from './sort-by-document-order'
import { trackReactiveReads } from './track-reactive-reads'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

const TYPEAHEAD_MS = 500

/** Native submit + `required` constraint validation (not `type=hidden`). */
export interface GhostSelectFormInputProps {
  type: 'text'
  name: string | undefined
  value: string
  form: string | undefined
  disabled: boolean | undefined
  required: boolean | undefined
  tabindex: -1
  'aria-hidden': true
  class: 'ghost-visually-hidden'
  style: CSSProperties
  autocomplete: 'off'
}

/** Selection ref returned by {@link useGhostSelect} for each mode. */
export type GhostSelectSelectedValueRef<Multiple extends boolean = false> =
  Multiple extends true
    ? Readonly<Ref<readonly string[]>>
    : Ref<string | undefined>

/** Return value of {@link useGhostSelect}. */
export interface UseGhostSelectReturn<Multiple extends boolean = false> {
  /** Setup-fixed mode flag (S7): later changes to `multiple` are ignored. */
  multiple: ComputedRef<boolean>
  labelVersion: Ref<number>
  selectedValue: GhostSelectSelectedValueRef<Multiple>
  /** The selection in model order, duplicates removed; `[]` or one value in single mode. */
  selectedValues: ComputedRef<readonly string[]>
  isOpen: Ref<boolean>
  open: () => void
  close: () => void
  toggleOpen: () => void
  triggerId: ComputedRef<string>
  contentId: ComputedRef<string>
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  placeholder: ComputedRef<string | undefined>
  listSeparator: ComputedRef<string>
  optionOrder: ComputedRef<string[]>
  registerOption: GhostSelectContextRegisterOption
  unregisterOption: (value: string) => void
  setOptionDisabled: (value: string, disabled: boolean) => void
  setOptionTextValue: (value: string, textValue: string) => void
  /** Single: select and close. Multiple: toggle membership, keep `open`. */
  select: (value: string) => void
  /**
   * Multiple mode: replaces the selection with a new, duplicate-free copy of
   * `values`. No-op in single mode.
   */
  replaceSelection: (values: readonly string[]) => void
  isSelected: (value: string) => boolean
  isOptionDisabled: (value: string) => boolean
  getOptionText: (value: string) => string | undefined
  handleTypeahead: (event: KeyboardEvent) => void
  focusOptionByValue: (value: string) => void
  focusFirstEnabledOption: (fromEnd?: boolean) => void
  /** Single-mode form mirror props (unchanged). */
  formInputProps: ComputedRef<GhostSelectFormInputProps>
  /**
   * Multiple-mode form mirrors: one per distinct member in model order, or
   * one unnamed reset anchor when the selection is empty. `[]` without
   * `name` and in single mode.
   */
  formInputs: ComputedRef<GhostSelectFormInputProps[]>
  applyFormReset: () => void
  syncFormValidity: () => void
  handleFormInputInvalid: () => void
}

/** Copies a model array without duplicates, keeping first occurrences. */
function uniqueValues(values: readonly string[]): string[] {
  return [...new Set(values)]
}

function isValueArray(
  value: string | readonly string[] | undefined,
): value is readonly string[] {
  return Array.isArray(value)
}

function sameValues(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

/**
 * Selected value, option registry, listbox open state, typeahead, and form
 * hidden-input props for {@link GhostSelect}.
 */
export function useGhostSelect<Multiple extends boolean = false>(
  options: UseGhostSelectOptions<Multiple> = {},
): UseGhostSelectReturn<Multiple> {
  /*
   * The value shape is fixed at setup (S7). Switching `multiple` after mount
   * would change the model type under a parent that already bound one, so it
   * is ignored and reported instead of converting the value.
   */
  const isMultiple = Boolean(toValue(options.multiple))
  if (process.env.NODE_ENV !== 'production') {
    watch(
      () => Boolean(toValue(options.multiple)),
      (next) => {
        if (next !== isMultiple) {
          logGhostCode('GHOST019', {
            from: String(isMultiple),
            to: String(next),
          })
        }
      },
    )
  }

  // One internal shape for both modes; the public refs below narrow it.
  type RawValue = string | readonly string[] | undefined

  const rawValue = useControllableState<RawValue>({
    prop: () => toValue(options.modelValue),
    // Multiple mode copies the seed so later in-place mutation of the
    // consumer's array is not observed until the next reset.
    defaultValue: () => {
      const seed: RawValue = toValue(options.defaultValue)
      if (!isMultiple) {
        return seed
      }
      return isValueArray(seed) ? [...seed] : []
    },
    onChange: (next) => {
      // Every write is mode-shaped: multiple mode writes only new `string[]`
      // copies, single mode only `string | undefined`.
      options.onValueChange?.(next as GhostSelectModelValue<Multiple>)
    },
  })

  /*
   * Readonly in multiple mode: the getter can return the parent's controlled
   * array, so writes go through `select` / `replaceSelection`, which copy.
   */
  const selectedValue = isMultiple
    ? computed<readonly string[]>(() => {
        const value = rawValue.value
        if (isValueArray(value)) {
          return value
        }
        return typeof value === 'string' ? [value] : []
      })
    : computed<string | undefined>({
        get: () => {
          const value = rawValue.value
          return typeof value === 'string' || value === undefined
            ? value
            : undefined
        },
        set: (next) => {
          rawValue.value = next
        },
      })

  const selectedValues = computed((): readonly string[] => {
    const value = rawValue.value
    if (isMultiple) {
      return isValueArray(value)
        ? uniqueValues(value)
        : typeof value === 'string'
          ? [value]
          : []
    }
    return typeof value === 'string' ? [value] : []
  })

  // O(1) membership per option; rebuilt once per model change.
  const selectedSet = computed(() => new Set(selectedValues.value))

  const isOpen = useControllableState<boolean>({
    prop: () => toValue(options.open),
    defaultValue: () => toValue(options.defaultOpen) ?? false,
    onChange: (next) => {
      options.onOpenChange?.(next)
    },
  })

  const disabled = computed(() => Boolean(toValue(options.disabled)))
  const required = computed(() => Boolean(toValue(options.required)))
  const constraintInvalid = shallowRef(false)
  const invalid = computed(
    () => Boolean(toValue(options.invalid)) || constraintInvalid.value,
  )
  const placeholder = computed(() => toValue(options.placeholder))
  const listSeparator = computed(
    () => toValue(options.messages)?.listSeparator ?? ', ',
  )

  const triggerId = useGhostId('ghost-select-trigger')
  const contentId = useGhostId('ghost-select-content')

  /*
   * Registry bookkeeping is O(1) per option change (GHO-176). Earlier
   * revisions copied an order array, scanned it with `includes`, and copied
   * the record and label Maps on every register / unregister so that a
   * replaced `shallowRef` would notify readers; mounting, filtering, or
   * reordering n options was O(n²) (about 1.3 s of pure bookkeeping for 3000
   * options in jsdom; see `tests/bench/select-combobox-registry.bench.ts`).
   *
   * - The record Map's insertion order *is* the registration order: `set` on
   *   a new key appends, `set` on an existing key keeps its slot, and
   *   `delete` removes it, exactly like the former push-if-absent / filter
   *   array. Rendered order still comes from the DOM (`sortByDocumentOrder`).
   * - Both Maps are `shallowReactive`, so `get(value)` tracks only that key:
   *   an option's own `isOptionDisabled` / `getOptionText` reads re-run when
   *   that option changes, not when any of n siblings register. Records are
   *   replaced, never mutated, so shallow tracking is sufficient.
   * - `registryVersion` / `labelVersion` stay the coarse signals for
   *   whole-list readers (`optionOrder`, `GhostSelectValue`); they are bumped
   *   synchronously so public state is current right after each call.
   */
  const optionRegistry = shallowReactive(
    new Map<string, GhostSelectOptionRecord>(),
  )
  // Survives unregistration so the selected label outlives a filtered option.
  const optionLabels = shallowReactive(new Map<string, string>())
  const registryVersion = shallowRef(0)
  const labelVersion = shallowRef(0)

  let typeaheadString = ''
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined
  let typeaheadMatchIndex = 0

  function bumpRegistry(): void {
    registryVersion.value += 1
  }

  function setLabel(value: string, textValue: string): void {
    optionLabels.set(value, textValue)
    labelVersion.value += 1
  }

  function registerOption(
    value: string,
    textValue: string,
    optionDisabled: boolean,
    getElement: () => HTMLElement | null,
  ): void {
    setLabel(value, textValue)
    optionRegistry.set(value, {
      value,
      textValue,
      disabled: optionDisabled,
      getElement,
    })
    bumpRegistry()
  }

  function setOptionDisabled(value: string, optionDisabled: boolean): void {
    const record = toRaw(optionRegistry).get(value)
    if (!record || record.disabled === optionDisabled) {
      return
    }
    optionRegistry.set(value, { ...record, disabled: optionDisabled })
    bumpRegistry()
  }

  function setOptionTextValue(value: string, textValue: string): void {
    const record = toRaw(optionRegistry).get(value)
    if (!record || record.textValue === textValue) {
      return
    }
    setLabel(value, textValue)
    optionRegistry.set(value, { ...record, textValue })
    bumpRegistry()
  }

  /**
   * Removes an option from the live registry (keyboard focus, typeahead)
   * without touching the selection. Conditional or filtered option lists
   * unmount options routinely; the selected value and its cached label in
   * `optionLabels` must survive so form data and `GhostSelectValue` never
   * change without a user action or an `update:modelValue` event. Only user
   * selection, native form reset, or the parent's controlled value change it.
   */
  function unregisterOption(value: string): void {
    if (optionRegistry.delete(value)) {
      bumpRegistry()
    }
  }

  function isOptionDisabled(value: string): boolean {
    return disabled.value || Boolean(optionRegistry.get(value)?.disabled)
  }

  /**
   * Enabled options in rendered DOM order for open-time first/last focus and
   * typeahead. Arrow keys already follow DOM order through `useRovingFocus`;
   * the registry appends on mount, so after keyed reordering, insertion before
   * existing options, or filter-and-restore its order is stale and must not
   * drive these paths. Sorted only when a key or open needs it.
   */
  function enabledOptionsInOrder(): GhostSelectOptionRecord[] {
    trackReactiveReads(registryVersion)
    const enabled = disabled.value
      ? []
      : [...toRaw(optionRegistry).values()].filter((entry) => !entry.disabled)
    return sortByDocumentOrder(enabled, (entry) => entry.getElement())
  }

  function focusElement(element: HTMLElement | null | undefined): void {
    element?.focus({ preventScroll: true })
  }

  function focusOptionByValue(value: string): void {
    const record = optionRegistry.get(value)
    if (!record || isOptionDisabled(value)) {
      return
    }
    focusElement(record.getElement())
  }

  function focusFirstEnabledOption(fromEnd = false): void {
    const enabled = enabledOptionsInOrder()
    if (enabled.length === 0) {
      return
    }
    const target = fromEnd ? enabled[enabled.length - 1] : enabled[0]
    if (target) {
      focusOptionByValue(target.value)
    }
  }

  function open(): void {
    if (disabled.value || isOpen.value) {
      return
    }
    isOpen.value = true
  }

  function close(): void {
    if (!isOpen.value) {
      return
    }
    isOpen.value = false
  }

  function toggleOpen(): void {
    if (disabled.value) {
      return
    }
    isOpen.value = !isOpen.value
  }

  function select(value: string): void {
    if (isOptionDisabled(value)) {
      return
    }
    if (isMultiple) {
      // Selection order (S2): append on select, remove in place on deselect.
      // Always a new array; the deduplicated base also drops every duplicate
      // occurrence of a toggled-off value from a controlled model.
      const current = selectedValues.value
      rawValue.value = selectedSet.value.has(value)
        ? current.filter((member) => member !== value)
        : [...current, value]
      return
    }
    rawValue.value = value
    close()
  }

  function replaceSelection(values: readonly string[]): void {
    if (!isMultiple) {
      return
    }
    rawValue.value = uniqueValues(values)
  }

  function isSelected(value: string): boolean {
    if (isMultiple) {
      return selectedSet.value.has(value)
    }
    return rawValue.value === value
  }

  function getOptionText(value: string): string | undefined {
    return optionRegistry.get(value)?.textValue ?? optionLabels.get(value)
  }

  function handleTypeahead(event: KeyboardEvent): void {
    // Composed characters are not typeahead input until the IME commits them;
    // guarded here as well so custom content that calls `handleTypeahead`
    // directly gets the same behavior as `GhostSelectContent`.
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      isImeComposing(event)
    ) {
      return
    }
    if (event.key.length !== 1) {
      return
    }

    const searchBase = typeaheadString + event.key
    const search = searchBase.toLowerCase()
    const enabled = enabledOptionsInOrder()
    const matches = enabled.filter((entry) =>
      entry.textValue.toLowerCase().startsWith(search),
    )
    if (matches.length === 0) {
      return
    }

    event.preventDefault()
    if (typeaheadString !== searchBase.slice(0, -1)) {
      typeaheadMatchIndex = 0
    }
    if (
      typeaheadString.length > 0 &&
      searchBase.startsWith(typeaheadString) &&
      matches.length > 1
    ) {
      typeaheadMatchIndex = (typeaheadMatchIndex + 1) % matches.length
    } else {
      typeaheadMatchIndex = 0
    }
    typeaheadString = searchBase
    globalThis.clearTimeout(typeaheadTimer)
    typeaheadTimer = globalThis.setTimeout(() => {
      typeaheadString = ''
      typeaheadMatchIndex = 0
    }, TYPEAHEAD_MS)

    const match = matches[typeaheadMatchIndex]
    if (match) {
      focusOptionByValue(match.value)
    }
  }

  const formInputProps = computed((): GhostSelectFormInputProps => {
    const name = toValue(options.name)
    const form = toValue(options.form)
    const value = typeof rawValue.value === 'string' ? rawValue.value : ''
    const named = Boolean(name)
    return {
      type: 'text',
      name: named ? name : undefined,
      value,
      form: form ?? undefined,
      disabled: disabled.value || undefined,
      required: named && required.value ? true : undefined,
      tabindex: -1,
      'aria-hidden': true,
      class: 'ghost-visually-hidden',
      style: visuallyHiddenStyle,
      autocomplete: 'off',
    }
  })

  /**
   * Index of the mirror that carries `required`: the first member other than
   * `''`, else the first mirror. Validity depends on membership, not order.
   */
  function requiredMirrorIndex(values: readonly string[]): number {
    const index = values.findIndex((value) => value !== '')
    return index === -1 ? 0 : index
  }

  const formInputs = computed((): GhostSelectFormInputProps[] => {
    const name = toValue(options.name)
    if (!isMultiple || !name) {
      return []
    }
    const base = {
      type: 'text' as const,
      form: toValue(options.form) ?? undefined,
      disabled: disabled.value || undefined,
      tabindex: -1 as const,
      'aria-hidden': true as const,
      class: 'ghost-visually-hidden' as const,
      style: visuallyHiddenStyle,
      autocomplete: 'off' as const,
    }
    const values = selectedValues.value
    if (values.length === 0) {
      /*
       * Reset anchor: unnamed so an empty select submits nothing (like a
       * native `<select multiple>`), yet kept whether or not `required` so
       * its `form` attribute keeps the reset association with an external
       * form after the user clears every value.
       */
      return [
        {
          ...base,
          name: undefined,
          value: '',
          required: required.value ? true : undefined,
        },
      ]
    }
    const requiredIndex = requiredMirrorIndex(values)
    return values.map((value, index) => ({
      ...base,
      name,
      value,
      required: required.value && index === requiredIndex ? true : undefined,
    }))
  })

  function applyFormReset(): void {
    if (isMultiple) {
      const seed: RawValue = toValue(options.defaultValue)
      const next = isValueArray(seed) ? uniqueValues(seed) : []
      // No-op when membership and order already match, like single mode.
      if (!sameValues(next, selectedValues.value)) {
        rawValue.value = next
      }
      return
    }
    rawValue.value = toValue(options.defaultValue)
  }

  function syncMultipleFormValidity(): void {
    const elements = options.getFormInputs?.() ?? []
    if (elements.length === 0) {
      return
    }
    const values = selectedValues.value
    const missing = required.value && !values.some((value) => value !== '')
    const requiredIndex = requiredMirrorIndex(values)
    elements.forEach((el, index) => {
      // Clear every other mirror too, so one that stays mounted while the
      // required role moves away keeps no stale message.
      el.setCustomValidity(
        missing && index === requiredIndex
          ? (toValue(options.messages)?.required ?? 'Select a value.')
          : '',
      )
    })
    if (!missing) {
      constraintInvalid.value = false
    }
  }

  function syncFormValidity(): void {
    if (isMultiple) {
      syncMultipleFormValidity()
      return
    }
    const el = options.getFormInput?.() ?? null
    if (!el) {
      return
    }
    const empty = rawValue.value === undefined || rawValue.value === ''
    if (required.value && empty) {
      el.setCustomValidity(
        toValue(options.messages)?.required ?? 'Select a value.',
      )
    } else {
      el.setCustomValidity('')
      constraintInvalid.value = false
    }
  }

  /** Native `invalid` on the mirror input — surfacing invalid state on the trigger. */
  function handleFormInputInvalid(): void {
    constraintInvalid.value = true
  }

  watch(
    [rawValue, required, () => toValue(options.messages)?.required],
    () => {
      syncFormValidity()
    },
    // Multiple-mode mirrors mount and unmount with the selection, so validity
    // is synced after render, against the current elements.
    { flush: isMultiple ? 'post' : 'pre' },
  )

  return {
    multiple: computed(() => isMultiple),
    // `isMultiple` mirrors `Multiple`; TypeScript cannot relate the runtime
    // branch to the conditional type.
    selectedValue:
      selectedValue as unknown as GhostSelectSelectedValueRef<Multiple>,
    selectedValues,
    listSeparator,
    replaceSelection,
    formInputs,
    isOpen,
    open,
    close,
    toggleOpen,
    triggerId,
    contentId,
    disabled,
    required,
    invalid,
    placeholder,
    optionOrder: computed(() => {
      trackReactiveReads(registryVersion)
      return [...toRaw(optionRegistry).keys()]
    }),
    registerOption,
    unregisterOption,
    setOptionDisabled,
    setOptionTextValue,
    select,
    isSelected,
    isOptionDisabled,
    getOptionText,
    handleTypeahead,
    focusOptionByValue,
    focusFirstEnabledOption,
    formInputProps,
    applyFormReset,
    syncFormValidity,
    handleFormInputInvalid,
    labelVersion,
  }
}

type GhostSelectContextRegisterOption = (
  value: string,
  textValue: string,
  disabled: boolean,
  getElement: () => HTMLElement | null,
) => void
