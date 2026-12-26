<script setup lang="ts">
import { type VNodeArrayChildren } from 'vue'

import { isEmptyChildren } from './vnode-content'

/* Footer of a GhostToolCall, there only while its slot renders something. */
const slots = defineSlots<{ default?: () => unknown }>()

function hasContent(): boolean {
  const nodes = slots.default?.() as VNodeArrayChildren | undefined
  return nodes !== undefined && !isEmptyChildren(nodes)
}
</script>

<template>
  <div v-if="hasContent()" data-part="footer">
    <slot />
  </div>
</template>
