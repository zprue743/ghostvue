<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  type GhostSelectTriggerExposed,
} from '@ghostvue/themes'

interface Person {
  id: string
  name: string
}

const people: readonly Person[] = [
  { id: 'maya', name: 'Maya Okafor' },
  { id: 'daniel', name: 'Daniel Reyes' },
  { id: 'priya', name: 'Priya Natarajan' },
]
const byId = new Map(people.map((person) => [person.id, person]))

/** "No backup" is a choice of its own, so it needs a real value. */
const NONE = 'none'

const owner = ref<string | undefined>('maya')
const backup = ref(NONE)
const saved = ref('')
const ownerTrigger = useTemplateRef<GhostSelectTriggerExposed>('ownerTrigger')

const ownerName = computed(() => byId.get(owner.value ?? '')?.name)

function clearOwner(): void {
  owner.value = undefined
  // This button is about to go away, so focus moves to the select.
  ownerTrigger.value?.focus()
}

function save(): void {
  // Translate the "none" value where the app saves, not in the select.
  const backupName =
    backup.value === NONE ? 'no backup' : byId.get(backup.value)?.name
  saved.value = `Saved ${ownerName.value ?? ''}, ${backupName ?? ''}.`
}
</script>

<template>
  <form class="on-call" @submit.prevent="save">
    <GhostField required>
      <GhostFieldLabel required>Owner</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostSelect
          v-model="owner"
          name="owner"
          required
          placeholder="Choose an owner"
        >
          <div class="on-call__row">
            <GhostSelectTrigger v-bind="field" ref="ownerTrigger" block>
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostButton
              v-if="owner !== undefined"
              variant="outline"
              tone="neutral"
              aria-label="Clear owner"
              @click="clearOwner"
            >
              Clear
            </GhostButton>
          </div>
          <GhostSelectContent>
            <GhostSelectOption
              v-for="person in people"
              :key="person.id"
              :value="person.id"
            >
              {{ person.name }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>

    <GhostField>
      <GhostFieldLabel>Backup</GhostFieldLabel>
      <GhostFieldDescription
        >Paged when the owner is away.</GhostFieldDescription
      >
      <GhostFieldControl v-slot="field">
        <GhostSelect v-model="backup" name="backup" :default-value="NONE">
          <GhostSelectTrigger v-bind="field" block>
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent>
            <GhostSelectOption :value="NONE">No backup</GhostSelectOption>
            <GhostSelectOption
              v-for="person in people"
              :key="person.id"
              :value="person.id"
            >
              {{ person.name }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>

    <GhostButton type="submit" class="on-call__save">Save on-call</GhostButton>
    <p class="on-call__status" role="status">{{ saved }}</p>
  </form>
</template>

<style scoped>
.on-call {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 26rem;
}

.on-call__row {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.on-call__save {
  justify-self: start;
}

.on-call__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
}
</style>
