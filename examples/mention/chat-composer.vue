<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostMention,
  GhostMentionContent,
  GhostMentionEmpty,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionSearch,
  type GhostMentionSelection,
  type GhostMentionTrigger,
} from '@ghostvue/themes'

const triggers: GhostMentionTrigger[] = [
  { char: '@' },
  { char: '/', at: 'line' },
]
const people = ['mary', 'mark', 'jamal', 'priya']
const commands = [
  { id: 'mute', name: 'mute', hint: 'Stop notifications for this channel' },
  { id: 'clear', name: 'clear', hint: 'Empty the message field' },
]

const message = ref('')
const query = ref('')
const sent = ref<string[]>(['Welcome to the channel.'])
const status = ref('')

const matchingPeople = computed(() =>
  people.filter((handle) => handle.startsWith(query.value.toLowerCase())),
)
const matchingCommands = computed(() =>
  commands.filter(({ name }) => name.startsWith(query.value.toLowerCase())),
)

function search(event: GhostMentionSearch): void {
  query.value = event.query
}

function run(selection: GhostMentionSelection): void {
  if (selection.trigger !== '/') return
  if (selection.value === 'clear') {
    message.value = ''
    status.value = 'Message field emptied.'
  } else {
    status.value = 'Notifications are off.'
  }
}

function send(): void {
  const text = message.value.trim()
  if (text === '') return
  sent.value = [...sent.value, text]
  message.value = ''
}
</script>

<template>
  <div class="chat">
    <ul class="messages" aria-label="Messages">
      <li v-for="(text, index) in sent" :key="index">{{ text }}</li>
    </ul>
    <form @submit.prevent="send">
      <GhostMention
        v-model="message"
        :triggers="triggers"
        @search="search"
        @select="run"
      >
        <template #default="{ trigger }">
          <GhostMentionInput
            aria-label="Message"
            placeholder="Message, @ for people, / for commands"
            :rows="1"
            :max-rows="6"
            auto-resize
            submit-on-enter
          />
          <GhostMentionContent>
            <template v-if="trigger === '@'">
              <GhostMentionOption
                v-for="handle in matchingPeople"
                :key="handle"
                :value="handle"
                :text-value="handle"
              />
            </template>
            <template v-else>
              <GhostMentionOption
                v-for="command in matchingCommands"
                :key="command.id"
                :value="command.id"
                :text-value="command.name"
                insert-text=""
              >
                <span class="command">/{{ command.name }}</span>
                {{ command.hint }}
              </GhostMentionOption>
            </template>
            <GhostMentionEmpty>No matches</GhostMentionEmpty>
          </GhostMentionContent>
        </template>
      </GhostMention>
    </form>
    <p class="status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.chat {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  max-inline-size: 28rem;
}

.messages {
  display: grid;
  gap: var(--ghost-space-stack-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.messages li {
  background: var(--ghost-surface-muted-bg);
  border-radius: var(--ghost-radius-md);
  justify-self: start;
  overflow-wrap: anywhere;
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
}

.command {
  font-weight: var(--ghost-type-weight-medium);
}

.status {
  color: var(--ghost-text-muted);
  margin: 0;
  min-block-size: 1lh;
}
</style>
