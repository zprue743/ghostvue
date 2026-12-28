<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
} from '@ghostvue/vue'

const shelves = [
  {
    value: 'fiction',
    label: 'Fiction',
    children: [
      { value: 'crime', label: 'Crime' },
      { value: 'poetry', label: 'Poetry' },
    ],
  },
  {
    value: 'science',
    label: 'Science',
    children: [
      { value: 'biology', label: 'Biology' },
      { value: 'physics', label: 'Physics' },
    ],
  },
]
const shelf = ref('poetry')
</script>

<template>
  <GhostTreeSelect v-model="shelf" :items="shelves">
    <GhostTreeSelectTrigger aria-label="Shelf" class="field">
      <GhostTreeSelectValue />
      <span aria-hidden="true">▾</span>
    </GhostTreeSelectTrigger>
    <GhostTreeSelectContent class="panel" />
  </GhostTreeSelect>
</template>

<style scoped>
.field {
  background: Canvas;
  border: 1px solid currentcolor;
  border-radius: 4px;
  color: CanvasText;
  display: flex;
  font: inherit;
  inline-size: min(100%, 18rem);
  justify-content: space-between;
  min-block-size: 2.75rem;
  padding: 0.5rem 0.75rem;
}

.panel {
  background: Canvas;
  border: 1px solid currentcolor;
  border-radius: 4px;
  box-sizing: border-box;
  color: CanvasText;
  inline-size: 18rem;
  max-block-size: var(--ghost-tree-select-available-height);
  max-inline-size: 100vw;
  overflow: auto;
  padding: 0.5rem;
}

.panel :deep([data-part='search']) {
  box-sizing: border-box;
  font: inherit;
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding-inline: 0.5rem;
}

.panel :deep([data-part='tree']) {
  max-block-size: 18rem;
  overflow: auto;
}

.panel :deep(ul) {
  list-style: none;
  margin: 0;
  padding: 0;
}

.panel :deep([data-part='item']) {
  outline: none;
}

.panel :deep([data-part='trigger']) {
  align-items: center;
  display: flex;
  min-block-size: 2.25rem;
  padding-inline-start: calc((var(--ghost-tree-level) - 1) * 1.5rem);
}

.panel :deep([data-part='item']:focus-visible > [data-part='trigger']) {
  outline: 2px solid currentcolor;
  outline-offset: -2px;
}

.panel :deep([data-part='trigger'][data-selected]) {
  font-weight: 700;
}

.panel :deep([data-part='toggle']) {
  inline-size: 1.5rem;
  text-align: center;
}

.panel :deep([data-part='toggle'])::before {
  content: '+';
}

.panel :deep([data-part='toggle'][data-state='open'])::before {
  content: '-';
}
</style>
