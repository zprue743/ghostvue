<script setup lang="ts">
import { ref } from 'vue'

import { GhostTransfer, type GhostTransferSize } from '../src/components'

const people = [{ value: 'u1', label: 'Amara', role: 'Design' }] as const
const team = ref<string[]>([])
const size: GhostTransferSize = 'sm'
</script>

<template>
  <GhostTransfer
    id="team"
    v-model="team"
    :items="people"
    source-label="Everyone"
    target-label="Team"
    aria-label="Team"
    filterable
    :filter="(person, query) => person.role.includes(query)"
    :size="size"
  >
    <template #item="{ item, marked }">
      {{ marked ? item.role.toUpperCase() : item.label }}
    </template>
  </GhostTransfer>
  <!-- @vue-expect-error There are two sizes. -->
  <GhostTransfer :items="[]" source-label="A" target-label="B" size="lg" />
  <!-- @vue-expect-error The target list needs a name. -->
  <GhostTransfer :items="[]" source-label="A" />
</template>
