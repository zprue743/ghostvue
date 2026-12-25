<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import {
  GhostSplitter,
  GhostSplitterHandle,
  GhostSplitterPanel,
} from '@ghostvue/themes'

const size = ref(55)
const isNarrow = shallowRef(false)
let query: MediaQueryList | undefined

function update(): void {
  isNarrow.value = query?.matches ?? false
}

onMounted(() => {
  query = window.matchMedia('(max-width: 40rem)')
  query.addEventListener('change', update)
  update()
})

onBeforeUnmount(() => {
  query?.removeEventListener('change', update)
})

const draft = ref(
  'Pack light. The trail starts behind the station, and the first hut is two hours up.',
)
</script>

<template>
  <GhostSplitter
    v-model:size="size"
    class="editor"
    :orientation="isNarrow ? 'vertical' : 'horizontal'"
    :min="25"
    :secondary-min="25"
  >
    <GhostSplitterPanel side="start">
      <textarea v-model="draft" aria-label="Draft" />
    </GhostSplitterPanel>
    <GhostSplitterHandle aria-label="Draft size" />
    <GhostSplitterPanel side="end">
      <p>{{ draft }}</p>
    </GhostSplitterPanel>
  </GhostSplitter>
</template>

<style scoped>
.editor {
  block-size: 16rem;
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  max-inline-size: 44rem;
  overflow: hidden;
}

.editor textarea {
  background: none;
  block-size: 100%;
  border: 0;
  box-sizing: border-box;
  color: inherit;
  display: block;
  font: inherit;
  inline-size: 100%;
  line-height: 1.6;
  padding: 1rem;
  resize: none;
}

.editor textarea:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: -2px;
}

.editor p {
  line-height: 1.6;
  margin: 0;
  padding: 1rem;
}
</style>
