import {
  computed,
  inject,
  nextTick,
  onMounted,
  onScopeDispose,
  onUnmounted,
  onUpdated,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
} from 'vue'

import { logGhostCode } from './dev-codes'
import {
  ghostContextMenuCompositeKey,
  type ContextMenuOpenSource,
} from './ghost-context-menu'
import type {
  GhostListboxModelValue,
  GhostListboxOrientation,
  GhostListboxSelectionBehavior,
  ListboxContext,
  ListboxOptionRecord,
} from './ghost-listbox'
import { isImeComposing } from './is-ime-composing'
import {
  addValues,
  dedupeValues,
  findRecoveryTarget,
  rangeValues,
  sameValues,
  toggleAllValues,
  toggleValue,
} from './listbox-selection'
import { sortByDocumentOrder } from './sort-by-document-order'
import { trackReactiveReads } from './track-reactive-reads'
import { findTypeaheadMatch } from './typeahead-match'
import { useControllableState } from './use-controllable-state'
import { ghostKbdNavigator, isAppleNavigator } from './use-ghost-kbd'
import { resolveTextDirection } from './text-direction'

/** APG typeahead window; matches Select, menus, and trees. */
const TYPEAHEAD_MS = 500

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Meta', 'Alt', 'AltGraph'])

type ListboxModelUnion = string | string[] | undefined

interface ListboxRootOptions<Emitted extends ListboxModelUnion> {
  /** Read once: the selection shape is fixed at setup. */
  multiple: boolean
  modelValue: MaybeRefOrGetter<unknown>
  defaultValue: MaybeRefOrGetter<unknown>
  selectionFollowsFocus: MaybeRefOrGetter<boolean>
  selectionBehavior: MaybeRefOrGetter<GhostListboxSelectionBehavior>
  orientation: MaybeRefOrGetter<GhostListboxOrientation>
  loop: MaybeRefOrGetter<boolean>
  disabled: MaybeRefOrGetter<boolean>
  hostTag: MaybeRefOrGetter<string>
  rootElement: MaybeRefOrGetter<HTMLElement | null>
  onValueChange: (value: Emitted) => void
}

type ListboxRoot = ReturnType<typeof createListboxRoot>

/**
 * Internal state of `GhostListbox`: controlled or uncontrolled selection, a
 * registry of mounted options, the reactive tab stop (rendered as
 * `tabindex`, as in `GhostTree`), keyboard and pointer gestures, typeahead,
 * focus recovery after removal, and the context-menu handshake.
 *
 * Not a public composable (the spec defers `useGhostListbox`). Setup never
 * touches `document`; DOM listeners are attached by the root after mount.
 */
export function useListboxRoot<Multiple extends boolean>(
  options: ListboxRootOptions<GhostListboxModelValue<Multiple>>,
): ListboxRoot
export function useListboxRoot(
  options: ListboxRootOptions<ListboxModelUnion>,
): ListboxRoot {
  // The emitted shape follows `options.multiple`, which the root derives from
  // the same `Multiple` prop and fixes at setup.
  return createListboxRoot(options)
}

function createListboxRoot(options: ListboxRootOptions<ListboxModelUnion>) {
  const multiple = options.multiple
  const disabled = computed(() => toValue(options.disabled))

  // ---------------------------------------------------------------- selection

  // `allowControlledUndefined`: once a parent has passed a value, a later
  // `undefined` is a controlled empty selection (as in GhostTree).
  const singleState = multiple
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
          options.onValueChange(next)
        },
        allowControlledUndefined: true,
      })

  const multipleState = multiple
    ? useControllableState<readonly string[]>({
        prop: () => {
          const raw = toValue(options.modelValue)
          return isStringArray(raw) ? raw : undefined
        },
        // Copied at setup so later mutation of the seed is never observed.
        defaultValue: () => {
          const raw = toValue(options.defaultValue)
          return isStringArray(raw) ? dedupeValues(raw) : []
        },
        onChange: (next) => {
          // Every emit is a fresh, duplicate-free array the receiver owns.
          options.onValueChange(dedupeValues(next))
        },
      })
    : null

  const selectedValues = computed<readonly string[]>(() => {
    if (multipleState) {
      return dedupeValues(multipleState.value)
    }
    const value = singleState?.value
    return typeof value === 'string' ? [value] : []
  })
  const selectedSet = computed(() => new Set(selectedValues.value))

  function isSelected(value: string): boolean {
    return selectedSet.value.has(value)
  }

  /** One emit per gesture, none when nothing changes. */
  function setSelection(next: readonly string[]): void {
    if (multipleState) {
      if (!sameValues(selectedValues.value, next)) {
        multipleState.value = next
      }
      return
    }
    if (singleState && next[0] !== undefined && singleState.value !== next[0]) {
      singleState.value = next[0]
    }
  }

  // ----------------------------------------------------------------- registry

  // A plain Set/Map plus a version counter: registering n options is O(n) and
  // whole-list readers depend on `registryVersion` (same pattern as Tree).
  const records = new Set<ListboxOptionRecord>()
  const byValue = new Map<string, ListboxOptionRecord[]>()
  const registryVersion = shallowRef(0)
  /** Bumped when a keyed reorder changes the entry tab stop. */
  const orderVersion = shallowRef(0)
  const mounted = shallowRef(false)

  /**
   * The option that owns `value`: the first in rendered order when consumers
   * render duplicates (a consumer error), else registration order.
   */
  function ownerOf(value: string): ListboxOptionRecord | undefined {
    const list = byValue.get(value)
    if (!list || list.length === 0) {
      return undefined
    }
    if (list.length === 1) {
      return list[0]
    }
    return sortByDocumentOrder(list, (record) => record.getElement())[0]
  }

  function isOwner(record: ListboxOptionRecord): boolean {
    trackReactiveReads(registryVersion)
    return ownerOf(record.value) === record
  }

  function isOptionDisabled(value: string, record: ListboxOptionRecord) {
    return disabled.value || record.isDisabled() || !isOwner(record)
  }

  /** Mounted, owning, enabled option for `value`. */
  function isEligible(value: string): boolean {
    trackReactiveReads(registryVersion)
    const owner = ownerOf(value)
    return owner !== undefined && !disabled.value && !owner.isDisabled()
  }

  function elementOf(value: string | undefined): HTMLElement | null {
    if (value === undefined) {
      return null
    }
    return ownerOf(value)?.getElement() ?? null
  }

  /** Every mounted owner value in rendered order (disabled included). */
  function orderedValues(): string[] {
    const owners = [...records].filter(
      (record) =>
        ownerOf(record.value) === record &&
        record.getElement()?.isConnected === true,
    )
    return sortByDocumentOrder(owners, (record) => record.getElement()).map(
      (record) => record.value,
    )
  }

  function navigableValues(): string[] {
    return orderedValues().filter((value) => isEligible(value))
  }

  /** Earliest record in rendered order; registration order before mount. */
  function earliest(
    list: readonly ListboxOptionRecord[],
  ): ListboxOptionRecord | undefined {
    let best: ListboxOptionRecord | undefined
    let bestElement: HTMLElement | null = null
    for (const record of list) {
      const element = record.getElement()
      const connected = element?.isConnected === true ? element : null
      if (!best) {
        best = record
        bestElement = connected
        continue
      }
      if (connected && !bestElement) {
        best = record
        bestElement = connected
      } else if (
        connected &&
        bestElement &&
        bestElement.compareDocumentPosition(connected) &
          Node.DOCUMENT_POSITION_PRECEDING
      ) {
        best = record
        bestElement = connected
      }
    }
    return best
  }

  // ------------------------------------------------------------ tab stop

  /** Last option the user, `focusOption`, or recovery made active. */
  const activeRef = shallowRef<string | undefined>(undefined)
  const focusedValue = shallowRef<string | undefined>(undefined)

  /**
   * The tab stop. Follows the entry rule (first selected enabled option in
   * rendered order, else the first enabled option) until something makes an
   * option active. Before mount it uses registration order, and withholds
   * the stop while a selected value has not rendered, so the server and the
   * hydration render agree (spec: SSR and hydration).
   */
  const activeValue = computed<string | undefined>(() => {
    trackReactiveReads(registryVersion, orderVersion)
    if (disabled.value) {
      return undefined
    }
    const active = activeRef.value
    if (active !== undefined && isEligible(active)) {
      return active
    }
    return entryValue()
  })

  /** The entry rule alone (no active option). */
  function entryValue(): string | undefined {
    const eligible = [...records].filter(
      (record) => isOwner(record) && !record.isDisabled(),
    )
    if (selectedValues.value.length > 0) {
      const selected = eligible.filter((record) =>
        selectedSet.value.has(record.value),
      )
      if (selected.length > 0) {
        return earliest(selected)?.value
      }
      if (!mounted.value) {
        return undefined
      }
    }
    return earliest(eligible)?.value
  }

  // Keyed reorders move option nodes without registering or mounting them,
  // so nothing above re-reads document order. After each root update, while
  // the entry rule decides the stop, re-check it against the DOM (one linear
  // pass, no sort) and invalidate the stop only when the order changed it.
  // Duplicate values (a consumer error) are owned by the first option in
  // rendered order, and keyed moves can change which one that is. Only
  // values with several options are tracked, so this costs nothing in the
  // usual case.
  const duplicateOwners = new Map<string, ListboxOptionRecord>()

  function duplicateOwnershipChanged(): boolean {
    let changed = false
    for (const [value, list] of byValue) {
      if (list.length < 2) {
        continue
      }
      const owner = ownerOf(value)
      if (owner && duplicateOwners.get(value) !== owner) {
        duplicateOwners.set(value, owner)
        changed = true
      }
    }
    for (const value of duplicateOwners.keys()) {
      if ((byValue.get(value)?.length ?? 0) < 2) {
        duplicateOwners.delete(value)
      }
    }
    return changed
  }

  onUpdated(() => {
    if (!mounted.value) {
      return
    }
    if (duplicateOwnershipChanged()) {
      registryVersion.value++
      // The value is unchanged, so the `activeValue` focus hand-off never
      // runs; a focused option that lost ownership is now disabled, and
      // disabled options never hold focus, so move focus to the tab stop.
      const focused = recordFromTarget(document.activeElement)
      if (focused && ownerOf(focused.value) !== focused) {
        focusTabStop({ preventScroll: true })
      }
      return
    }
    if (disabled.value) {
      return
    }
    const active = activeRef.value
    if (active !== undefined && isEligible(active)) {
      return
    }
    if (entryValue() !== activeValue.value) {
      orderVersion.value++
    }
  })

  /** The root is the stop for a disabled list, and for an empty one after mount. */
  const rootTabbable = computed(
    () => disabled.value || (mounted.value && activeValue.value === undefined),
  )

  function scrollIntoView(element: HTMLElement): void {
    if (typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }

  function focusValue(value: string, scroll: boolean): boolean {
    if (!isEligible(value)) {
      return false
    }
    activeRef.value = value
    const element = elementOf(value)
    if (!element) {
      return false
    }
    element.focus({ preventScroll: true })
    if (scroll) {
      scrollIntoView(element)
    }
    return true
  }

  function focusTabStop(focusOptions?: FocusOptions): void {
    const value = activeValue.value
    const element = elementOf(value)
    if (value !== undefined && element) {
      element.focus(focusOptions)
      return
    }
    toValue(options.rootElement)?.focus(focusOptions)
  }

  function focusOption(value: string, focusOptions?: FocusOptions): boolean {
    return focusValue(value, focusOptions?.preventScroll !== true)
  }

  // ---------------------------------------------------- removal recovery

  interface PendingRecovery {
    /** Value of the removed option, which another row may show by now. */
    value: string
    /**
     * Every connected record in rendered order before the update, duplicates
     * included. Recovery anchors on the removed option's surviving neighbors
     * in it, and a record missing from it is new in this update.
     */
    snapshot: ListboxOptionRecord[]
    index: number
    hadFocus: boolean
  }
  let pendingRecovery: PendingRecovery | null = null

  /**
   * Applies a pending removal recovery against the options mounted now.
   * Returns whether the removed option held DOM focus.
   */
  function applyPendingRecovery(): boolean {
    const pending = pendingRecovery
    if (!pending) {
      return false
    }
    pendingRecovery = null
    // Index keys and changed keys hand the value to another row: the option
    // is still there, so it stays active.
    if (isEligible(pending.value)) {
      activeRef.value = pending.value
      return pending.hadFocus
    }
    const ordered = sortByDocumentOrder(
      [...records].filter((entry) => entry.getElement()?.isConnected === true),
      (entry) => entry.getElement(),
    )
    // Recovery moves only the tab stop, never the selection.
    activeRef.value = findRecoveryTarget(
      pending.snapshot,
      pending.index,
      ordered,
      (record) =>
        records.has(record) &&
        ownerOf(record.value) === record &&
        isEligible(record.value) &&
        record.getElement()?.isConnected === true,
    )?.value
    return pending.hadFocus
  }

  function scheduleRecovery(record: ListboxOptionRecord): void {
    if (pendingRecovery) {
      return
    }
    const element = record.getElement()
    const snapshot = sortByDocumentOrder(
      [...records].filter((entry) => entry.getElement()?.isConnected === true),
      (entry) => entry.getElement(),
    )
    const active = document.activeElement
    pendingRecovery = {
      value: record.value,
      snapshot,
      index: snapshot.indexOf(record),
      hadFocus: element !== null && active !== null && element.contains(active),
    }
    void nextTick(() => {
      if (!applyPendingRecovery()) {
        return
      }
      const target = elementOf(activeValue.value)
      if (target) {
        target.focus({ preventScroll: true })
      } else {
        // The root only becomes focusable after it renders its tabindex.
        void nextTick(() => {
          toValue(options.rootElement)?.focus({ preventScroll: true })
        })
      }
    })
  }

  /**
   * During an update two rows can hold one value for a moment (index keys, a
   * changed `key`), so only a duplicate that is left after it is reported.
   */
  function warnDuplicate(value: string): void {
    if (!mounted.value) {
      logGhostCode('GHOST031', { value })
      return
    }
    void nextTick(() => {
      if ((byValue.get(value)?.length ?? 0) > 1) {
        logGhostCode('GHOST031', { value })
      }
    })
  }

  function registerOption(record: ListboxOptionRecord): () => void {
    const list = byValue.get(record.value)
    if (list && list.length > 0) {
      if (process.env.NODE_ENV !== 'production') {
        warnDuplicate(record.value)
      }
      list.push(record)
    } else {
      byValue.set(record.value, [record])
    }
    records.add(record)
    registryVersion.value++
    return () => {
      if (!records.has(record)) {
        return
      }
      if (
        typeof document !== 'undefined' &&
        mounted.value &&
        activeValue.value === record.value &&
        // With index keys, the row that takes over the value registers first
        // and may own it already while this one still holds focus.
        (ownerOf(record.value) === record ||
          record.getElement()?.contains(document.activeElement) === true)
      ) {
        scheduleRecovery(record)
      }
      records.delete(record)
      const remaining = (byValue.get(record.value) ?? []).filter(
        (entry) => entry !== record,
      )
      if (remaining.length > 0) {
        byValue.set(record.value, remaining)
      } else {
        byValue.delete(record.value)
      }
      registryVersion.value++
    }
  }

  function notifyOptionMounted(): void {
    registryVersion.value++
  }

  // ------------------------------------------------------------- anchor

  let anchor: string | undefined
  let anchorSet = false

  function setAnchor(value: string): void {
    anchor = value
    anchorSet = true
  }

  /**
   * The anchor starts as the first selected option in rendered order, else
   * the first enabled one. If a set anchor unmounts, ranges start from the
   * active option.
   */
  function currentAnchor(ordered: readonly string[]): string | undefined {
    if (anchorSet) {
      return anchor !== undefined && ordered.includes(anchor)
        ? anchor
        : activeValue.value
    }
    return (
      ordered.find((value) => isSelected(value)) ??
      ordered.find((value) => isEligible(value))
    )
  }

  // ------------------------------------------------------------ gestures

  function selectOnly(value: string): void {
    setSelection([value])
  }

  function toggle(value: string): void {
    setSelection(toggleValue(selectedValues.value, value))
  }

  function selectRange(
    from: string | undefined,
    to: string,
    replace: boolean,
  ): void {
    const range = rangeValues(orderedValues(), from ?? to, to, isEligible)
    setSelection(replace ? range : addValues(selectedValues.value, range))
  }

  function isApple(): boolean {
    return isAppleNavigator(ghostKbdNavigator.read())
  }

  // ----------------------------------------------------------- typeahead

  let typeaheadQuery = ''
  let typeaheadTimer: ReturnType<typeof setTimeout> | undefined

  function clearTypeahead(): void {
    typeaheadQuery = ''
    if (typeaheadTimer !== undefined) {
      clearTimeout(typeaheadTimer)
      typeaheadTimer = undefined
    }
  }

  onScopeDispose(clearTypeahead)

  function textOf(value: string): string {
    return ownerOf(value)?.getTextValue() ?? ''
  }

  function runTypeahead(current: string, key: string): string | undefined {
    typeaheadQuery += key
    if (typeaheadTimer !== undefined) {
      clearTimeout(typeaheadTimer)
    }
    typeaheadTimer = setTimeout(clearTypeahead, TYPEAHEAD_MS)
    const navigable = navigableValues()
    return findTypeaheadMatch(
      navigable,
      typeaheadQuery,
      navigable.includes(current) ? current : undefined,
      textOf,
    )
  }

  // ----------------------------------------------------------- DOM helpers

  function recordFromTarget(
    target: EventTarget | null,
  ): ListboxOptionRecord | undefined {
    const root = toValue(options.rootElement)
    if (!root || typeof Element === 'undefined') {
      return undefined
    }
    if (!(target instanceof Element) || !root.contains(target)) {
      return undefined
    }
    const optionElement = target.closest('[role="option"]')
    if (!optionElement || !root.contains(optionElement)) {
      return undefined
    }
    for (const record of records) {
      if (record.getElement() === optionElement) {
        return record
      }
    }
    return undefined
  }

  /** `1` / `-1` for a movement arrow in the current orientation, else 0. */
  function arrowDelta(key: string): 1 | -1 | 0 {
    if (toValue(options.orientation) === 'horizontal') {
      const rtl = resolveTextDirection(toValue(options.rootElement)) === 'rtl'
      if (key === 'ArrowRight') return rtl ? -1 : 1
      if (key === 'ArrowLeft') return rtl ? 1 : -1
      return 0
    }
    if (key === 'ArrowDown') return 1
    if (key === 'ArrowUp') return -1
    return 0
  }

  function step(current: string, delta: 1 | -1): string | undefined {
    const navigable = navigableValues()
    const index = navigable.indexOf(current)
    if (index < 0) {
      return navigable[0]
    }
    const next = index + delta
    if (next >= 0 && next < navigable.length) {
      return navigable[next]
    }
    if (toValue(options.loop) && navigable.length > 1) {
      return delta > 0 ? navigable[0] : navigable[navigable.length - 1]
    }
    return undefined
  }

  // ------------------------------------------------------------ keyboard

  function handleKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || disabled.value || isImeComposing(event)) {
      return
    }
    if (MODIFIER_KEYS.has(event.key)) {
      // Modifier-only keydowns keep the typeahead buffer.
      return
    }
    if (event.altKey) {
      // Alt chords are never handled, but a non-printable one (Alt+ArrowDown)
      // still ends the current query, like any other non-printable key.
      if (event.key.length !== 1) {
        clearTypeahead()
      }
      return
    }
    const record = recordFromTarget(event.target)
    if (!record) {
      return
    }
    const current = record.value
    const apple = isApple()
    // On macOS Cmd takes the place of Ctrl and Ctrl chords are not handled;
    // elsewhere Meta chords are not handled.
    const primary = apple ? event.metaKey : event.ctrlKey
    const foreign = apple ? event.ctrlKey : event.metaKey
    const printable = event.key.length === 1
    if (!printable || primary || foreign) {
      clearTypeahead()
    }
    if (foreign) {
      return
    }
    const followsFocus = !multiple && toValue(options.selectionFollowsFocus)

    const moveTo = (target: string | undefined): string | undefined => {
      if (target === undefined || target === current) {
        return undefined
      }
      return focusValue(target, true) ? target : undefined
    }

    const delta = arrowDelta(event.key)
    const isHomeEnd = event.key === 'Home' || event.key === 'End'

    if (primary) {
      if (!multiple) {
        return
      }
      if (event.shiftKey && isHomeEnd) {
        event.preventDefault()
        const navigable = navigableValues()
        const end =
          event.key === 'Home' ? navigable[0] : navigable[navigable.length - 1]
        if (end === undefined) {
          return
        }
        selectRange(current, end, false)
        moveTo(end)
        return
      }
      if (!event.shiftKey && (event.key === 'a' || event.key === 'A')) {
        event.preventDefault()
        setSelection(toggleAllValues(selectedValues.value, navigableValues()))
      }
      return
    }

    if (delta !== 0) {
      event.preventDefault()
      const moved = moveTo(step(current, delta))
      if (moved === undefined) {
        return
      }
      if (multiple) {
        // Shift+Arrow toggles the newly focused option; the anchor stays.
        if (event.shiftKey) toggle(moved)
      } else if (followsFocus) {
        selectOnly(moved)
      }
      return
    }

    if (isHomeEnd) {
      // Shift+Home / Shift+End is unlisted in multiple mode.
      if (multiple && event.shiftKey) {
        return
      }
      event.preventDefault()
      const navigable = navigableValues()
      const moved = moveTo(
        event.key === 'Home' ? navigable[0] : navigable[navigable.length - 1],
      )
      if (moved !== undefined && followsFocus) {
        selectOnly(moved)
      }
      return
    }

    if (event.key === 'Enter') {
      if (!multiple && !event.shiftKey && isEligible(current)) {
        event.preventDefault()
        selectOnly(current)
      }
      return
    }

    if (event.key === ' ' && typeaheadQuery.length === 0) {
      if (!isEligible(current)) {
        return
      }
      if (multiple) {
        event.preventDefault()
        if (event.shiftKey) {
          selectRange(currentAnchor(orderedValues()), current, false)
        } else {
          toggle(current)
          setAnchor(current)
        }
      } else if (!event.shiftKey) {
        event.preventDefault()
        selectOnly(current)
      }
      return
    }

    if (!printable) {
      return
    }
    // Space inside an active query is part of the text ("Design review").
    event.preventDefault()
    const match = runTypeahead(current, event.key)
    const moved = moveTo(match)
    if (moved !== undefined && followsFocus) {
      selectOnly(moved)
    }
  }

  // ------------------------------------------------------------- pointer

  let ignoreNextClick = false

  function handlePointerdown(): void {
    ignoreNextClick = false
  }

  function handleMousedown(event: MouseEvent): void {
    if (event.defaultPrevented) {
      return
    }
    const record = recordFromTarget(event.target)
    if (!record) {
      return
    }
    if (isOptionDisabled(record.value, record)) {
      // A disabled option never takes focus from the pointer, including a
      // secondary button (browsers focus on that mousedown too).
      event.preventDefault()
      return
    }
    if (event.button === 0 && event.shiftKey) {
      // Keep Shift+click from extending the page's text selection; the
      // default would also have focused the option, so focus it here.
      event.preventDefault()
      record.getElement()?.focus({ preventScroll: true })
    }
  }

  function handleClick(event: MouseEvent): void {
    if (ignoreNextClick) {
      // The long-press that opened the context menu already chose the row.
      ignoreNextClick = false
      return
    }
    if (event.defaultPrevented || event.button !== 0 || disabled.value) {
      return
    }
    const record = recordFromTarget(event.target)
    if (!record || isOptionDisabled(record.value, record)) {
      return
    }
    const value = record.value
    const apple = isApple()
    // On macOS Ctrl+click is a secondary click (the context-menu path).
    if (apple && event.ctrlKey) {
      return
    }
    activeRef.value = value
    const element = record.getElement()
    if (element && document.activeElement !== element) {
      element.focus({ preventScroll: true })
    }
    if (!multiple) {
      selectOnly(value)
      return
    }
    const toggleModifier = apple ? event.metaKey : event.ctrlKey
    const replace = toValue(options.selectionBehavior) === 'replace'
    if (event.shiftKey) {
      selectRange(currentAnchor(orderedValues()), value, replace)
      return
    }
    if (toggleModifier || !replace) {
      toggle(value)
    } else {
      selectOnly(value)
    }
    setAnchor(value)
  }

  // --------------------------------------------------------------- focus

  function handleFocusIn(event: FocusEvent): void {
    const record = recordFromTarget(event.target)
    if (
      record &&
      isEligible(record.value) &&
      ownerOf(record.value) === record
    ) {
      activeRef.value = record.value
      focusedValue.value = record.value
    } else {
      focusedValue.value = undefined
    }
  }

  function handleFocusOut(event: FocusEvent): void {
    const root = toValue(options.rootElement)
    const next = event.relatedTarget
    if (!root || !(next instanceof Node) || !root.contains(next)) {
      focusedValue.value = undefined
      clearTypeahead()
    }
  }

  // Focus follows the tab stop when the element that held focus stops being
  // a valid stop: an empty list that gains its first enabled option hands
  // focus from the root to that option, and an option that becomes disabled
  // (its own flag or the root's) hands focus to the new active option, or to
  // the root of a list that is now disabled or has no enabled option, since
  // disabled options never hold focus (spec: Focus behavior). Removal is left
  // to the recovery rule above. Focus is read before the render, because
  // dropping the root's tabindex would blur it first.
  let handOffFocus = false
  watch(
    activeValue,
    (value, previous) => {
      handOffFocus = false
      const active = document.activeElement
      if (previous === undefined && value !== undefined) {
        const root = toValue(options.rootElement)
        handOffFocus = root !== null && active === root
        return
      }
      // Read the focused option from the DOM rather than `previous`: the
      // option and the disabling change can land in the same tick.
      const focused = recordFromTarget(active)
      handOffFocus =
        focused !== undefined &&
        ownerOf(focused.value) === focused &&
        !isEligible(focused.value)
    },
    { flush: 'pre' },
  )
  watch(
    activeValue,
    (value) => {
      if (!handOffFocus) {
        return
      }
      handOffFocus = false
      const target =
        value === undefined ? toValue(options.rootElement) : elementOf(value)
      target?.focus({ preventScroll: true })
    },
    { flush: 'post' },
  )

  // ------------------------------------------- context-menu handshake

  const compositeHost = inject(ghostContextMenuCompositeKey, null)

  /**
   * Context-menu selection rule: the menu is for the option it was opened
   * on, focused and active; an unselected option replaces the selection.
   * Vetoes (returns `null`) for anything that is not an enabled option.
   */
  function resolveContextMenu(
    _source: ContextMenuOpenSource,
    origin: Element | null,
  ): HTMLElement | null {
    if (disabled.value) {
      return null
    }
    const record = recordFromTarget(origin)
    if (!record || isOptionDisabled(record.value, record)) {
      return null
    }
    const element = record.getElement()
    if (!element) {
      return null
    }
    activeRef.value = record.value
    if (document.activeElement !== element) {
      element.focus({ preventScroll: true })
    }
    if (!isSelected(record.value)) {
      selectOnly(record.value)
      setAnchor(record.value)
    }
    return element
  }

  let unregisterComposite: (() => void) | undefined

  onMounted(() => {
    mounted.value = true
    if (!compositeHost) {
      return
    }
    if (
      process.env.NODE_ENV !== 'production' &&
      compositeHost.focusTarget() === 'self'
    ) {
      logGhostCode('GHOST038')
    }
    unregisterComposite = compositeHost.register({
      resolve: resolveContextMenu,
      longPressOpened() {
        ignoreNextClick = true
      },
      restoreFocus() {
        applyPendingRecovery()
        focusTabStop({ preventScroll: true })
      },
    })
  })

  onUnmounted(() => {
    unregisterComposite?.()
  })

  if (process.env.NODE_ENV !== 'production') {
    if (multiple && toValue(options.selectionFollowsFocus)) {
      logGhostCode('GHOST037')
    }
    watch(
      () => toValue(options.selectionFollowsFocus),
      (next) => {
        if (multiple && next) logGhostCode('GHOST037')
      },
    )
  }

  const context: ListboxContext = {
    multiple,
    hostTag: computed(() => toValue(options.hostTag)),
    disabled,
    activeValue,
    focusedValue,
    isSelected,
    isOptionDisabled,
    registerOption,
    notifyOptionMounted,
  }

  return {
    context,
    selectedValues,
    activeValue,
    rootTabbable,
    focusTabStop,
    focusOption,
    handleKeydown,
    handlePointerdown,
    handleMousedown,
    handleClick,
    handleFocusIn,
    handleFocusOut,
  }
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}
