<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionSearch,
  type GhostMentionSelection,
} from '@ghostvue/themes'

const people = [
  { id: 'u1', handle: 'mary' },
  { id: 'u2', handle: 'mark' },
  { id: 'u3', handle: 'jamal' },
]

const review = ref('')
const query = ref('')
const chosen = ref<GhostMentionSelection[]>([])
const result = ref('')

const matches = computed(() =>
  people.filter(({ handle }) => handle.startsWith(query.value.toLowerCase())),
)

function search(event: GhostMentionSearch): void {
  query.value = event.query
}

function remember(selection: GhostMentionSelection): void {
  chosen.value = [...chosen.value, selection]
}

function submit(): void {
  // A mention may have been deleted since, so the final text decides.
  const words = new Set(review.value.match(/@[\w-]+/g) ?? [])
  const ids = new Set(
    chosen.value
      .filter(({ text }) => words.has(text))
      .map(({ value }) => value),
  )
  result.value = ids.size === 0 ? 'No one is named.' : [...ids].join(', ')
}
</script>

<template>
  <form class="review" @submit.prevent="submit">
    <GhostMention v-model="review" @search="search" @select="remember">
      <GhostMentionInput
        aria-label="Review request"
        placeholder="Who should review this?"
        :rows="2"
      />
      <GhostMentionContent>
        <GhostMentionOption
          v-for="person in matches"
          :key="person.id"
          :value="person.id"
          :text-value="person.handle"
        />
      </GhostMentionContent>
    </GhostMention>
    <div class="actions">
      <GhostButton type="submit">Request review</GhostButton>
      <output>{{ result }}</output>
    </div>
  </form>
</template>

<style scoped>
.review {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  max-inline-size: 28rem;
}

.actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-inline-sm);
}
</style>
