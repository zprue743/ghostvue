<script setup lang="ts">
import type { GhostCodeBlockMessages } from './ghost-code-block'
import GhostCodeBlock from './GhostCodeBlock.vue'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Input or result of a GhostToolCall. The visible title is short; the region
 * and the copy button use `label`, which differs between calls on a page.
 */
defineProps<{
  code: string
  title: string
  label: string
  messages: Partial<GhostCodeBlockMessages>
  foldLines?: number
}>()
</script>

<template>
  <GhostCodeBlock
    :code="code"
    :title="label"
    :fold-lines="foldLines"
    :messages="messages"
  >
    <template #title>
      <span aria-hidden="true">{{ title }}</span>
      <span :style="visuallyHiddenStyle">{{ label }}</span>
    </template>
  </GhostCodeBlock>
</template>
