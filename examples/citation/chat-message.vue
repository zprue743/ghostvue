<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostAvatar,
  GhostButton,
  GhostChatMessage,
  GhostCitation,
  GhostLink,
} from '@ghostvue/themes'

interface Source {
  index: number
  href: string
  title: string
  description?: string
}

const rotate: Source = {
  index: 1,
  href: 'https://docs.example.com/exports/keys',
  title: 'Rotate a storage key',
  description: 'Exports stop until the new key is added to the destination.',
}
const incident: Source = {
  index: 2,
  href: 'https://status.example.com/incidents/118',
  title: 'Incident 118: exports delayed',
}
const history: Source = {
  index: 1,
  href: 'https://docs.example.com/exports/history',
  title: 'Read the export history',
}

/* A reply as text and citations, the shape a parser gives for "…Monday [1].". */
interface Reply {
  id: string
  parts: (string | Source)[]
}

const firstReply: Reply = {
  id: 'first',
  parts: [
    'The nightly export stopped because its storage key was rotated on Monday ',
    rotate,
    '. The outage on Sunday was a different problem ',
    incident,
    '.',
  ],
}
const secondReply: Reply = {
  id: 'second',
  parts: [
    'The storage key is no longer valid. The export history shows the last run that worked ',
    history,
    '.',
  ],
}

const reply = ref(firstReply)
const sources = computed(() =>
  reply.value.parts.filter((part) => typeof part !== 'string'),
)

function answerAgain() {
  reply.value = reply.value.id === 'first' ? secondReply : firstReply
}
</script>

<template>
  <div class="cited-reply">
    <GhostChatMessage :key="reply.id">
      <template #avatar>
        <GhostAvatar name="Assistant" size="sm" aria-hidden="true" />
      </template>
      <template #header>Assistant</template>
      <bdi>
        <template v-for="(part, position) in reply.parts" :key="position">
          <template v-if="typeof part === 'string'">{{ part }}</template>
          <GhostCitation v-else v-bind="part" target="_blank" />
        </template>
      </bdi>
      <template #footer>
        <ol class="cited-reply__sources" aria-label="Sources">
          <li v-for="source in sources" :key="source.index">
            <GhostLink :href="source.href" target="_blank">
              {{ source.title }}
            </GhostLink>
          </li>
        </ol>
      </template>
    </GhostChatMessage>
    <GhostButton
      size="sm"
      variant="outline"
      tone="neutral"
      @click="answerAgain"
    >
      Answer again
    </GhostButton>
  </div>
</template>

<style scoped>
.cited-reply {
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
  max-inline-size: 36rem;
}

.cited-reply__sources {
  margin: 0;
  padding-inline-start: 1.5em;
}

/* Room to tap one link and not the next. */
.cited-reply__sources :deep(a) {
  max-inline-size: 100%;
  overflow-wrap: anywhere;
  padding-block: 0.25rem;
}

@media (pointer: coarse) {
  .cited-reply__sources :deep(a) {
    min-block-size: var(--ghost-control-touch-min);
  }
}
</style>
