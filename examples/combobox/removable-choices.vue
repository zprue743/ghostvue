<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostTag,
  GhostTagGroup,
} from '@ghostvue/themes'

interface Person {
  id: string
  name: string
}

const people: readonly Person[] = [
  { id: 'maya-chen', name: 'Maya Chen' },
  { id: 'marcus-reed', name: 'Marcus Reed' },
  { id: 'priya-natarajan', name: 'Priya Natarajan' },
  { id: 'jonas-weber', name: 'Jonas Weber' },
  { id: 'amara-okafor', name: 'Amara Okafor' },
]
const byId = new Map(people.map((person) => [person.id, person]))

const reviewerIds = ref(['maya-chen', 'jonas-weber'])
const query = ref('')

const matches = computed(() =>
  people.filter(({ name }) =>
    name.toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)
const reviewers = computed(() =>
  reviewerIds.value.flatMap((id) => byId.get(id) ?? []),
)

function remove(id: string): void {
  reviewerIds.value = reviewerIds.value.filter((other) => other !== id)
}
</script>

<template>
  <div class="reviewers-field">
    <GhostField>
      <GhostFieldLabel>Reviewers</GhostFieldLabel>
      <GhostFieldDescription>
        Everyone you add is asked to review the change.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostCombobox v-model="reviewerIds" v-model:search="query" multiple>
          <GhostComboboxInput
            v-bind="field"
            placeholder="Search people"
            spellcheck="false"
          />
          <GhostComboboxContent :offset="6">
            <GhostComboboxOption
              v-for="person in matches"
              :key="person.id"
              :value="person.id"
              :text-value="person.name"
            >
              {{ person.name }}
            </GhostComboboxOption>
            <GhostComboboxEmpty>No people found</GhostComboboxEmpty>
          </GhostComboboxContent>
        </GhostCombobox>
      </GhostFieldControl>
    </GhostField>
    <!-- Always rendered: the group holds focus once the last tag is removed. -->
    <GhostTagGroup aria-label="Selected reviewers">
      <GhostTag
        v-for="person in reviewers"
        :key="person.id"
        removable
        @remove="remove(person.id)"
      >
        {{ person.name }}
      </GhostTag>
    </GhostTagGroup>
    <p v-if="reviewers.length === 0" class="reviewers-field__empty">
      No reviewers yet.
    </p>
  </div>
</template>

<style scoped>
.reviewers-field {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 26rem;
}

.reviewers-field__empty {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
