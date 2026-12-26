<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostMention,
  GhostMentionContent,
  GhostMentionEmpty,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionSearch,
} from '@ghostvue/themes'

const people = [
  { id: 'u1', handle: 'mary', name: 'Mary Hughes' },
  { id: 'u2', handle: 'mark', name: 'Mark Olsen' },
  { id: 'u3', handle: 'jamal', name: 'Jamal Reed' },
  { id: 'u4', handle: 'priya', name: 'Priya Nair' },
  { id: 'u5', handle: 'sam', name: 'Sam Ortiz', hasAccess: false },
]

const comment = ref('')
const query = ref('')

const matches = computed(() =>
  people.filter((person) =>
    `${person.handle} ${person.name}`
      .toLowerCase()
      .includes(query.value.toLowerCase()),
  ),
)

function search(event: GhostMentionSearch): void {
  query.value = event.query
}
</script>

<template>
  <div class="comment-box">
    <GhostField>
      <GhostFieldLabel>Comment</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostMention v-model="comment" @search="search">
          <GhostMentionInput v-bind="field" :rows="3" />
          <GhostMentionContent>
            <GhostMentionOption
              v-for="person in matches"
              :key="person.id"
              :value="person.id"
              :text-value="person.handle"
              :disabled="person.hasAccess === false"
            >
              {{ person.name }}
              <span class="handle">
                {{
                  person.hasAccess === false ? 'No access' : `@${person.handle}`
                }}
              </span>
            </GhostMentionOption>
            <GhostMentionEmpty>No one with that name</GhostMentionEmpty>
          </GhostMentionContent>
        </GhostMention>
      </GhostFieldControl>
      <GhostFieldDescription>Type @ to mention someone.</GhostFieldDescription>
    </GhostField>
  </div>
</template>

<style scoped>
.comment-box {
  max-inline-size: 28rem;
}

.handle {
  color: var(--ghost-text-muted);
}
</style>
