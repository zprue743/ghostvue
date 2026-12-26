<script setup lang="ts">
import { GhostAvatarGroup } from '@ghostvue/themes'

// The server sends the first few guests and the size of the whole list.
const guests = [
  { id: 'g-1', name: 'Noor Haddad' },
  { id: 'g-2', name: 'Ben Ortiz' },
  { id: 'g-3', name: 'Cara Ngo' },
]
const guestCount = 128
</script>

<template>
  <div class="event">
    <GhostAvatarGroup
      size="sm"
      :items="guests"
      :total="guestCount"
      :messages="{ overflow: (count) => `${count} more guests` }"
      aria-label="Guests"
    />
    <span class="event__text">{{ guestCount }} people are going</span>
  </div>
</template>

<style scoped>
.event {
  align-items: center;
  color: var(--ghost-text-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}
</style>
