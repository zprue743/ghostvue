<script setup lang="ts">
import { computed, inject, watchPostEffect } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostSelectContextKey,
  type GhostSelectContext,
  type GhostSelectValueSlotProps,
} from './ghost-select'

defineProps</* @vue-ignore */ GhostHostAttributes<'span'>>()

const injected = inject(ghostSelectContextKey)
if (!injected) {
  throw new Error('GhostSelectValue must be used inside GhostSelect')
}
const context: GhostSelectContext = injected

defineSlots<{
  default?: (props: GhostSelectValueSlotProps) => unknown
  placeholder?: () => unknown
}>()

// Follows only the options of the chosen values, so `getLabel` is not called
// again for every option that comes or goes.
const texts = computed(() =>
  context.selectedValues.value.map((value) => context.getOptionText(value)),
)

const slotProps = computed<GhostSelectValueSlotProps>(() => {
  const values = context.selectedValues.value
  const labels = values.map((value, index) => texts.value[index] ?? value)
  return { values, labels }
})

// Not from `slots`: a wrapper can forward a slot that nobody filled.
let showsDefaultText = false

/** Called by the template only where no slot content takes its place. */
function defaultText(): string | undefined {
  const { labels } = slotProps.value
  if (labels.length === 0) {
    return context.placeholder.value
  }
  if (process.env.NODE_ENV !== 'production') {
    showsDefaultText = true
  }
  return labels.join(context.messages.value?.listSeparator ?? ', ')
}

const hasSelection = computed(() => context.selectedValues.value.length > 0)

if (process.env.NODE_ENV !== 'production') {
  // After the update, because the list is usually set up after this part.
  const stop = watchPostEffect(() => {
    const unnamed = context.selectedValues.value[texts.value.indexOf(undefined)]
    if (
      unnamed !== undefined &&
      context.optionsPending.value &&
      showsDefaultText
    ) {
      logGhostCode('GHOST300', { value: unnamed })
      stop()
    }
  })
}
</script>

<template>
  <span data-part="value" :data-state="hasSelection ? 'checked' : undefined">
    <slot v-if="hasSelection" v-bind="slotProps">{{ defaultText() }}</slot>
    <slot v-else name="placeholder">{{ defaultText() }}</slot>
  </span>
</template>
