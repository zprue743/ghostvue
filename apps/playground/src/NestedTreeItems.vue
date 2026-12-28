<script setup lang="ts">
import {
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
  type GhostTreeVirtualItem,
} from '@ghostvue/themes'

/** The items of a long tree, written the ordinary way for a comparison. */
defineProps<{ items: readonly GhostTreeVirtualItem[] }>()
</script>

<template>
  <GhostTreeItem
    v-for="item in items"
    :key="item.value"
    :value="item.value"
    :disabled="item.disabled ?? false"
    :text-value="item.label"
  >
    <GhostTreeTrigger>{{ item.label }}</GhostTreeTrigger>
    <GhostTreeGroup
      v-if="item.hasChildren || item.children?.length"
      disable-animation
    >
      <NestedTreeItems :items="item.children ?? []" />
    </GhostTreeGroup>
  </GhostTreeItem>
</template>
