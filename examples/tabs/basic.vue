<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/vue'

const selected = ref('profile')
</script>

<template>
  <GhostTabs v-model="selected">
    <!-- GhostTabs renders no element; this block keeps the panel under the list. -->
    <div class="tabs">
      <GhostTabsList aria-label="Account settings">
        <GhostTabsTrigger value="profile">Profile</GhostTabsTrigger>
        <GhostTabsTrigger value="billing">Billing</GhostTabsTrigger>
        <GhostTabsTrigger value="security">Security</GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent value="profile">
        Manage your public profile and contact details.
      </GhostTabsContent>
      <GhostTabsContent value="billing">
        Review invoices and payment methods.
      </GhostTabsContent>
      <GhostTabsContent value="security">
        Rotate passwords and review active sessions.
      </GhostTabsContent>
    </div>
  </GhostTabs>
</template>

<style scoped>
.tabs {
  display: grid;
  gap: var(--ghost-space-stack-sm, 0.5rem);
}

/* Bare state styles keyed on the parts' data hooks; copy and restyle. */
.tabs [data-part='list'] {
  display: flex;
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
}

.tabs [data-part='trigger'] {
  padding: 0.375rem 0.75rem;
  border: 0;
  border-block-end: 2px solid transparent;
  background: none;
  color: var(--ghost-text-muted, GrayText);
  font: inherit;
}

.tabs [data-part='trigger'][data-state='active'] {
  border-block-end-color: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-text-default, CanvasText);
  font-weight: 600;
}

.tabs [data-part='trigger']:disabled {
  opacity: 0.5;
}

@media (forced-colors: active) {
  .tabs [data-part='trigger'] {
    border-block-end-color: Canvas;
  }

  .tabs [data-part='trigger'][data-state='active'] {
    border-block-end-color: Highlight;
  }
}
</style>
