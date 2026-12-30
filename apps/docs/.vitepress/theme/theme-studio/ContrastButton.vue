<script setup lang="ts">
import { computed } from 'vue'

import { GhostBadge, GhostButton } from '@ghostvue/themes'

import { problemCount } from './use-contrast-report'

/* Opens the contrast report. Its count is of both modes. */
const props = defineProps<{ count: number }>()
const open = defineModel<boolean>('open', { required: true })

const label = computed(() => `Contrast, ${problemCount(props.count)}`)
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
    <GhostBadge v-if="count > 0" size="sm" tone="danger" variant="solid">{{
      count
    }}</GhostBadge>
  </GhostButton>
</template>
