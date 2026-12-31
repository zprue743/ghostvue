import {
  computed,
  readonly,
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
  GhostSelectMessages,
  GhostSelectOptionRecord,
  UseGhostSelectOptions,
} from './ghost-select'
import { isImeComposing } from './is-ime-composing'
import { useRemovedOptionLabels } from './removed-option-labels'
import { sortByDocumentOrder } from './sort-by-document-order'
import { trackReactiveReads } from './track-reactive-reads'
import { findTypeaheadMatch } from './typeahead-match'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

const TYPEAHEAD_MS = 500

function dedupeValues(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    if (!seen.has(value)) {
      seen.add(value)
      result.push(value)
    }
  }
  return result
}

function arraysEqual(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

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

export interface UseGhostSelectBaseReturn {
  multiple: ComputedRef<boolean>
  /** Changes whenever the text of a registered option changes. */
  labelVersion: Ref<number>
  /** The selected values. */
  selectedValues: ComputedRef<readonly string[]>
  /** Whether it is open. */
  isOpen: Ref<boolean>
  open: () => void
  /** Closes it. */
  close: () => void
  /** Opens it when closed and closes it when open. */
  toggleOpen: () => void
  /** Id for the trigger element. */
  triggerId: ComputedRef<string>
  /** Id for the list element. */
  contentId: ComputedRef<string>
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  placeholder: ComputedRef<string | undefined>
  messages: ComputedRef<GhostSelectMessages | undefined>
  /** Option values in document order. */
  optionOrder: ComputedRef<string[]>
  /** Adds an option. Call it when the option mounts. */
  registerOption: GhostSelectContextRegisterOption
  /** Removes an option. Call it when the option unmounts. */
  unregisterOption: (value: string) => void
  /** Updates whether a registered option is disabled. */
  setOptionDisabled: (value: string, disabled: boolean) => void
  /** Updates the text of a registered option. */
  setOptionTextValue: (value: string, textValue: string) => void
  /** Selects the option with this value. */
  select: (value: string) => void
  /** Whether the option with this value is selected. */
  isSelected: (value: string) => boolean
  /** Whether the option with this value is disabled. */
  isOptionDisabled: (value: string) => boolean
  /**
   * Label of a value: the text of its option, then `getLabel`, then the last
   * text an option gave it.
   */
  getOptionText: (value: string) => string | undefined
  /**
   * Moves to the option whose text starts with the typed letters. Returns
   * whether the key belongs to the query, and prevents its default if so.
   */
  handleTypeahead: (event: KeyboardEvent) => boolean
  /** Moves focus to the option with this value. */
  focusOptionByValue: (value: string) => void
  /** Moves focus to the first enabled option, or to the last one with `fromEnd`. */
  focusFirstEnabledOption: (fromEnd?: boolean) => void
  /** Attributes for the hidden input of a single selection. */
  formInputProps: ComputedRef<GhostSelectFormInputProps>
  /** Attributes for each hidden input. Empty without a name. */
  formInputs: ComputedRef<GhostSelectFormInputProps[]>
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
  /** Updates native form validation from the current value. */
  syncFormValidity: () => void
  /** Handles the native `invalid` event of the hidden input. */
  handleFormInputInvalid: () => void
}

export type UseGhostSelectReturn<Multiple extends boolean = false> =
  UseGhostSelectBaseReturn &
    (Multiple extends true
      ? {
          /** The selected value, or values with `multiple`. */
          selectedValue: Readonly<Ref<readonly string[]>>
          replaceSelection: (values: readonly string[]) => void
        }
      : {
          selectedValue: Ref<string | undefined>
        })

/**
 * Selected value, option registry, listbox open state, typeahead, and form
 * hidden-input props for {@link GhostSelect}.
 */
export function useGhostSelect<Multiple extends boolean = false>(
  ...args:
    | [options: UseGhostSelectOptions<Multiple>]
    | (false extends Multiple ? [options?: undefined] : never)
): UseGhostSelectReturn<Multiple>
export function useGhostSelect(
  options: UseGhostSelectOptions<boolean> = {},
): UseGhostSelectReturn<boolean> {
  // Multiple vs single mode is fixed at setup (S7); changing it later logs GHOST019.
  const initialMultiple = Boolean(toValue(options.multiple))
  const multiple = computed(() => initialMultiple)

  if (process.env.NODE_ENV !== 'production') {
    watch(
      () => Boolean(toValue(options.multiple)),
      (next) => {
        if (next !== initialMultiple) {
          logGhostCode('GHOST019', {
            initial: String(initialMultiple),
            next: String(next),
          })
        }
      },
    )
  }

  // `allowControlledUndefined`: a form reset without a `defaultValue` emits
  // `undefined`. A `v-model` parent that accepts it must clear the selection,
  // not fall back to the last value, which kept submitting the old option.
  const singleState = initialMultiple
    ? null
    : useControllableState<string | undefined>({
        prop: () => {
          const raw = toValue(options.modelValue)
          return typeof raw === 'string' ? raw : undefined
        },
        defaultValue: () => {
          const raw = toValue(options.defaultValue)
          return typeof raw === 'string' ? raw : undefined
        },
        onChange: (next) => {
          options.onValueChange?.(next)
        },
        allowControlledUndefined: true,
      })

  const multipleState = initialMultiple
    ? useControllableState<readonly string[]>({
        prop: () => {
          const raw = toValue(options.modelValue)
          return Array.isArray(raw) ? raw : undefined
        },
        defaultValue: () => {
          const raw = toValue(options.defaultValue)
          return Array.isArray(raw) ? dedupeValues(raw) : []
        },
        onChange: (next) => {
          // Always emit a fresh mutable copy so receivers cannot alias internal state.
          options.onValueChange?.(dedupeValues(next))
        },
      })
    : null

  const readonlyMultipleValue: Readonly<Ref<readonly string[]>> | null =
    multipleState ? readonly(multipleState) : null

  const selectedValues = computed<readonly string[]>(() => {
    if (multipleState) {
      return dedupeValues(multipleState.value)
    }
    const value = singleState?.value
    return typeof value === 'string' ? [value] : []
  })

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
  const messages = computed(() => toValue(options.messages))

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
   *   whole-list readers such as `optionOrder`; they are bumped synchronously
   *   so public state is current right after each call.
   */
  const optionRegistry = shallowReactive(
    new Map<string, GhostSelectOptionRecord>(),
  )
  const registryVersion = shallowRef(0)
  const labelVersion = shallowRef(0)
  // The selected label outlives a filtered option.
  const removedLabels = useRemovedOptionLabels(registryVersion, () =>
    [...selectedValues.value].concat(toValue(options.defaultValue) ?? []),
  )

  let typeaheadQuery = ''
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined

  function bumpRegistry(): void {
    registryVersion.value += 1
  }

  function registerOption(
    value: string,
    textValue: string,
    optionDisabled: boolean,
    getElement: () => HTMLElement | null,
  ): void {
    optionRegistry.set(value, {
      value,
      textValue,
      disabled: optionDisabled,
      getElement,
    })
    removedLabels.delete(value)
    labelVersion.value += 1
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
    optionRegistry.set(value, { ...record, textValue })
    labelVersion.value += 1
    bumpRegistry()
  }

  /**
   * Removes an option from the live registry (keyboard focus, typeahead)
   * without touching the selection. Conditional or filtered option lists
   * unmount options routinely; the selected value and its label in
   * `removedLabels` must survive so form data and `GhostSelectValue` never
   * change without a user action or an `update:modelValue` event. Only user
   * selection, native form reset, or the parent's controlled value change it.
   */
  function unregisterOption(value: string): void {
    const record = toRaw(optionRegistry).get(value)
    if (record) {
      removedLabels.set(value, record.textValue)
      optionRegistry.delete(value)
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
    endTypeahead()
    if (multipleState) {
      const current = selectedValues.value
      multipleState.value = current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value]
      return
    }
    if (singleState) {
      singleState.value = value
    }
    close()
  }

  function replaceSelection(values: readonly string[]): void {
    if (!multipleState) {
      return
    }
    multipleState.value = dedupeValues(values)
  }

  function isSelected(value: string): boolean {
    if (multipleState) {
      return selectedSet.value.has(value)
    }
    return singleState?.value === value
  }

  function getOptionText(value: string): string | undefined {
    const own = optionRegistry.get(value)?.textValue
    const { getLabel } = options
    if (own || !getLabel) {
      return own ?? removedLabels.get(value)
    }
    // An empty text names nothing, so each source hands over to the next.
    return [getLabel(value), removedLabels.get(value)].find(Boolean)
  }

  function endTypeahead(): void {
    typeaheadQuery = ''
    globalThis.clearTimeout(typeaheadTimer)
  }

  // An unmounted list may not report the blur below.
  watch(isOpen, endTypeahead)

  /** The focused option when its text continues with the query, or the next one. */
  function findSpaceMatch(
    enabled: GhostSelectOptionRecord[],
    query: string,
    active: GhostSelectOptionRecord | undefined,
  ): GhostSelectOptionRecord | undefined {
    const from = active ? enabled.indexOf(active) : 0
    const prefix = query.toLowerCase()
    return [...enabled.slice(from), ...enabled.slice(0, from)].find((entry) =>
      entry.textValue.trim().toLowerCase().startsWith(prefix),
    )
  }

  /**
   * Returns whether the key belongs to the query. `Space` does only when an
   * option's text goes on with a space there; otherwise it is left to select.
   */
  function handleTypeahead(event: KeyboardEvent): boolean {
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
      return false
    }
    const isSpace = event.key === ' '
    if (event.key.length !== 1 || (isSpace && typeaheadQuery === '')) {
      return false
    }

    const query = typeaheadQuery + event.key
    const enabled = enabledOptionsInOrder()
    const active = enabled.find((entry) =>
      entry.getElement()?.contains(document.activeElement),
    )
    const match = isSpace
      ? findSpaceMatch(enabled, query, active)
      : findTypeaheadMatch(enabled, query, active, (entry) => entry.textValue)
    // A key that matches nothing is dropped, so the next one can still match.
    if (!match) {
      return false
    }

    event.preventDefault()
    // Focus leaving the match for any other reason ends the query: an arrow
    // key, `Home`, `End`, a pointer or closing the list. So it is stored after
    // this move, which can end the query of the match before it.
    focusOptionByValue(match.value)
    match.getElement()?.addEventListener('blur', endTypeahead, { once: true })
    endTypeahead()
    typeaheadQuery = query
    typeaheadTimer = globalThis.setTimeout(endTypeahead, TYPEAHEAD_MS)
    return true
  }

  function baseFormInput(
    form: string | undefined,
  ): Omit<GhostSelectFormInputProps, 'name' | 'value' | 'required'> {
    return {
      type: 'text',
      form: form ?? undefined,
      disabled: disabled.value || undefined,
      tabindex: -1,
      'aria-hidden': true,
      class: 'ghost-visually-hidden',
      style: visuallyHiddenStyle,
      autocomplete: 'off',
    }
  }

  const formInputProps = computed((): GhostSelectFormInputProps => {
    const name = toValue(options.name)
    const form = toValue(options.form)
    const value = singleState
      ? (singleState.value ?? '')
      : (selectedValues.value[0] ?? '')
    const named = Boolean(name)
    return {
      ...baseFormInput(form),
      name: named ? name : undefined,
      value,
      required: named && required.value ? true : undefined,
    }
  })

  const formInputs = computed((): GhostSelectFormInputProps[] => {
    const name = toValue(options.name)
    const form = toValue(options.form)
    if (!name) {
      return []
    }
    const base = baseFormInput(form)
    if (!initialMultiple) {
      return [formInputProps.value]
    }
    const values = selectedValues.value
    if (values.length === 0) {
      // Unnamed reset anchor keeps form/disabled/required wiring without a FormData entry.
      return [
        {
          ...base,
          name: undefined,
          value: '',
          required: required.value ? true : undefined,
        },
      ]
    }
    const nonEmptyIndex = values.findIndex((value) => value !== '')
    const requiredIndex = nonEmptyIndex >= 0 ? nonEmptyIndex : 0
    return values.map((value, index) => ({
      ...base,
      name,
      value,
      required: required.value && index === requiredIndex ? true : undefined,
    }))
  })

  function applyFormReset(): void {
    if (multipleState) {
      const rawDefault = toValue(options.defaultValue)
      const next = Array.isArray(rawDefault) ? dedupeValues(rawDefault) : []
      if (arraysEqual(selectedValues.value, next)) {
        return
      }
      multipleState.value = next
      return
    }
    if (singleState) {
      const rawDefault = toValue(options.defaultValue)
      singleState.value =
        typeof rawDefault === 'string' ? rawDefault : undefined
    }
  }

  function getMountedFormMirrors(): HTMLInputElement[] {
    if (options.getFormInputs) {
      return options
        .getFormInputs()
        .filter((el): el is HTMLInputElement => el !== null)
    }
    const single = options.getFormInput?.() ?? null
    return single ? [single] : []
  }

  function syncFormValidity(): void {
    const mirrors = getMountedFormMirrors()
    if (mirrors.length === 0) {
      return
    }
    const requiredMessage =
      toValue(options.messages)?.required ?? 'Select a value.'
    if (!initialMultiple) {
      const value = singleState?.value
      const empty = value === undefined || value === ''
      for (const [index, el] of mirrors.entries()) {
        if (index === 0 && required.value && empty) {
          el.setCustomValidity(requiredMessage)
        } else {
          el.setCustomValidity('')
        }
      }
      if (!required.value || !empty) {
        constraintInvalid.value = false
      }
      return
    }

    const values = selectedValues.value
    const nonEmptyIndex = values.findIndex((value) => value !== '')
    const hasNonEmpty = nonEmptyIndex >= 0
    const requiredIndex = hasNonEmpty ? nonEmptyIndex : 0
    for (const [index, el] of mirrors.entries()) {
      if (required.value && !hasNonEmpty && index === requiredIndex) {
        el.setCustomValidity(requiredMessage)
      } else {
        el.setCustomValidity('')
      }
    }
    if (!required.value || hasNonEmpty) {
      constraintInvalid.value = false
    }
  }

  /** Native `invalid` on the mirror input — surfacing invalid state on the trigger. */
  function handleFormInputInvalid(): void {
    constraintInvalid.value = true
  }

  watch(
    [
      () => (multipleState ? multipleState.value : singleState?.value),
      required,
      () => toValue(options.messages)?.required,
    ],
    () => {
      syncFormValidity()
    },
  )

  const baseReturn: UseGhostSelectBaseReturn = {
    multiple,
    selectedValues,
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
    messages,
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
    formInputs,
    applyFormReset,
    syncFormValidity,
    handleFormInputInvalid,
    labelVersion,
  }

  if (readonlyMultipleValue) {
    return {
      ...baseReturn,
      selectedValue: readonlyMultipleValue,
      replaceSelection,
    }
  }

  return {
    ...baseReturn,
    selectedValue: singleState as Ref<string | undefined>,
  }
}

type GhostSelectContextRegisterOption = (
  value: string,
  textValue: string,
  disabled: boolean,
  getElement: () => HTMLElement | null,
) => void
