<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, watch } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostScrollAreaExposed,
  GhostScrollAreaProps,
} from './ghost-scroll-area'
import { useGhostScrollArea } from './use-ghost-scroll-area'

defineOptions({
  inheritAttrs: false,
})

// Explicit `stuck: undefined` prevents Vue from coercing an omitted boolean
// prop to `false`, preserving uncontrolled mode in useControllableState.
const props = withDefaults(
  defineProps<
    GhostScrollAreaProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    orientation: 'vertical',
    type: 'auto',
    stickToBottom: false,
    stuck: undefined,
  },
)

const emit = defineEmits<{
  /** Emitted when the component changes whether the view is following. */
  'update:stuck': [stuck: boolean]
}>()

defineSlots<{
  default(): unknown
}>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')

const { as, rootProps, scheduleOverflowMeasure, scrollToBottom } =
  useGhostScrollArea(
    {
      as: () => props.as,
      label: () => props.label,
      orientation: () => props.orientation,
      type: () => props.type,
      stickToBottom: () => props.stickToBottom,
      stuck: () => props.stuck,
      onStuckChange: (next) => {
        emit('update:stuck', next)
      },
    },
    element,
  )

const hostAttrs = computed(() => ({
  ...attrs,
  ...rootProps.value,
  class: [attrs.class, rootProps.value.class],
  style: [attrs.style, rootProps.value.style],
}))

watch(
  () => element.value,
  () => {
    scheduleOverflowMeasure()
  },
)

defineExpose<GhostScrollAreaExposed>({
  get element() {
    return element.value ?? undefined
  },
  scrollToBottom,
})
</script>

<template>
  <component :is="as" ref="element" v-bind="hostAttrs">
    <slot />
  </component>
</template>
