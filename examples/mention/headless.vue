<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostInput,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionSearch,
} from '@ghostvue/vue'

const topics = ['design', 'docs', 'release', 'research']
const title = ref('')
const query = ref('')

const matches = computed(() =>
  topics.filter((topic) => topic.startsWith(query.value.toLowerCase())),
)

function search(event: GhostMentionSearch): void {
  query.value = event.query
}
</script>

<template>
  <GhostMention v-model="title" :triggers="[{ char: '#' }]" @search="search">
    <GhostMentionInput
      :as="GhostInput"
      aria-label="Task title"
      class="field"
      placeholder="Type # to add a topic"
    />
    <GhostMentionContent class="list">
      <GhostMentionOption
        v-for="topic in matches"
        :key="topic"
        class="option"
        :value="topic"
        :text-value="topic"
      />
    </GhostMentionContent>
  </GhostMention>
</template>

<style scoped>
.field {
  border: 1px solid currentcolor;
  border-radius: 4px;
  box-sizing: border-box;
  font: inherit;
  inline-size: min(100%, 24rem);
  min-block-size: 2.75rem;
  padding: 0.5rem 0.75rem;
}

/* The browser's own gray is too faint on a dark field. */
.field::placeholder {
  color: inherit;
  opacity: 0.75;
}

.list {
  background: Canvas;
  border: 1px solid currentcolor;
  border-radius: 4px;
  color: CanvasText;
  max-block-size: var(--ghost-mention-available-height);
  overflow: auto;
}

.option {
  box-sizing: border-box;
  min-block-size: 2.75rem;
  padding: 0.65rem 0.75rem;
}

.option[data-highlighted] {
  background: Highlight;
  color: HighlightText;
}
</style>
