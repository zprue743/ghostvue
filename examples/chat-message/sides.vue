<script setup lang="ts">
import { GhostAvatar, GhostChatMessage } from '@ghostvue/themes'

const messages = [
  {
    id: 1,
    author: 'Northstar Studio',
    mine: false,
    at: '2026-03-02T10:42:00Z',
    time: '10:42',
    text: 'Can you review the release notes before the 2 PM cut?',
  },
  {
    id: 2,
    author: 'You',
    mine: true,
    at: '2026-03-02T10:44:00Z',
    time: '10:44',
    text: 'On it. I will leave comments in the draft by 1:30.',
  },
] as const
</script>

<template>
  <ol
    class="chat-sides"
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
    <li v-for="message in messages" :key="message.id">
      <GhostChatMessage :side="message.mine ? 'end' : 'start'">
        <template #avatar>
          <GhostAvatar :name="message.author" size="sm" aria-hidden="true" />
        </template>
        <template #header>
          <span class="chat-sides__author">{{ message.author }}</span>
          <time :datetime="message.at">{{ message.time }}</time>
        </template>
        <bdi>{{ message.text }}</bdi>
      </GhostChatMessage>
    </li>
  </ol>
</template>

<style scoped>
li {
  margin: 0;
}

.chat-sides__author {
  color: var(--ghost-surface-fg);
  font-weight: var(--ghost-type-weight-medium);
}
</style>
