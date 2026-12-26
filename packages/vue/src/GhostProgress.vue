<script setup lang="ts">
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostProgress } from './use-ghost-progress'

// Declared props only; native HTML/ARIA stay fallthrough so the generator omits them.
const props = withDefaults(
  defineProps<
    {
      value?: number | null | undefined
      max?: number
      label?: string | undefined
      valueText?: string | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    value: undefined,
    max: 100,
    label: undefined,
    valueText: undefined,
  },
)

const slots = defineSlots<{
  /**
   * Text for shapes with room for it, such as a ring. Hidden from assistive
   * technology, which reads `valueText` instead.
   */
  default?(props: {
    percent: number | null
    value: number | null
    max: number
  }): unknown
}>()

const { rootProps, indicatorProps, percent, value, max } = useGhostProgress({
  value: () => props.value,
  max: () => props.max,
  label: () => props.label,
  valueText: () => props.valueText,
})
</script>

<template>
  <div v-bind="rootProps">
    <div v-bind="indicatorProps" />
    <span v-if="slots.default" data-part="value" aria-hidden="true">
      <slot :percent="percent" :value="value" :max="max" />
    </span>
  </div>
</template>
