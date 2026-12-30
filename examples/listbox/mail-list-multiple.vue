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
  type GhostListboxSelectionBehavior,
} from '@ghostvue/themes'

interface Message {
  id: string
  sender: string
  subject: string
  date: string
}

const messages = ref<Message[]>([
  {
    id: 'invoice-4821',
    sender: 'Billing',
    subject: 'Invoice 4821',
    date: 'Nov 30',
  },
  {
    id: 'nightly-build',
    sender: 'Build bot',
    subject: 'Nightly build passed',
    date: 'Nov 29',
  },
  {
    id: 'header-spacing',
    sender: 'Design review',
    subject: 'Header spacing',
    date: 'Nov 28',
  },
  {
    id: 'receipt-4790',
    sender: 'Billing',
    subject: 'Receipt 4790',
    date: 'Nov 27',
  },
  {
    id: 'ticket-311',
    sender: 'Support',
    subject: 'Ticket 311 resolved',
    date: 'Nov 26',
  },
])

const selected = ref<string[]>([])
const status = ref('')
// Touch has no Shift or Ctrl, so "Select" mode switches plain taps to toggle.
const selectMode = ref(false)
const behavior = computed<GhostListboxSelectionBehavior>(() =>
  selectMode.value ? 'toggle' : 'replace',
)
const uid = useId()

// Range, Ctrl+A, and the keyboard context menu change several rows at once,
// which screen readers do not announce row by row; this count does.
const countText = computed(() => {
  const count = selected.value.length
  return count === 1
    ? '1 message selected'
    : `${String(count)} messages selected`
})

// Actions read the selection. Removed ids leave the model in the same
// handler, so the selection never holds rows that no longer exist.
function act(verb: string): void {
  const ids = new Set(selected.value)
  if (ids.size === 0) return
  messages.value = messages.value.filter((message) => !ids.has(message.id))
  selected.value = []
  status.value = `${verb} ${String(ids.size)} ${ids.size === 1 ? 'message' : 'messages'}.`
}
</script>

<template>
  <div class="mail-multiple-example">
    <h2 :id="`${uid}-heading`" class="mail-multiple-example__heading">
      Triage
    </h2>
    <GhostToolbar label="Selection actions">
      <!-- aria-disabled, not disabled: a disabled button would lose keyboard focus. -->
      <GhostButton
        size="sm"
        variant="outline"
        :aria-disabled="selected.length === 0 ? 'true' : undefined"
        @click="act('Archived')"
      >
        Archive
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        :aria-disabled="selected.length === 0 ? 'true' : undefined"
        @click="act('Deleted')"
      >
        Delete
      </GhostButton>
      <GhostButton
        size="sm"
        variant="ghost"
        :aria-pressed="selectMode ? 'true' : 'false'"
        @click="selectMode = !selectMode"
      >
        Select
      </GhostButton>
    </GhostToolbar>

    <GhostContextMenu>
      <GhostContextMenuTrigger as="div" focus-target="descendant">
        <GhostListbox
          v-model="selected"
          multiple
          class="mail-multiple-example__list"
          :selection-behavior="behavior"
          :aria-labelledby="`${uid}-heading`"
          :aria-describedby="`${uid}-hint`"
        >
          <GhostListboxOption
            v-for="message in messages"
            :key="message.id"
            :value="message.id"
            :text-value="message.sender"
          >
            <span class="mail-multiple-example__row">
              <span>
                <span class="mail-multiple-example__sender">
                  {{ message.sender }}:
                </span>
                {{ message.subject }}
              </span>
              <span class="mail-multiple-example__date">
                {{ message.date }}
              </span>
            </span>
          </GhostListboxOption>
        </GhostListbox>
      </GhostContextMenuTrigger>
      <GhostContextMenuContent>
        <GhostContextMenuItem @select="act('Archived')">
          Archive
        </GhostContextMenuItem>
        <GhostContextMenuItem @select="act('Deleted')">
          Delete
        </GhostContextMenuItem>
      </GhostContextMenuContent>
    </GhostContextMenu>

    <p :id="`${uid}-hint`" class="mail-multiple-example__hint">
      Shift+click selects a range and Ctrl+click (Cmd+click on macOS) adds a
      row. Press Shift+F10 or the Menu key for actions.
    </p>
    <p role="status" class="mail-multiple-example__hint">
      {{ countText }}. {{ status }}
    </p>
  </div>
</template>

<style scoped>
.mail-multiple-example {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.mail-multiple-example__heading {
  font-size: var(--ghost-type-size-md);
  margin: 0;
}

.mail-multiple-example__list {
  max-block-size: 18rem;
  overflow: auto;
}

.mail-multiple-example__row {
  display: flex;
  gap: var(--ghost-space-gap-sm);
  inline-size: 100%;
  justify-content: space-between;
}

.mail-multiple-example__sender {
  font-weight: var(--ghost-type-weight-medium);
}

.mail-multiple-example__date,
.mail-multiple-example__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

/* A selected option has its own text color in forced colors. */
@media (forced-colors: active) {
  .mail-multiple-example__date {
    color: inherit;
  }
}

.mail-multiple-example__hint {
  margin: 0;
}
</style>
