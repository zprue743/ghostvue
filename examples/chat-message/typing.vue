<script setup lang="ts">
import { GhostAvatar, GhostChatMessage } from '@ghostvue/themes'
</script>

<template>
  <ol
    class="chat-typing"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      list-style: none;
      margin: 0;
      padding: 0;
      max-inline-size: 36rem;
    "
    role="list"
  >
    <li>
      <GhostChatMessage side="end">
        <template #header>
          <span class="chat-typing__author">You</span>
          <time datetime="2026-03-02T10:44:00Z">10:44</time>
        </template>
        <bdi>Is the staging deploy finished?</bdi>
      </GhostChatMessage>
    </li>
    <li>
      <!-- The same instance later switches to streaming, then complete. -->
      <GhostChatMessage status="typing" typing-label="Tideline is typing">
        <template #avatar>
          <GhostAvatar name="Tideline" size="sm" aria-hidden="true" />
        </template>
        <template #header>
          <span class="chat-typing__author">Tideline</span>
        </template>
      </GhostChatMessage>
    </li>
  </ol>
</template>

<style scoped>
li {
  margin: 0;
}

.chat-typing__author {
  color: var(--ghost-surface-fg);
  font-weight: var(--ghost-type-weight-medium);
}
</style>
