<script setup lang="ts">
import { computed, useAttrs } from 'vue'

import type { GhostDropdownMenuGroupElement } from './ghost-dropdown-menu'
import type { GhostHostAttributes } from './ghost-host-attributes'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      as?: GhostDropdownMenuGroupElement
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
