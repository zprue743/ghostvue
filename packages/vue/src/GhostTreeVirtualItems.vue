<script setup lang="ts" generic="TItem extends GhostTreeVirtualItem">
import {
  computed,
  inject,
  provide,
  type ComponentPublicInstance,
  type VNode,
} from 'vue'

import {
  ghostTreeContextKey,
  type GhostTreeVirtualItem,
  type GhostTreeVirtualItemsExposed,
  type GhostTreeVirtualItemSlotProps,
  type GhostTreeVirtualItemsProps,
} from './ghost-tree'
import GhostTreeItem from './GhostTreeItem.vue'
import GhostTreeTrigger from './GhostTreeTrigger.vue'
import {
  treeRootKey,
  useTreeLongList,
  type TreeLongRow,
} from './tree-long-list'

const props = withDefaults(defineProps<GhostTreeVirtualItemsProps<TItem>>(), {
  indeterminate: () => [],
  overscan: 5,
})

defineSlots<{
  /** Content of one row, with a GhostTreeTrigger. Its `label` when not set. */
  default?(props: GhostTreeVirtualItemSlotProps<TItem>): unknown
}>()

const context = inject(ghostTreeContextKey)
const root = inject(treeRootKey)
if (!context || !root) {
  throw new Error('GhostTreeVirtualItems must be used inside GhostTree')
}

const { virtual, getRow, scrollToItem, rowMounted, rowRemoved } =
  useTreeLongList(root, props)

/*
 * The root knows these items from `items`, so a mounted row adds nothing to its
 * registry, and scrolling changes nothing there.
 */
provide(ghostTreeContextKey, {
  ...context,
  tree: {
    ...context.tree,
    registerNode: () => () => {
      // Nothing to undo.
    },
  },
  getRow,
})

/** A themed root passes its look on, because the app does not write the rows. */
const themed = 'data-themed' in root.attrs ? '' : undefined

const partlyChecked = computed(() => new Set(props.indeterminate))

type Child =
  | { readonly key: string; readonly style: { readonly blockSize: string } }
  | { readonly key: string; readonly row: TreeLongRow }

/** The spacers and rows to render, in document order. */
const children = computed(() =>
  virtual.rows.value.flatMap((entry): Child[] => {
    if (entry.type === 'space') {
      const style = { blockSize: `${String(entry.size)}px` }
      return [{ key: `space:${entry.key}`, style }]
    }
    const row = getRow(entry.key)
    return row ? [{ key: `item:${entry.key}`, row }] : []
  }),
)

function setStart(element: Element | ComponentPublicInstance | null): void {
  virtual.start.value = element as HTMLElement | null
}

// Sound: every row is made from an item of `items` or one of its descendants.
const itemOf = (row: TreeLongRow) =>
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
  row.item as GhostTreeVirtualItemSlotProps<TItem>['item']

defineExpose<GhostTreeVirtualItemsExposed>({ scrollToItem })
</script>

<template>
  <template v-for="(child, at) in children" :key="child.key">
    <GhostTreeItem
      v-if="'row' in child"
      v-slot="slotProps"
      :value="child.row.value"
      :disabled="child.row.isDisabled()"
      :text-value="child.row.item.label"
      :indeterminate="partlyChecked.has(child.row.value)"
      :aria-level="child.row.level"
      :aria-posinset="child.row.position"
      :aria-setsize="child.row.siblingCount"
      :aria-busy="child.row.item.loading ? 'true' : undefined"
      :data-themed="themed"
      @vue:mounted="
        (vnode: VNode) => rowMounted(child.row.value, vnode.el as HTMLElement)
      "
      @vue:before-unmount="
        (vnode: VNode) => rowRemoved(child.row.value, vnode.el as HTMLElement)
      "
    >
      <slot v-bind="slotProps" :item="itemOf(child.row)">
        <GhostTreeTrigger :data-themed="themed">{{
          child.row.item.label
        }}</GhostTreeTrigger>
      </slot>
    </GhostTreeItem>
    <li
      v-else
      :ref="at === 0 ? setStart : undefined"
      aria-hidden="true"
      data-virtual-spacer
      :style="child.style"
    />
  </template>
</template>
