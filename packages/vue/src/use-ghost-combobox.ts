import {
  computed,
  nextTick,
  shallowReactive,
  shallowRef,
  toRaw,
  toValue,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

import type {
  ComboboxLongListOption,
  ComboboxLongLists,
  ComboboxRootInternals,
} from './combobox-long-lists'
import type {
  GhostComboboxFormInputProps,
  GhostComboboxLiveRegionProps,
  GhostComboboxOptionRecord,
  GhostComboboxSearchPayload,
  GhostComboboxValue,
  UseGhostComboboxOptions,
} from './ghost-combobox'
import { useRemovedOptionLabels } from './removed-option-labels'
import { sortByDocumentOrder } from './sort-by-document-order'
import { trackReactiveReads } from './track-reactive-reads'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/** Neutral root class hook (themed recipes may target). */
export interface GhostComboboxRootProps {
  class?: string
}

/**
 * Selected value, search query, option registry, listbox open state, highlight,
 * and form hidden-input props for {@link GhostCombobox}.
 */
export function useGhostCombobox(options: UseGhostComboboxOptions = {}): {
  multiple: ComputedRef<boolean>
  virtualized: ComputedRef<boolean>
  /** The selected value, or values when `multiple` is set. */
  selectedValue: Ref<GhostComboboxValue>
  /** The search text. */
  searchValue: Ref<string>
  /** Whether it is open. */
  isOpen: Ref<boolean>
  loading: ComputedRef<boolean>
  open: () => void
  /** Closes it. */
  close: () => void
  /** Opens it when closed and closes it when open. */
  toggleOpen: () => void
  /** Closes the list and puts the text of the selected option back in the input. */
  dismissOnFocusLeave: () => void
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  allowDeselect: ComputedRef<boolean>
  placeholder: ComputedRef<string | undefined>
  /** Id for the input when none is set. */
  defaultInputId: ComputedRef<string>
  /** Id for the list when none is set. */
  defaultContentId: ComputedRef<string>
  /** Option values in document order. */
  optionOrder: ComputedRef<string[]>
  /** Number of registered options. */
  optionCount: ComputedRef<number>
  /** Adds an option. Call it when the option mounts. */
  registerOption: GhostComboboxRegisterOption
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
  /** Text of the option with this value. */
  getOptionText: (value: string) => string | undefined
  /** Id of the option with this value. */
  getOptionId: (value: string) => string | undefined
  /** Value of the active option. */
  activeOptionValue: Ref<string | undefined>
  /** Id of the active option, for `aria-activedescendant`. */
  activeDescendantId: ComputedRef<string | undefined>
  /** Moves the active option: 1 for the next one, -1 for the previous one. */
  moveActive: (direction: 1 | -1) => void
  /** Makes the option with this value active. */
  setActiveOptionByValue: (value: string | undefined) => void
  /** Makes the first enabled option active. */
  moveActiveFirst: () => void
  /** Makes the last enabled option active. */
  moveActiveLast: () => void
  /** Handles typed text: updates the search and opens the list. */
  onInputSearch: (query: string) => void
  /** Attributes for each hidden input. Empty without a name. */
  formMirrorInputs: ComputedRef<GhostComboboxFormInputProps[]>
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
  /** Updates native form validation from the current value. */
  syncFormValidity: () => void
  /** Handles the native `invalid` event of the hidden input. */
  handleFormInputInvalid: () => void
  /** Changes whenever the text of a registered option changes. */
  labelVersion: Ref<number>
  /** Text for the live region. */
  announceMessage: Ref<string>
  /** Id for the live region. */
  liveRegionId: ComputedRef<string>
  /** Attributes for the live region that announces changes. */
  liveRegionProps: ComputedRef<GhostComboboxLiveRegionProps>
} {
  return useComboboxRoot(options)
}

/** {@link useGhostCombobox} and what {@link GhostCombobox} gives long lists. */
export function useComboboxRoot(
  options: UseGhostComboboxOptions,
): ReturnType<typeof useGhostCombobox> & ComboboxRootInternals {
  const multiple = computed(() => Boolean(toValue(options.multiple)))
  const virtualized = computed(() => Boolean(toValue(options.virtualized)))
  const loading = computed(() => Boolean(toValue(options.loading)))
  const allowDeselect = computed(() => Boolean(toValue(options.allowDeselect)))

  // `allowControlledUndefined` lets a `v-model` parent clear a single
  // selection (`undefined`) without dropping back to the stale uncontrolled
  // value, which kept the old option selected and its label in the input.
  const selectedValue = useControllableState<GhostComboboxValue>({
    prop: () => toValue(options.modelValue),
    defaultValue: () =>
      toValue(options.defaultValue) ??
      (multiple.value ? ([] as string[]) : undefined),
    onChange: (next) => {
      options.onValueChange?.(next)
    },
    allowControlledUndefined: true,
  })

  const searchValue = useControllableState<string>({
    prop: () => toValue(options.search),
    defaultValue: () => toValue(options.defaultSearch) ?? '',
    onChange: (next) => {
      options.onSearchChange?.(next)
    },
  })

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

  const defaultInputId = useGhostId('ghost-combobox-input')
  const defaultContentId = useGhostId('ghost-combobox-content')
  const liveRegionId = useGhostId('ghost-combobox-announcer')

  /*
   * Registry bookkeeping is O(1) per option change (GHO-176). Earlier
   * revisions copied an order array, scanned it with `includes`, copied the
   * record and label Maps, and (while open) rescanned every option to count
   * enabled results for the live region on every register / unregister, so
   * mounting, filtering, or reordering n options was O(n²) (about 2.2 s of
   * pure bookkeeping for 3000 options in jsdom; see
   * `tests/bench/select-combobox-registry.bench.ts`).
   *
   * - The record Map's insertion order *is* the registration order: `set` on
   *   a new key appends, `set` on an existing key keeps its slot, and
   *   `delete` removes it, exactly like the former push-if-absent / filter
   *   array. Rendered order still comes from the DOM (`sortByDocumentOrder`).
   * - Both Maps are `shallowReactive`, so `get(value)` tracks only that key:
   *   an option's own `isOptionDisabled` / `getOptionText` / `getOptionId`
   *   reads re-run when that option changes, not when any of n siblings
   *   register. Records are replaced, never mutated, so shallow tracking is
   *   sufficient.
   * - `disabledValues` is maintained alongside every record write so the
   *   result-count announcement stays synchronous without a scan.
   * - `registryVersion` / `labelVersion` stay the coarse signals for
   *   whole-list readers (`optionOrder`, `optionCount`, the input label);
   *   they are bumped synchronously so public state is current right after
   *   each call.
   */
  const optionRegistry = shallowReactive(
    new Map<string, GhostComboboxOptionRecord>(),
  )
  // Registered values whose option is disabled; a subset of the record keys.
  const disabledValues = new Set<string>()
  const registryVersion = shallowRef(0)
  const labelVersion = shallowRef(0)
  // The selected label outlives a filtered option.
  const removedLabels = useRemovedOptionLabels(registryVersion, valuesInUse)
  const activeOptionValue = shallowRef<string | undefined>(undefined)
  const announceMessage = shallowRef('')
  const announcedLoading = shallowRef(false)

  let searchRequestId = 0

  function bumpRegistry(): void {
    registryVersion.value += 1
    queueAnnouncement()
  }

  /** Writes a record and keeps `disabledValues` in step with it. */
  function writeRecord(record: GhostComboboxOptionRecord): void {
    if (record.disabled) {
      disabledValues.add(record.value)
    } else {
      disabledValues.delete(record.value)
    }
    optionRegistry.set(record.value, record)
  }

  const longLists = shallowRef<ComboboxLongLists>()

  /** A registered option, or one that a long list knows from its items. */
  function findOption(value: string): ComboboxLongListOption | undefined {
    return optionRegistry.get(value) ?? longLists.value?.get(value)
  }

  /**
   * Enabled options in rendered DOM order for Arrow / Home / End. The registry
   * appends on mount, so after keyed reordering, insertion before existing
   * options, or filter-and-restore, registration order no longer matches what
   * the user sees. Sorting here (at key-press time) keeps
   * `aria-activedescendant` moving in visual order.
   */
  function enabledOptionsInOrder(): readonly { value: string }[] {
    const inOrder =
      longLists.value?.getOptions() ??
      sortByDocumentOrder([...toRaw(optionRegistry).values()], (entry) =>
        entry.getElement(),
      )
    return inOrder.filter((option) => !disabled.value && !option.disabled)
  }

  function queueAnnouncement(force = false): void {
    if (!isOpen.value) {
      return
    }
    const resolvedMessages = toValue(options.messages)
    if (loading.value) {
      if (announcedLoading.value && !force) {
        return
      }
      announcedLoading.value = true
      announceMessage.value = resolvedMessages?.loading ?? 'Loading results'
      return
    }
    announcedLoading.value = false
    // The number of enabled options, without walking the registry.
    const count = disabled.value
      ? 0
      : toRaw(optionRegistry).size -
        disabledValues.size +
        (longLists.value?.count(true) ?? 0)
    if (count === 0) {
      announceMessage.value = resolvedMessages?.empty ?? 'No results available'
      return
    }
    announceMessage.value = resolvedMessages?.results
      ? resolvedMessages.results(count)
      : `${String(count)} results available`
  }

  watch(
    loading,
    (isLoading) => {
      if (!isLoading) {
        announcedLoading.value = false
      }
      queueAnnouncement()
    },
    { immediate: true },
  )

  watch(
    isOpen,
    (open) => {
      if (open) {
        queueAnnouncement()
        return
      }
      activeOptionValue.value = undefined
      announceMessage.value = ''
      announcedLoading.value = false
    },
    { immediate: true },
  )

  function registerOption(
    value: string,
    textValue: string,
    optionDisabled: boolean,
    optionId: string,
    getElement: () => HTMLElement | null,
  ): void {
    writeRecord({
      value,
      textValue,
      disabled: optionDisabled,
      optionId,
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
    writeRecord({ ...record, disabled: optionDisabled })
    // Enter must not stop at an option it cannot select.
    if (optionDisabled && activeOptionValue.value === value) {
      activeOptionValue.value = undefined
    }
    bumpRegistry()
  }

  function setOptionTextValue(value: string, textValue: string): void {
    const record = toRaw(optionRegistry).get(value)
    if (!record || record.textValue === textValue) {
      return
    }
    writeRecord({ ...record, textValue })
    labelVersion.value += 1
    bumpRegistry()
  }

  /**
   * Removes an option from the live registry (navigation, result count,
   * `aria-activedescendant`) without touching the selection. Consumer-owned
   * filtering, async result replacement, and virtualization unmount options
   * routinely; the selected value(s) and their label in `removedLabels`
   * must survive so form data and the displayed label never change without a
   * user action or an `update:modelValue` event. Only explicit user clearing,
   * native form reset, or the parent's controlled value change the selection.
   */
  function unregisterOption(value: string): void {
    if (activeOptionValue.value === value) {
      activeOptionValue.value = undefined
      // The value may only be moving to another row in this update.
      void nextTick(() => {
        if (
          isOpen.value &&
          activeOptionValue.value === undefined &&
          findOption(value)
        ) {
          setActiveOptionByValue(value)
        }
      })
    }
    const record = toRaw(optionRegistry).get(value)
    if (record) {
      removedLabels.set(value, record.textValue)
      disabledValues.delete(value)
      optionRegistry.delete(value)
      bumpRegistry()
    }
  }

  function valuesInUse(): string[] {
    return selectedArray().concat(toValue(options.defaultValue) ?? [])
  }

  function selectedArray(): string[] {
    if (multiple.value) {
      const v = selectedValue.value
      return Array.isArray(v) ? [...v] : []
    }
    const single = selectedValue.value
    return typeof single === 'string' ? [single] : []
  }

  function isOptionDisabled(value: string): boolean {
    return disabled.value || Boolean(findOption(value)?.disabled)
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

  /**
   * Focus left the complete widget (input, trigger, and owned content). Requests
   * close and drops the transient query so a half-typed search never lingers
   * once the user has moved on: single selection shows the committed label
   * (or `''`), multiple selection returns to an empty query. The selection is
   * never touched. Both writes go through controllable state, so a parent that
   * owns `open` or `search` can reject them and keep its value. `search` is
   * emitted only when the query changes so consumer filtering and async
   * results match the query the input shows when it next opens.
   */
  function dismissOnFocusLeave(): void {
    close()
    const committed =
      !multiple.value && typeof selectedValue.value === 'string'
        ? (getOptionText(selectedValue.value) ?? '')
        : ''
    if (searchValue.value === committed) {
      return
    }
    searchValue.value = committed
    emitSearch(committed)
  }

  function isSelected(value: string): boolean {
    if (multiple.value) {
      return selectedArray().includes(value)
    }
    return selectedValue.value === value
  }

  function select(value: string): void {
    if (isOptionDisabled(value)) {
      return
    }
    if (multiple.value) {
      const current = selectedArray()
      const index = current.indexOf(value)
      if (index >= 0) {
        selectedValue.value = current.filter((v) => v !== value)
      } else {
        selectedValue.value = [...current, value]
      }
      return
    }
    if (allowDeselect.value && selectedValue.value === value && isOpen.value) {
      selectedValue.value = undefined
      close()
      return
    }
    selectedValue.value = value
    searchValue.value = getOptionText(value) ?? searchValue.value
    close()
  }

  /*
   * After a selection the query holds the selected label. When the value then
   * changes some other way (a deselect, or the parent clearing or replacing
   * it), that label is stale text, so the query follows the new value. A query
   * the user typed, or that a form reset just restored, is left alone.
   */
  let queryRestored = false
  watch(selectedValue, (next, previous) => {
    if (
      multiple.value ||
      queryRestored ||
      typeof previous !== 'string' ||
      searchValue.value !== getOptionText(previous)
    ) {
      return
    }
    searchValue.value =
      typeof next === 'string' ? (getOptionText(next) ?? '') : ''
  })

  function getOptionText(value: string): string | undefined {
    return findOption(value)?.textValue ?? removedLabels.get(value)
  }

  function getOptionId(value: string): string | undefined {
    return findOption(value)?.optionId
  }

  const activeDescendantId = computed<string | undefined>((previous) => {
    trackReactiveReads(registryVersion)
    const active = activeOptionValue.value
    const option = active ? findOption(active) : undefined
    // An option of a long list mounts right after it becomes active, and gets
    // its id then. Until that, the input keeps the last one.
    return option && (option.optionId ?? previous)
  })

  function activate(value: string | undefined): void {
    activeOptionValue.value = value
    if (value !== undefined) longLists.value?.reveal(value)
  }

  function moveActive(direction: 1 | -1): void {
    const enabled = enabledOptionsInOrder()
    const count = enabled.length
    let index = enabled.findIndex(
      (option) => option.value === activeOptionValue.value,
    )
    // Without a highlight, ArrowDown starts at the top and ArrowUp at the end.
    if (index < 0 && direction < 0) index = count
    activate(enabled[(index + direction + count) % count]?.value)
  }

  function setActiveOptionByValue(value: string | undefined): void {
    if (value === undefined) {
      activeOptionValue.value = undefined
      return
    }
    if (isOptionDisabled(value)) {
      return
    }
    activeOptionValue.value = value
  }

  function moveActiveFirst(): void {
    activate(enabledOptionsInOrder()[0]?.value)
  }

  function moveActiveLast(): void {
    activate(enabledOptionsInOrder().at(-1)?.value)
  }

  function emitSearch(query: string): void {
    searchRequestId += 1
    const payload: GhostComboboxSearchPayload = {
      query,
      requestId: searchRequestId,
    }
    options.onSearch?.(payload)
  }

  function onInputSearch(query: string): void {
    searchValue.value = query
    emitSearch(query)
    if (!isOpen.value) {
      open()
    }
    queueAnnouncement()
  }

  const formMirrorInputs = computed((): GhostComboboxFormInputProps[] => {
    const name = toValue(options.name)
    const form = toValue(options.form)
    if (!name) {
      return []
    }
    const base = {
      type: 'text' as const,
      form: form ?? undefined,
      disabled: disabled.value || undefined,
      tabindex: -1 as const,
      'aria-hidden': true as const,
      class: 'ghost-visually-hidden' as const,
      style: visuallyHiddenStyle,
      autocomplete: 'off' as const,
    }
    if (multiple.value) {
      const values = selectedArray()
      if (values.length === 0) {
        return [
          {
            ...base,
            name,
            value: '',
            required: required.value ? true : undefined,
          },
        ]
      }
      return values.map((value, index) => ({
        ...base,
        name,
        value,
        required: index === 0 && required.value ? true : undefined,
      }))
    }
    const value =
      typeof selectedValue.value === 'string' ? selectedValue.value : ''
    return [
      {
        ...base,
        name,
        value,
        required: required.value ? true : undefined,
      },
    ]
  })

  /**
   * What a form reset restores. A `defaultValue` in the shape of the other mode
   * selected nothing at mount, so it resets to no selection. Emitting it would
   * also hand the parent a value its `update:modelValue` type excludes.
   */
  function resetValue(): GhostComboboxValue {
    const value = toValue(options.defaultValue)
    if (multiple.value) {
      return Array.isArray(value) ? value : []
    }
    return Array.isArray(value) ? undefined : value
  }

  function applyFormReset(): void {
    selectedValue.value = resetValue()
    searchValue.value = toValue(options.defaultSearch) ?? ''
    queryRestored = true
    void nextTick(() => {
      queryRestored = false
    })
  }

  function syncFormValidity(): void {
    const el = options.getFormInput?.() ?? null
    if (!el) {
      return
    }
    const empty = multiple.value
      ? selectedArray().length === 0
      : selectedValue.value === undefined || selectedValue.value === ''
    if (required.value && empty) {
      el.setCustomValidity(
        toValue(options.messages)?.required ?? 'Select a value.',
      )
    } else {
      el.setCustomValidity('')
      constraintInvalid.value = false
    }
  }

  function handleFormInputInvalid(): void {
    constraintInvalid.value = true
  }

  watch([selectedValue, required, () => multiple.value], () => {
    syncFormValidity()
  })

  watch(
    () => {
      const m = toValue(options.messages)
      return [m?.loading, m?.empty, m?.results, m?.required] as const
    },
    () => {
      queueAnnouncement(true)
      syncFormValidity()
    },
  )

  const liveRegionProps = computed((): GhostComboboxLiveRegionProps => ({
    id: liveRegionId.value,
    class: 'ghost-visually-hidden',
    style: visuallyHiddenStyle,
    'aria-live': 'polite',
    'aria-atomic': true,
    'data-part': 'announcer',
  }))

  return {
    longLists,
    optionRegistry,
    registryVersion,
    bumpRegistry,
    valuesInUse,
    removedLabels,
    multiple,
    virtualized,
    selectedValue,
    searchValue,
    isOpen,
    loading,
    open,
    close,
    toggleOpen,
    dismissOnFocusLeave,
    disabled,
    required,
    invalid,
    allowDeselect,
    placeholder,
    defaultInputId,
    defaultContentId,
    optionOrder: computed(() => {
      trackReactiveReads(registryVersion)
      return [...toRaw(optionRegistry).keys()]
    }),
    optionCount: computed(() => {
      trackReactiveReads(registryVersion)
      return toRaw(optionRegistry).size + (longLists.value?.count() ?? 0)
    }),
    registerOption,
    unregisterOption,
    setOptionDisabled,
    setOptionTextValue,
    select,
    isSelected,
    isOptionDisabled,
    getOptionText,
    getOptionId,
    activeOptionValue,
    activeDescendantId,
    moveActive,
    setActiveOptionByValue,
    moveActiveFirst,
    moveActiveLast,
    onInputSearch,
    formMirrorInputs,
    applyFormReset,
    syncFormValidity,
    handleFormInputInvalid,
    labelVersion,
    announceMessage,
    liveRegionId,
    liveRegionProps,
  }
}

type GhostComboboxRegisterOption = (
  value: string,
  textValue: string,
  disabled: boolean,
  optionId: string,
  getElement: () => HTMLElement | null,
) => void

/**
 * Tracks the latest `search` event `requestId` from {@link GhostCombobox} so
 * async handlers can ignore stale responses without a second id source.
 */
export function useGhostComboboxAsyncSearch(): {
  /** Marks a request as the latest one. */
  begin: (requestId: number) => void
  /** Whether no newer request has started. */
  isLatest: (requestId: number) => boolean
} {
  let latest = 0
  return {
    begin(requestId: number) {
      latest = requestId
    },
    isLatest(requestId: number) {
      return requestId === latest
    },
  }
}
