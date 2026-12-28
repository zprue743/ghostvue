<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxGroup,
  GhostComboboxInput,
  GhostComboboxLabel,
  GhostComboboxOption,
  GhostComboboxVirtualOptions,
  type GhostComboboxVirtualItem,
} from '@ghostvue/themes'

/*
 * Browser fixture for a combobox with thousands of options
 * (tests/e2e/combobox-long-list.spec.ts). The query picks the variant:
 *
 * - `count`: number of generated options, 10,000 when absent.
 * - `mixed`: puts an ordinary option in front, and a second long list and an
 *   ordinary option after them.
 * - `disabled`: disables options 11 to 60.
 * - `flat`: nothing scrolls.
 *
 * `window.longList` changes the data without a click, which would close the
 * list. tests/support/long-list-cases.ts describes it.
 * `window.addOptions` puts more ordinary options in front.
 */
interface Item extends GhostComboboxVirtualItem {
  readonly note: string
}

const query = new URLSearchParams(location.search)
const mixed = query.has('mixed')
const ownOptions = shallowRef(mixed ? ['first'] : [])

function createKeys(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, at) => `${prefix}-${String(at + 1)}`)
}

/** Every option follows from its key. Every third label wraps. */
function createItem(key: string): Item {
  const number = Number(key.split('-')[1])
  const isLong = number % 3 === 0
  return {
    value: key,
    label: isLong
      ? `Item ${String(number)} with a much longer label that takes more than one line in a narrow list`
      : `Item ${String(number)}`,
    note: `Note ${String(number)}`,
    disabled: query.has('disabled') && number > 10 && number <= 60,
  }
}

const search = shallowRef('')
const value = shallowRef<string>()
const keys = shallowRef<readonly string[]>(
  createKeys('item', Number(query.get('count') ?? 10_000)),
)
const items = computed(() => keys.value.map(createItem))
const otherItems = mixed ? createKeys('other', 50).map(createItem) : []

const text = computed(() => search.value.trim().toLowerCase())
const isMatch = (item: Item): boolean =>
  item.label.toLowerCase().includes(text.value)
const matches = computed(() =>
  text.value ? items.value.filter(isMatch) : items.value,
)
const otherMatches = computed(() => otherItems.filter(isMatch))

declare global {
  interface Window {
    longList: {
      keys: () => readonly string[]
      setKeys: (keys: readonly string[]) => void
      count: () => number
    }
    addOptions: (values: readonly string[]) => void
  }
}
window.longList = {
  keys: () => keys.value,
  setKeys(next) {
    keys.value = next
  },
  count: () =>
    matches.value.length +
    otherMatches.value.length +
    ownOptions.value.length +
    (mixed ? 1 : 0),
}
window.addOptions = (values) => {
  ownOptions.value = [...values, ...ownOptions.value]
}
</script>

<template>
  <div class="field">
    <GhostCombobox v-model="value" v-model:search="search">
      <GhostComboboxInput aria-label="Item" data-testid="long-input" />
      <GhostComboboxContent
        :class="query.has('flat') ? 'flat-content' : 'long-content'"
        data-testid="long-content"
      >
        <GhostComboboxOption
          v-for="option in ownOptions"
          :key="option"
          :value="option"
        >
          The option {{ option }}
        </GhostComboboxOption>
        <GhostComboboxGroup>
          <GhostComboboxLabel>Items</GhostComboboxLabel>
          <GhostComboboxVirtualOptions v-slot="{ item }" :items="matches">
            {{ item.label }} <small>{{ item.note }}</small>
          </GhostComboboxVirtualOptions>
        </GhostComboboxGroup>
        <template v-if="mixed">
          <GhostComboboxGroup>
            <GhostComboboxLabel>Other items</GhostComboboxLabel>
            <GhostComboboxVirtualOptions :items="otherMatches" />
          </GhostComboboxGroup>
          <GhostComboboxOption value="last">The last one</GhostComboboxOption>
        </template>
        <GhostComboboxEmpty>No items match.</GhostComboboxEmpty>
      </GhostComboboxContent>
    </GhostCombobox>
    <p>
      Chosen: <output data-testid="long-value">{{ value }}</output>
    </p>
    <button type="button" data-testid="long-outside">Outside</button>
  </div>
</template>

<style>
body {
  margin: 0;
}

.field {
  inline-size: 50vw;
  padding: 20px;
}

/* Leaves room for the tests to resize the list on both axes. */
.long-content {
  max-block-size: min(60dvh, var(--ghost-combobox-available-height));
}

.flat-content {
  max-block-size: none;
  overflow: visible;
}
</style>
