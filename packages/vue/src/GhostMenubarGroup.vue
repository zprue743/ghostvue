<script setup lang="ts">
import { computed, useAttrs } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostMenubarGroupElement } from './ghost-menubar'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      as?: GhostMenubarGroupElement
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
  },
)

const attrs = useAttrs()

const groupAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  return {
    ...rest,
    role: 'group',
    'data-part': 'group',
  }
})
</script>

<template>
  <component :is="props.as" v-bind="groupAttrs">
    <slot />
  </component>
</template>
