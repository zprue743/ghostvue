<script setup lang="ts">
import type { OptionChecksParts } from './option-checks-parts'

/* The options of one list in OptionChecks.vue: every state and own marks. */
defineProps<{ parts: OptionChecksParts; count: number }>()
</script>

<template>
  <component :is="parts.group">
    <component :is="parts.label">Topics</component>
    <component :is="parts.option" value="docs">Documentation</component>
    <component :is="parts.option" value="bug">Bug</component>
    <component :is="parts.option" value="locked" disabled>Locked</component>
    <component :is="parts.option" value="long">
      Follow-up work for a later release that needs a decision by the team first
    </component>
  </component>
  <component :is="parts.option" value="own">
    Own mark
    <span data-part="item-indicator" aria-hidden="true">P</span>
  </component>
  <component :is="parts.option" value="nested">
    <span>Nested<span data-part="item-indicator" aria-hidden="true" /></span>
  </component>
  <component
    :is="parts.option"
    v-for="index in count"
    :key="index"
    :value="`more-${String(index)}`"
  >
    More {{ index }}
  </component>
</template>
