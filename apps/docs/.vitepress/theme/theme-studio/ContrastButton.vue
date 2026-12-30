<script setup lang="ts">
import { computed } from 'vue'

import { GhostBadge, GhostButton } from '@ghostvue/themes'

import { problemCount } from './use-contrast-report'

const props = defineProps<{
  /** Problems in both modes. `undefined` until a theme has been checked. */
  count: number | undefined
}>()
const open = defineModel<boolean>('open', { required: true })

const label = computed(() =>
  props.count === undefined
    ? 'Contrast'
    : `Contrast, ${problemCount(props.count)}`,
)
</script>

<template>
  <GhostButton
    variant="outline"
    tone="neutral"
    size="sm"
    :aria-label="label"
    :aria-expanded="open"
    @click="open = !open"
  >
    Contrast
    <GhostBadge v-if="count" size="sm" tone="danger" variant="solid">{{
      count
    }}</GhostBadge>
  </GhostButton>
</template>
