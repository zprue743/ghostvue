import {
  computed,
  shallowReactive,
  toRaw,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue'

import type {
  GhostComboboxContext,
  GhostComboboxOptionRecord,
  GhostComboboxVirtualItem,
} from './ghost-combobox'
import { sortByDocumentOrder } from './sort-by-document-order'
import { trackReactiveReads } from './track-reactive-reads'

/** An option of a long list as the root sees it. It has no id until it mounts. */
export type ComboboxLongListOption = Omit<
  GhostComboboxOptionRecord,
  'optionId' | 'getElement'
> & { optionId: string | undefined }

/**
 * Options that the root knows from data, because most are not mounted: one per
 * {@link GhostComboboxVirtualOptions}.
 */
export interface ComboboxLongList {
  items: () => readonly GhostComboboxVirtualItem[]
  enabledCount: () => number
  get: (value: string) => ComboboxLongListOption | undefined
  /** Marks where the list is in the document. */
  getElement: () => Node | null
  /** Scrolls to an option of this list. */
  reveal: (value: string) => void
}

/** The long lists of one combobox. */
export interface ComboboxLongLists {
  /** A list adds itself here while it exists. */
  lists: Set<ComboboxLongList>
  /**
   * Call it after the items changed or the list went away, with the items from
   * before by value.
   */
  itemsChanged: (
    previous: ReadonlyMap<string, GhostComboboxVirtualItem>,
  ) => void
  /** Number of options in front of a list. */
  offsetOf: (list: ComboboxLongList) => number
  get: ComboboxLongList['get']
  reveal: ComboboxLongList['reveal']
  /** Every option of the combobox in document order, mounted or not. */
  getOptions: () => readonly Pick<
    GhostComboboxVirtualItem,
    'value' | 'disabled'
  >[]
  getOptionPosition: GhostComboboxContext['getOptionPosition']
  /** Number of options in the lists, or of enabled ones. */
  count: (enabled?: boolean) => number
}

/** What the root offers its long lists. */
export interface ComboboxRootInternals {
  /**
   * Set by the first long list. The code for them is not part of the root, so
   * a combobox without one does not load it.
   */
  longLists: ShallowRef<ComboboxLongLists | undefined>
  /** Ordinary options by value. */
  optionRegistry: ReadonlyMap<string, GhostComboboxOptionRecord>
  /** Changes with every registered option. */
  registryVersion: Ref<number>
  /** Counts the options again and announces the number. */
  bumpRegistry: () => void
  /** Values that are selected or restored by a form reset. */
  valuesInUse: () => string[]
  /** Labels of options that left the list. */
  removedLabels: Map<string, string>
}

export const comboboxRootKey: InjectionKey<
  ComboboxRootInternals &
    Pick<GhostComboboxContext, 'activeOptionValue' | 'optionCount'>
> = Symbol('ghost-combobox-root')

export function createComboboxLongLists({
  optionRegistry,
  registryVersion,
  bumpRegistry,
  valuesInUse,
  removedLabels,
  activeOptionValue,
  optionCount,
}: ComboboxRootInternals &
  Pick<
    GhostComboboxContext,
    'activeOptionValue' | 'optionCount'
  >): ComboboxLongLists {
  const lists = shallowReactive(new Set<ComboboxLongList>())

  function get(value: string): ComboboxLongListOption | undefined {
    for (const list of lists) {
      const option = list.get(value)
      if (option) return option
    }
    return undefined
  }

  const inOrder = (): (GhostComboboxOptionRecord | ComboboxLongList)[] =>
    sortByDocumentOrder<GhostComboboxOptionRecord | ComboboxLongList>(
      [...toRaw(optionRegistry).values(), ...lists],
      (entry) => entry.getElement(),
    )

  /** Number of options in front of each list, and of each option by value. */
  const offsets = computed(() => {
    trackReactiveReads(registryVersion)
    const result = new Map<string | ComboboxLongList, number>()
    let count = 0
    for (const entry of inOrder()) {
      const isList = 'items' in entry
      result.set(isList ? entry : entry.value, count)
      count += isList ? entry.items().length : 1
    }
    return result
  })

  return {
    lists,
    get,
    itemsChanged(previous) {
      const find = (value: string) => optionRegistry.get(value) ?? get(value)
      for (const value of valuesInUse()) {
        const label = previous.get(value)?.label
        if (label !== undefined && !find(value)) removedLabels.set(value, label)
      }
      const active = activeOptionValue.value
      // Enter must not choose an option that is gone or disabled, or one that
      // the user did not pick.
      if (active !== undefined && previous.has(active)) {
        const option = find(active)
        if (!option || option.disabled) activeOptionValue.value = undefined
      }
      bumpRegistry()
    },
    offsetOf: (list) => offsets.value.get(list) ?? 0,
    reveal(value) {
      for (const list of lists) list.reveal(value)
    },
    getOptions: () =>
      inOrder().flatMap<Pick<GhostComboboxVirtualItem, 'value' | 'disabled'>>(
        (entry) => ('items' in entry ? entry.items() : entry),
      ),
    getOptionPosition(value) {
      const offset = lists.size > 0 ? offsets.value.get(value) : undefined
      return offset === undefined
        ? undefined
        : { 'aria-posinset': offset + 1, 'aria-setsize': optionCount.value }
    },
    count(enabled) {
      let count = 0
      for (const list of lists) {
        count += enabled ? list.enabledCount() : list.items().length
      }
      return count
    },
  }
}
