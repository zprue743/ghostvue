<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'

import {
  GhostButton,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostSplitter,
  GhostSplitterHandle,
  GhostSplitterPanel,
} from '@ghostvue/themes'

const messages = [
  {
    id: 'launch',
    from: 'Priya Shah',
    subject: 'Launch checklist',
    text: 'Two things are left: the pricing page and the support macros. I can take the macros if someone reviews them by Thursday.',
  },
  {
    id: 'invoice',
    from: 'Northwind Studio',
    subject: 'Invoice for March',
    text: 'The invoice for March is ready. It includes the extra workshop day that we agreed on in the last call.',
  },
  {
    id: 'interviews',
    from: 'Marcus Lee',
    subject: 'Interview notes',
    text: 'All five people found the export on their own. Three of them expected it in the file menu, so we should list it there too.',
  },
  {
    id: 'offsite',
    from: 'Hana Ito',
    subject: 'Offsite in June',
    text: 'The house by the lake is free in the second week of June. It has room for twelve, and the train takes ninety minutes.',
  },
]

const selectedId = shallowRef('launch')
const selected = computed(() =>
  messages.find(({ id }) => id === selectedId.value),
)

// The size is the app's, so that the menu can set it without a drag.
const size = ref(40)
const collapsed = ref(false)

const layouts = [
  { label: 'Narrow list', size: 30, collapsed: false },
  { label: 'Even', size: 50, collapsed: false },
  { label: 'Wide list', size: 65, collapsed: false },
  { label: 'Message only', size: 40, collapsed: true },
]

function apply(layout: (typeof layouts)[number]): void {
  collapsed.value = layout.collapsed
  // A hidden list keeps the size it comes back to.
  if (!layout.collapsed) size.value = layout.size
}
</script>

<template>
  <div class="mail">
    <div class="mail__bar">
      <strong>Inbox</strong>
      <GhostDropdownMenu>
        <GhostDropdownMenuTrigger :as="GhostButton" size="sm" variant="outline">
          Layout
        </GhostDropdownMenuTrigger>
        <GhostDropdownMenuContent placement="bottom-end">
          <GhostDropdownMenuItem
            v-for="layout in layouts"
            :key="layout.label"
            @select="apply(layout)"
          >
            {{ layout.label }}
          </GhostDropdownMenuItem>
        </GhostDropdownMenuContent>
      </GhostDropdownMenu>
    </div>
    <GhostSplitter
      v-model:size="size"
      v-model:collapsed="collapsed"
      class="mail__splitter"
      min="110px"
      secondary-min="130px"
      collapsible
    >
      <GhostSplitterPanel side="start">
        <ul class="mail__list" aria-label="Messages">
          <li v-for="message in messages" :key="message.id">
            <button
              type="button"
              :aria-pressed="message.id === selectedId"
              @click="selectedId = message.id"
            >
              <span>{{ message.from }}</span>
              {{ message.subject }}
            </button>
          </li>
        </ul>
      </GhostSplitterPanel>
      <GhostSplitterHandle aria-label="Message list width" />
      <GhostSplitterPanel side="end">
        <article v-if="selected" class="mail__message">
          <h2>{{ selected.subject }}</h2>
          <p class="mail__from">{{ selected.from }}</p>
          <p>{{ selected.text }}</p>
        </article>
      </GhostSplitterPanel>
    </GhostSplitter>
  </div>
</template>

<style scoped>
.mail {
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  font-size: 0.875rem;
  inline-size: 100%;
  max-inline-size: 44rem;
  overflow: hidden;
}

.mail__bar {
  align-items: center;
  border-block-end: 1px solid var(--ghost-border-default);
  display: flex;
  justify-content: space-between;
  padding-block: 0.5rem;
  padding-inline: 1rem 0.5rem;
}

.mail__splitter {
  block-size: 18rem;
}

.mail__list {
  display: grid;
  gap: 0.25rem;
  list-style: none;
  margin: 0;
  padding: 0.5rem;
}

.mail__list li {
  margin: 0;
}

.mail__list button {
  background: none;
  border: 0;
  border-radius: var(--ghost-radius-md);
  color: inherit;
  cursor: pointer;
  display: grid;
  font: inherit;
  gap: 0.125rem;
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding: 0.5rem;
  text-align: start;
}

.mail__list button span {
  font-weight: 600;
}

.mail__list button:hover {
  background: var(--ghost-elevation-1-bg);
}

.mail__list button[aria-pressed='true'] {
  background: var(--ghost-elevation-2-bg);
}

.mail__list button:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: -2px;
}

.mail__message {
  line-height: 1.6;
  padding: 1rem 1.25rem;
}

.mail__message h2 {
  font-size: 1rem;
  margin: 0;
}

.mail__message p {
  margin: 0.75rem 0 0;
}

.mail__message .mail__from {
  color: var(--ghost-text-muted);
  margin-block-start: 0.25rem;
}

/* Forced colors drop the background, so the open message is highlighted. */
@media (forced-colors: active) {
  .mail__list button[aria-pressed='true'] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
    /* The focus ring is drawn inside, where Highlight would not show. */
    outline-color: HighlightText;
    outline-offset: -4px;
  }
}
</style>
