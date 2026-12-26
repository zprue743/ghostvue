<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import {
  normalizeSwatchColor,
  type GhostColorSwatchOwnProps,
} from './ghost-color-swatch'
import type { GhostHostAttributes } from './ghost-host-attributes'

defineOptions({ inheritAttrs: false })

const props = defineProps<
  GhostColorSwatchOwnProps &
    /* @vue-ignore */ GhostHostAttributes<'span', 'color'>
>()
const attrs = useAttrs()

const fill = computed(() => normalizeSwatchColor(props.color))
const fillStyle = computed(() =>
  fill.value === null
    ? undefined
    : { '--ghost-color-swatch-color': fill.value },
)

const filled = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value : undefined

// Named swatches are images and unnamed ones are hidden, never both or neither.
// Read in the template, because attrs are not a reactive dependency of computed.
function naming() {
  const label = filled(attrs['aria-label'])
  const labelledby = filled(attrs['aria-labelledby'])
  const named = label !== undefined || labelledby !== undefined
  return {
    role: named ? 'img' : undefined,
    'aria-label': label,
    'aria-labelledby': labelledby,
    'aria-hidden': named ? undefined : ('true' as const),
  }
}

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.color,
    (color) => {
      if (fill.value === null)
        logGhostCode('GHOST191', { color: JSON.stringify(color) })
    },
    { immediate: true },
  )
}
</script>

<template>
  <span
    v-bind="{ ...$attrs, ...naming() }"
    class="ghost-color-swatch"
    data-part="root"
    :style="fillStyle"
  ></span>
</template>
