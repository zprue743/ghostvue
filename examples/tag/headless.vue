<script setup lang="ts">
import { ref } from 'vue'

import { GhostTag, GhostTagGroup } from '@ghostvue/vue'

const topics = ref([
  { id: 'design', name: 'Design' },
  { id: 'research', name: 'Research' },
  { id: 'accessibility', name: 'Accessibility' },
])

function unfollow(id: string): void {
  topics.value = topics.value.filter((topic) => topic.id !== id)
}
</script>

<template>
  <GhostTagGroup class="topics" aria-label="Topics you follow">
    <GhostTag
      v-for="topic in topics"
      :key="topic.id"
      class="topic"
      removable
      :messages="{ removeLabel: `Stop following ${topic.name}` }"
      @remove="unfollow(topic.id)"
    >
      <a :href="`#topic-${topic.id}`">{{ topic.name }}</a>
      <template #removeIcon>
        <svg viewBox="0 0 16 16" width="14" height="14" focusable="false">
          <path
            d="M4 4l8 8M12 4l-8 8"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          />
        </svg>
      </template>
    </GhostTag>
  </GhostTagGroup>
</template>

<style scoped>
.topics {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.topic {
  align-items: center;
  border: 1px solid currentColor;
  border-radius: 0.25rem;
  display: inline-flex;
  gap: 0.25rem;
  padding-inline-start: 0.5rem;
}

.topic a {
  color: inherit;
}

.topic svg {
  display: block;
}

.topic :deep([data-part='remove']) {
  align-items: center;
  background: none;
  block-size: 1.75rem;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: inline-flex;
  inline-size: 1.75rem;
  justify-content: center;
  padding: 0;
}

.topic :deep([data-part='remove']:focus-visible) {
  outline: 2px solid currentColor;
}
</style>
