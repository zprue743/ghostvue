<script setup lang="ts">
import { inject, onMounted, onUnmounted } from 'vue'

import {
  ghostComboboxGroupLabelKey,
  type GhostComboboxLabelElement,
} from './ghost-combobox'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostId } from './use-ghost-id'

const labelProps = withDefaults(
  defineProps<
    {
      as?: GhostComboboxLabelElement
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
  },
)

const groupLabel = inject(ghostComboboxGroupLabelKey, null)

const labelId = useGhostId('ghost-combobox-label')
onMounted(() => {
  groupLabel?.setLabelId(labelId.value)
})

onUnmounted(() => {
  groupLabel?.setLabelId(null)
})
</script>

<template>
  <component :is="labelProps.as" :id="labelId" data-part="label">
    <slot />
  </component>
</template>
