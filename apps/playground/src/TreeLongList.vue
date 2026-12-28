<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostTree,
  GhostTreeTrigger,
  GhostTreeVirtualItems,
  type GhostTreeExposed,
  type GhostTreeVirtualItem,
  type GhostTreeVirtualItemsExposed,
} from '@ghostvue/themes'

import NestedTreeItems from './NestedTreeItems.vue'

/*
 * Browser fixture for a tree with thousands of items
 * (tests/e2e/tree-long-list.spec.ts). The query picks the variant:
 *
 * - `count`: number of items without children, 10,000 when absent.
 * - `folders`: a small folder, one with 5,000 files, and 200 more files.
 * - `pair`: the same small data in a nested tree and in a long one.
 * - `open`: values of the open branches, split by commas.
 * - `selected`: value of the selected item.
 * - `flat`: nothing scrolls.
 *
 * `window.longList` changes the data without a click, which would move focus.
 * tests/support/long-list-cases.ts describes it. `window.longTree` does the same
 * for data with branches.
 */
const query = new URLSearchParams(location.search)

/** Every item follows from its key. Every third label wraps. */
function createItem(key: string): GhostTreeVirtualItem {
  const number = Number(key.split('-').at(-1))
  return {
    value: key,
    label:
      number % 3 === 0
        ? `Item ${String(number)} with a much longer label that takes more than one line in a narrow tree`
        : `Item ${String(number)}`,
  }
}

function createItems(prefix: string, count: number): GhostTreeVirtualItem[] {
  return Array.from({ length: count }, (_, at) =>
    createItem(`${prefix}-${String(at + 1)}`),
  )
}

const folders: GhostTreeVirtualItem[] = [
  { value: 'small', label: 'Small', children: createItems('small', 3) },
  { value: 'big', label: 'Big', children: createItems('big', 5000) },
  { value: 'later', label: 'Later', hasChildren: true },
  ...createItems('file', 200),
  { value: 'zebra', label: 'Zebra' },
]

const pair: GhostTreeVirtualItem[] = [
  {
    value: 'apps',
    label: 'Apps',
    children: [
      { value: 'web', label: 'Web', children: createItems('web', 12) },
      { value: 'empty', label: 'Empty', hasChildren: true },
      { value: 'old', label: 'Old', disabled: true },
      { value: 'api', label: 'API', children: createItems('api', 4) },
    ],
  },
  {
    value: 'locked',
    label: 'Locked',
    disabled: true,
    children: createItems('locked', 3),
  },
  { value: 'docs', label: 'Docs', children: createItems('docs', 30) },
  { value: 'license', label: 'License' },
  { value: 'readme', label: 'Readme' },
]

const isPair = query.has('pair')
const items = shallowRef<readonly GhostTreeVirtualItem[]>(
  isPair
    ? pair
    : query.has('folders')
      ? folders
      : createItems('item', Number(query.get('count') ?? 10_000)),
)
const initiallyOpen = query.get('open')?.split(',') ?? []
const open = shallowRef(initiallyOpen)
const nestedOpen = shallowRef(initiallyOpen)
const selected = shallowRef(query.get('selected') ?? undefined)
const nestedSelected = shallowRef(selected.value)
const list = useTemplateRef<GhostTreeVirtualItemsExposed>('list')
const tree = useTemplateRef<GhostTreeExposed>('tree')

const keys = computed(() => items.value.map(({ value }) => value))

declare global {
  interface Window {
    longTree: {
      setItems: (items: readonly GhostTreeVirtualItem[]) => void
      items: () => readonly GhostTreeVirtualItem[]
      setOpen: (values: string[]) => void
      open: () => readonly string[]
      scrollToItem: (value: string) => boolean | undefined
      focus: () => void
    }
  }
}
// ComboboxLongList.vue declares `longList`.
window.longList = {
  keys: () => keys.value,
  setKeys(next) {
    items.value = next.map(createItem)
  },
  count: () => items.value.length,
}
window.longTree = {
  setItems(next) {
    items.value = next
  },
  items: () => items.value,
  setOpen(values) {
    open.value = values
  },
  open: () => open.value,
  scrollToItem: (value) => list.value?.scrollToItem(value),
  focus() {
    tree.value?.focus()
  },
}
</script>

<template>
  <div class="field">
    <button type="button" data-testid="long-before">Before</button>
    <GhostTree
      v-if="isPair"
      v-model="nestedSelected"
      v-model:expanded="nestedOpen"
      aria-label="Nested"
      data-testid="nested-tree"
      class="long-tree"
    >
      <NestedTreeItems :items="items" />
    </GhostTree>
    <GhostTree
      ref="tree"
      v-model="selected"
      v-model:expanded="open"
      aria-label="Items"
      data-testid="long-tree"
      :class="{ 'long-tree': !query.has('flat') }"
    >
      <GhostTreeVirtualItems ref="list" v-slot="{ item, level }" :items="items">
        <GhostTreeTrigger>
          <span>{{ item.label }}</span>
          <small aria-hidden="true">{{ level }}</small>
        </GhostTreeTrigger>
      </GhostTreeVirtualItems>
    </GhostTree>
    <p>
      Chosen: <output data-testid="long-value">{{ selected }}</output>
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

/* Leaves room for the tests to resize the tree on both axes. */
.long-tree {
  max-block-size: 60dvh;
  overflow: auto;
}
</style>
