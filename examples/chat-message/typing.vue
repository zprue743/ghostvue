<script setup lang="ts">
import { GhostAvatar, GhostChatMessage } from '@ghostvue/themes'
</script>

<template>
  <ol class="chat-typing" role="list">
    <li>
      <GhostChatMessage side="end">
        <template #header>
          <span class="chat-typing__author">You</span>
          <time datetime="2026-03-02T10:44:00Z">10:44</time>
        </template>
        Is the staging deploy finished?
      </GhostChatMessage>
    </li>
    <li>
      <!-- The same instance later switches to streaming, then complete. -->
      <GhostChatMessage status="typing" typing-label="Grace Hopper is typing">
        <template #avatar>
          <GhostAvatar name="Grace Hopper" size="sm" aria-hidden="true" />
        </template>
        <template #header>
          <span class="chat-typing__author">Grace Hopper</span>
        </template>
      </GhostChatMessage>
    </li>
  </ol>
</template>

<style scoped>
.chat-typing {
  display: grid;
  gap: var(--ghost-space-gap-md);
  list-style: none;
  margin: 0;
  max-inline-size: 36rem;
  padding: 0;
}

.chat-typing > li {
  margin: 0;
}

.chat-typing__author {
  color: var(--ghost-surface-fg);
  font-weight: var(--ghost-type-weight-medium);
}
</style>
