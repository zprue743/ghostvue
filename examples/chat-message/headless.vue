<script setup lang="ts">
import { GhostAvatar, GhostChatMessage } from '@ghostvue/vue'

const messages = [
  {
    id: 1,
    author: 'Northstar Studio',
    mine: false,
    at: '2026-03-02T14:05:00Z',
    time: '14:05',
    text: 'Is checkout-api live in eu-west yet?',
  },
  {
    id: 2,
    author: 'You',
    mine: true,
    at: '2026-03-02T14:06:00Z',
    time: '14:06',
    text: 'Yes, it went live five minutes ago. Health checks are green.',
    delivery: 'Read',
  },
] as const
</script>

<template>
  <ol class="chat-headless" role="list">
    <li v-for="message in messages" :key="message.id">
      <GhostChatMessage :side="message.mine ? 'end' : 'start'">
        <template v-if="!message.mine" #avatar>
          <GhostAvatar
            class="chat-headless__avatar"
            :name="message.author"
            aria-hidden="true"
          />
        </template>
        <template #header>
          <span class="chat-headless__author">{{ message.author }}</span>
          <time :datetime="message.at">{{ message.time }}</time>
        </template>
        <bdi>{{ message.text }}</bdi>
        <template v-if="'delivery' in message" #footer>
          {{ message.delivery }}
        </template>
      </GhostChatMessage>
    </li>
    <li>
      <GhostChatMessage
        status="typing"
        typing-label="Northstar Studio is typing"
      >
        <template #avatar>
          <GhostAvatar
            class="chat-headless__avatar"
            name="Northstar Studio"
            aria-hidden="true"
          />
        </template>
        <template #header>
          <span class="chat-headless__author">Northstar Studio</span>
        </template>
      </GhostChatMessage>
    </li>
  </ol>
</template>

<style scoped>
/*
 * Headless GhostChatMessage paints nothing. The parts are direct children of
 * the article and render inside the component, so they do not carry this
 * file's scope attribute; `:deep()` reaches them from the list, which does.
 * Semantic tokens fall back to system colors so the copied source also works
 * without a theme.
 */
.chat-headless {
  color: var(--ghost-text-default, CanvasText);
  display: grid;
  gap: 0.75rem;
  list-style: none;
  margin: 0;
  max-inline-size: 36rem;
  padding: 0;
}

.chat-headless > li {
  margin: 0;
}

/* Place the parts with grid areas; the avatar column collapses without one. */
.chat-headless :deep(.ghost-chat-message) {
  display: grid;
  grid-template-areas:
    'avatar header'
    'avatar bubble'
    '. footer';
  grid-template-columns: auto minmax(0, 1fr);
  justify-items: start;
  row-gap: 0.25rem;
}

.chat-headless :deep(.ghost-chat-message[data-side='end']) {
  grid-template-areas:
    'header avatar'
    'bubble avatar'
    'footer .';
  grid-template-columns: minmax(0, 1fr) auto;
  justify-items: end;
}

.chat-headless :deep(.ghost-chat-message > [data-part='avatar']) {
  align-self: start;
  grid-area: avatar;
  margin-inline-end: 0.5rem;
}

.chat-headless :deep(.ghost-chat-message > [data-part='header']) {
  color: var(--ghost-text-muted, GrayText);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.875rem;
  gap: 0.375rem;
  grid-area: header;
}

.chat-headless :deep(.ghost-chat-message > [data-part='bubble']) {
  background: var(--ghost-surface-muted-bg, Canvas);
  /* Transparent until forced colors repaint it, so bubbles stay outlined. */
  border: 1px solid transparent;
  border-radius: 0.75rem;
  box-sizing: border-box;
  grid-area: bubble;
  line-height: 1.5;
  max-inline-size: min(90%, 40rem);
  overflow-wrap: anywhere;
  padding: 0.375rem 0.75rem;
}

.chat-headless
  :deep(.ghost-chat-message[data-side='end'] > [data-part='bubble']) {
  background: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

.chat-headless :deep(.ghost-chat-message > [data-part='footer']) {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
  grid-area: footer;
}

.chat-headless :deep([data-part='typing']) {
  align-items: center;
  block-size: 1lh;
  display: flex;
  gap: 0.25em;
}

.chat-headless :deep([data-part='typing-dot']) {
  animation: chat-headless-typing 1.2s ease-in-out infinite;
  background: currentColor;
  block-size: 0.5em;
  border-radius: 50%;
  inline-size: 0.5em;
  opacity: 0.4;
}

.chat-headless :deep([data-part='typing-dot']:nth-child(2)) {
  animation-delay: 0.2s;
}

.chat-headless :deep([data-part='typing-dot']:nth-child(3)) {
  animation-delay: 0.4s;
}

.chat-headless__avatar {
  align-items: center;
  background: var(--ghost-surface-muted-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 50%;
  block-size: 2rem;
  display: inline-flex;
  font-size: 0.75rem;
  font-weight: 600;
  inline-size: 2rem;
  justify-content: center;
}

.chat-headless__author {
  color: var(--ghost-text-default, CanvasText);
  font-weight: 600;
}

@keyframes chat-headless-typing {
  0%,
  100% {
    opacity: 0.4;
  }

  33% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chat-headless :deep([data-part='typing-dot']) {
    animation: none;
    opacity: 1;
  }
}

@media (forced-colors: active) {
  .chat-headless :deep(.ghost-chat-message > [data-part='bubble']) {
    border-color: CanvasText;
  }

  .chat-headless :deep([data-part='typing-dot']) {
    background-color: CanvasText;
    forced-color-adjust: none;
  }
}
</style>
