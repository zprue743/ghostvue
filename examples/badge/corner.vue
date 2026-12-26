<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostBadge, GhostButton, GhostIcon } from '@ghostvue/themes'

import '@ghostvue/themes/recipes/layout.css'

const bell = [
  'M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z',
  'M10 20a2.2 2.2 0 0 0 4 0',
]

const unread = ref(3)

// The button says the count, so the badge is hidden from assistive technology.
// Otherwise a screen reader would read "3" twice.
const label = computed(() =>
  unread.value > 0
    ? `Notifications, ${String(unread.value)} unread`
    : 'Notifications',
)
</script>

<template>
  <div class="corner-demo">
    <span data-layout="corner">
      <GhostButton
        icon-only
        variant="outline"
        tone="neutral"
        :aria-label="label"
        @click="unread = 0"
      >
        <GhostIcon :path="bell" />
      </GhostButton>
      <GhostBadge
        v-if="unread > 0"
        tone="danger"
        variant="solid"
        aria-hidden="true"
      >
        {{ unread }}
      </GhostBadge>
    </span>

    <GhostButton size="sm" variant="ghost" tone="neutral" @click="unread += 1">
      Add a notification
    </GhostButton>

    <!-- Nothing else says what this dot means, so it carries the words. -->
    <span class="corner-demo__build">
      <GhostBadge dot tone="success">Passing:</GhostBadge>
      Build 1204
    </span>
  </div>
</template>

<style scoped>
.corner-demo,
.corner-demo__build {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
}

.corner-demo {
  color: var(--ghost-text-default);
  font-family: var(--ghost-type-family-sans);
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-lg);
  /* The badge takes no space, so leave room for the half that sticks out. */
  padding-block-start: var(--ghost-space-inset-sm);
}

.corner-demo__build {
  gap: var(--ghost-space-gap-sm);
}
</style>
