<script setup lang="ts">
import { inject } from 'vue'

import {
  ghostFieldContextKey,
  type GhostFieldControlExposed,
  type GhostFieldControlSlotProps,
} from './ghost-field'
import { useFieldControlProps } from './use-ghost-field'

const context = inject(ghostFieldContextKey)
if (!context) {
  throw new Error('GhostFieldControl must be used inside GhostField')
}

defineSlots<{
  default(props: GhostFieldControlSlotProps): unknown
}>()

const slotProps = useFieldControlProps(context)

defineExpose<GhostFieldControlExposed>({
  get element() {
    return null
  },
})
</script>

<template>
  <slot v-bind="slotProps" />
</template>
