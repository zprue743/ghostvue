<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostMention,
  GhostMentionContent,
  GhostMentionEmpty,
  GhostMentionInput,
  GhostMentionOption,
  useGhostComboboxAsyncSearch,
  type GhostMentionSearch,
} from '@ghostvue/themes'

interface Person {
  id: string
  handle: string
}

const directory: Person[] = [
  { id: 'u1', handle: 'mary' },
  { id: 'u2', handle: 'mark' },
  { id: 'u3', handle: 'marta' },
  { id: 'u4', handle: 'jamal' },
]

const note = ref('')
const people = ref<Person[]>([])
const loading = ref(false)
const latest = useGhostComboboxAsyncSearch()

// Stands in for a request. Short queries match more people and take longer, so
// answers can arrive in the wrong order.
async function findPeople(query: string): Promise<Person[]> {
  await new Promise((resolve) => {
    setTimeout(resolve, query.length < 2 ? 900 : 400)
  })
  return directory.filter((person) => person.handle.startsWith(query))
}

async function search({ query, requestId }: GhostMentionSearch): Promise<void> {
  latest.begin(requestId)
  loading.value = true
  const found = await findPeople(query.toLowerCase())
  if (!latest.isLatest(requestId)) return
  people.value = found
  loading.value = false
}
</script>

<template>
  <div class="note">
    <GhostMention v-model="note" :loading="loading" @search="search">
      <GhostMentionInput
        aria-label="Note"
        placeholder="Type @m to search"
        :rows="3"
      />
      <GhostMentionContent>
        <p v-if="loading" class="loading">Searching</p>
        <GhostMentionOption
          v-for="person in people"
          :key="person.id"
          :value="person.id"
          :text-value="person.handle"
        />
        <GhostMentionEmpty>No one found</GhostMentionEmpty>
      </GhostMentionContent>
    </GhostMention>
  </div>
</template>

<style scoped>
.note {
  max-inline-size: 28rem;
}

.loading {
  color: var(--ghost-text-muted);
  /* The options' size, so the status does not look like a heading. */
  font-size: var(--ghost-control-size-sm-font);
  margin: 0;
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
}
</style>
