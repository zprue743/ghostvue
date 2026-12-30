<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import {
  GhostButton,
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuTrigger,
  GhostListbox,
  GhostListboxOption,
  GhostToolbar,
} from '@ghostvue/themes'

interface Message {
  id: string
  sender: string
  subject: string
  snippet: string
  date: string
}

const messages = ref<Message[]>([
  {
    id: 'invoice-4821',
    sender: 'Billing',
    subject: 'Invoice 4821',
    snippet: 'Your November invoice is ready to download.',
    date: 'Nov 30',
  },
  {
    id: 'nightly-build',
    sender: 'Build bot',
    subject: 'Nightly build passed',
    snippet: 'All 1,284 checks passed on main in 14 minutes.',
    date: 'Nov 29',
  },
  {
    id: 'header-spacing',
    sender: 'Design review',
    subject: 'Header spacing',
    snippet: 'Can we tighten the gap under the page title?',
    date: 'Nov 28',
  },
  {
    id: 'receipt-4790',
    sender: 'Billing',
    subject: 'Receipt 4790',
    snippet: 'Thanks, we received your payment.',
    date: 'Nov 27',
  },
  {
    id: 'ticket-311',
    sender: 'Support',
    subject: 'Ticket 311 resolved',
    snippet: 'The export timeout is fixed in today’s release.',
    date: 'Nov 26',
  },
])

const selected = ref<string | undefined>('invoice-4821')
const status = ref('')
// Unique ids, so two copies of the example on one page never collide.
const uid = useId()

const current = computed(() =>
  messages.value.find((message) => message.id === selected.value),
)

// Removing a message selects the one after it (else the one before), so the
// reading pane keeps showing a message. The listbox moves focus there too.
function removeMessage(id: string | undefined, verb: string): void {
  const index = messages.value.findIndex((message) => message.id === id)
  const removed = messages.value[index]
  if (!removed) return
  const next = messages.value[index + 1] ?? messages.value[index - 1]
  messages.value = messages.value.filter((message) => message.id !== id)
  selected.value = next?.id
  status.value = `${verb} “${removed.subject}”.`
}
</script>

<template>
  <div class="mail-list-example">
    <h2 :id="`${uid}-heading`" class="mail-list-example__heading">Inbox</h2>
    <GhostToolbar label="Message actions">
      <!-- aria-disabled, not disabled: the last message leaves focus here. -->
      <GhostButton
        size="sm"
        variant="outline"
        :aria-disabled="current ? undefined : 'true'"
        @click="removeMessage(selected, 'Archived')"
      >
        Archive
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        :aria-disabled="current ? undefined : 'true'"
        @click="removeMessage(selected, 'Deleted')"
      >
        Delete
      </GhostButton>
    </GhostToolbar>

    <div class="mail-list-example__panes">
      <GhostContextMenu>
        <GhostContextMenuTrigger as="div" focus-target="descendant">
          <GhostListbox
            v-model="selected"
            class="mail-list-example__list"
            selection-follows-focus
            :aria-labelledby="`${uid}-heading`"
            :aria-describedby="`${uid}-hint`"
          >
            <!--
              The row's text is its name, so speech input can say any of it.
              Sender and subject come first so screen readers start there;
              text-value keeps typeahead on the sender.
            -->
            <GhostListboxOption
              v-for="message in messages"
              :key="message.id"
              :value="message.id"
              :text-value="message.sender"
            >
              <span class="mail-list-example__row">
                <span class="mail-list-example__sender">
                  {{ message.sender }}:
                </span>
                <span class="mail-list-example__subject">
                  {{ message.subject }}
                </span>
                <span class="mail-list-example__meta">
                  {{ message.snippet }} {{ message.date }}
                </span>
              </span>
            </GhostListboxOption>
          </GhostListbox>
        </GhostContextMenuTrigger>
        <GhostContextMenuContent>
          <GhostContextMenuItem @select="removeMessage(selected, 'Archived')">
            Archive
          </GhostContextMenuItem>
          <GhostContextMenuItem @select="removeMessage(selected, 'Deleted')">
            Delete
          </GhostContextMenuItem>
        </GhostContextMenuContent>
      </GhostContextMenu>

      <article class="mail-list-example__pane" aria-label="Reading pane">
        <template v-if="current">
          <h3 class="mail-list-example__pane-subject">{{ current.subject }}</h3>
          <p class="mail-list-example__pane-from">
            From {{ current.sender }} · {{ current.date }}
          </p>
          <p class="mail-list-example__pane-body">{{ current.snippet }}</p>
        </template>
        <p v-else class="mail-list-example__pane-from">Inbox is empty.</p>
      </article>
    </div>

    <p :id="`${uid}-hint`" class="mail-list-example__hint">
      Press Shift+F10 or the Menu key for message actions.
    </p>
    <p role="status" class="mail-list-example__hint">{{ status }}</p>
  </div>
</template>

<style scoped>
.mail-list-example {
  container: mail-list-example / inline-size;
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.mail-list-example__heading {
  font-size: var(--ghost-type-size-md);
  margin: 0;
}

.mail-list-example__panes {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
}

@container mail-list-example (min-width: 560px) {
  .mail-list-example__panes {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
}

.mail-list-example__list {
  max-block-size: 18rem;
  overflow: auto;
}

.mail-list-example__row {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  grid-template-columns: auto minmax(0, 1fr);
  inline-size: 100%;
}

.mail-list-example__subject {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mail-list-example__meta {
  color: var(--ghost-text-muted);
  font-weight: var(--ghost-type-weight-regular);
  grid-column: 1 / -1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* A selected option has its own text color in forced colors. */
@media (forced-colors: active) {
  .mail-list-example__meta {
    color: inherit;
  }
}

.mail-list-example__pane {
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  padding: var(--ghost-space-inset-md);
}

.mail-list-example__pane-subject {
  font-size: var(--ghost-type-size-md);
  margin: 0;
}

.mail-list-example__pane-from,
.mail-list-example__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.mail-list-example__pane-body {
  margin: var(--ghost-space-gap-sm) 0 0;
}
</style>
