<script setup lang="ts">
import type { VNodeChild } from 'vue'

import type { GhostTreeSelectContext } from './ghost-tree-select'
import GhostTreeGroup from './GhostTreeGroup.vue'
import GhostTreeItem from './GhostTreeItem.vue'
import GhostTreeTrigger from './GhostTreeTrigger.vue'
import type { TreeSelectRow } from './tree-select-view'

/** The items of one level and, through their groups, the levels below. */
const props = defineProps<{
  context: GhostTreeSelectContext
  rows: readonly TreeSelectRow[]
  /** Off while the content opens, so open branches have their full height. */
  animated: boolean
}>()

const isLoading = (row: TreeSelectRow): boolean =>
  row.expanded && row.node.item.loading === true

/** The `item` slot of the root, or the label. */
function RowLabel({ row }: { row: TreeSelectRow }): VNodeChild {
  const { item, level } = row.node
  return (props.context.slots().item?.({
    item,
    level,
    selected: item.value === props.context.value.value,
    expanded: row.expanded,
    match: row.match,
  }) ?? item.label) as VNodeChild
}
RowLabel.props = ['row']
</script>

<template>
  <GhostTreeItem
    v-for="row in rows"
    :key="row.node.item.value"
    v-slot="{ toggle }"
    :value="row.node.item.value"
    :disabled="row.node.item.disabled ?? false"
    :text-value="row.node.item.label"
    :aria-busy="isLoading(row) ? 'true' : undefined"
    :data-match="row.match ? '' : undefined"
  >
    <GhostTreeTrigger action="select">
      <!-- The row leaves a prevented press alone, so this one only opens. -->
      <span
        v-if="row.node.branch"
        data-part="toggle"
        :data-state="row.expanded ? 'open' : 'closed'"
        aria-hidden="true"
        @click.prevent="toggle()"
      ></span>
      <span data-part="label"><RowLabel :row="row" /></span>
    </GhostTreeTrigger>
    <GhostTreeGroup v-if="row.node.branch" :disable-animation="!animated">
      <TreeSelectRows
        v-if="row.expanded"
        :context="context"
        :rows="row.children"
        :animated="animated"
      />
      <li v-if="isLoading(row)" role="none" data-part="loading">
        {{ context.messages.value.loading }}
      </li>
    </GhostTreeGroup>
  </GhostTreeItem>
</template>
