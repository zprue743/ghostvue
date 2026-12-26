<script setup lang="ts">
import { computed, onMounted, useAttrs, useTemplateRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostMeterExposed, GhostMeterProps } from './ghost-meter'
import { useGhostMeter } from './use-ghost-meter'

// `role`, `data-*` and `aria-value*` belong to the meter, so they are bound
// after the consumer's attributes.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<GhostMeterProps & /* @vue-ignore */ GhostHostAttributes<'div'>>(),
  {
    min: 0,
    max: 100,
    low: undefined,
    high: undefined,
    optimum: undefined,
    valueText: undefined,
  },
)

const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')

const { rootProps, indicatorProps, context } = useGhostMeter({
  value: () => props.value,
  min: () => props.min,
  max: () => props.max,
  low: () => props.low,
  high: () => props.high,
  optimum: () => props.optimum,
  valueText: computed(() => props.valueText),
})

if (process.env.NODE_ENV !== 'production') {
  onMounted(() => {
    // Without a measurement there is no role, so nothing needs a name yet.
    watch(
      () => context.value !== null,
      (measured) => {
        if (measured && !attrs['aria-label'] && !attrs['aria-labelledby']) {
          logGhostCode('GHOST210')
        }
      },
      { immediate: true, flush: 'post' },
    )
  })
}

defineExpose<GhostMeterExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <div ref="element" v-bind="{ ...$attrs, ...rootProps }" :class="$attrs.class">
    <div v-bind="indicatorProps" />
  </div>
</template>
