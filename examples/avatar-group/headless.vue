<script setup lang="ts">
import {
  GhostAvatar,
  GhostAvatarGroup,
  GhostVisuallyHidden,
} from '@ghostvue/vue'

const authors = [
  { id: 'ada', name: 'Ada Lovelace', url: '#ada' },
  { id: 'grace', name: 'Grace Hopper', url: '#grace' },
  { id: 'alan', name: 'Alan Turing', url: '#alan' },
]
</script>

<template>
  <GhostAvatarGroup
    class="authors"
    :items="authors"
    :max="2"
    aria-label="Authors"
  >
    <!-- Extra fields such as `url` keep their type in the slot. -->
    <template #item="{ item }">
      <a :href="item.url">
        <GhostAvatar :name="item.name" aria-hidden="true" />
        <GhostVisuallyHidden>{{ item.name }}</GhostVisuallyHidden>
      </a>
    </template>
  </GhostAvatarGroup>
</template>

<style scoped>
.authors {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.authors a {
  align-items: center;
  block-size: 2.75rem;
  border: 1px solid currentcolor;
  border-radius: 50%;
  color: inherit;
  display: flex;
  inline-size: 2.75rem;
  justify-content: center;
  position: relative;
  text-decoration: none;
}
</style>
