<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSplitter,
  GhostSplitterHandle,
  GhostSplitterPanel,
} from '@ghostvue/vue'

const size = ref(35)
</script>

<template>
  <GhostSplitter
    v-model:size="size"
    class="split"
    min="80px"
    secondary-min="120px"
  >
    <GhostSplitterPanel side="start" class="split__panel">
      Contents
    </GhostSplitterPanel>
    <GhostSplitterHandle class="split__handle" aria-label="Contents width">
      <span class="split__grip" />
    </GhostSplitterHandle>
    <GhostSplitterPanel side="end" class="split__panel">
      Chapter one
    </GhostSplitterPanel>
  </GhostSplitter>
</template>

<style scoped>
/* The components set the layout. Everything you see is up to you. */
.split {
  block-size: 10rem;
  border: 1px solid;
  max-inline-size: 36rem;
}

.split__panel {
  overflow: auto;
  padding: 0.75rem;
}

/* This handle takes its space from the panels. */
.split__handle {
  align-items: center;
  border-inline: 1px solid;
  cursor: col-resize;
  display: flex;
  inline-size: 1.5rem;
  justify-content: center;
}

.split__handle:focus-visible {
  outline: 3px solid;
  outline-offset: -3px;
}

.split__grip {
  block-size: 2rem;
  border-inline: 2px solid;
  inline-size: 2px;
}
</style>
