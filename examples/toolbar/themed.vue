<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostSeparator, GhostToolbar } from '@ghostvue/themes'

const action = ref('No annotation added')
</script>

<template>
  <div class="toolbar-themed-example">
    <GhostToolbar label="Annotation tools" orientation="vertical">
      <GhostButton size="sm" @click="action = 'Added a text annotation'">
        Text
      </GhostButton>
      <GhostButton size="sm" @click="action = 'Added a highlight'">
        Highlight
      </GhostButton>
      <GhostSeparator orientation="horizontal" :decorative="false" />
      <GhostButton
        size="sm"
        variant="outline"
        @click="action = 'No annotation added'"
      >
        Clear
      </GhostButton>
    </GhostToolbar>
    <p role="status">{{ action }}</p>
  </div>
</template>

<style scoped>
.toolbar-themed-example {
  display: grid;
  justify-items: start;
  gap: var(--ghost-space-gap-sm);
}
</style>
