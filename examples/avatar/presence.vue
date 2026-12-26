<script setup lang="ts">
import { GhostAvatar, GhostBadge } from '@ghostvue/themes'
import { GhostVisuallyHidden } from '@ghostvue/vue'

import '@ghostvue/themes/recipes/layout.css'

// An inline portrait keeps the sample self-contained. In an app this is the
// member's photo URL.
const adaPhoto =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" fill="#4338ca"/>' +
      '<circle cx="32" cy="25" r="12" fill="#c7d2fe"/>' +
      '<path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="#c7d2fe"/>' +
      '</svg>',
  )

const people = [
  {
    name: 'Ada Lovelace',
    initials: 'AL',
    photo: adaPhoto,
    state: 'Online',
    tone: 'success',
    size: 'sm',
  },
  {
    name: 'Grace Hopper',
    initials: 'GH',
    photo: undefined,
    state: 'Away',
    tone: 'warning',
    size: 'md',
  },
  {
    name: 'Alan Turing',
    initials: 'AT',
    photo: undefined,
    state: 'Offline',
    tone: 'neutral',
    size: 'lg',
  },
] as const
</script>

<template>
  <ul class="presence" aria-label="People on this page">
    <li v-for="person in people" :key="person.name">
      <span
        data-layout="corner"
        data-layout-corner="end"
        style="--ghost-layout-corner-inset: 15%"
      >
        <GhostAvatar :src="person.photo" :alt="person.name" :size="person.size">
          <!-- Without this, "AL" would be read while the photo is missing. -->
          <template #fallback>
            <span aria-hidden="true">{{ person.initials }}</span>
            <GhostVisuallyHidden>{{ person.name }}</GhostVisuallyHidden>
          </template>
        </GhostAvatar>
        <GhostBadge dot :tone="person.tone">{{ person.state }}</GhostBadge>
      </span>
    </li>
  </ul>
</template>

<style scoped>
.presence {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-md);
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
