<script setup lang="ts">
import { ref } from 'vue'

import { GhostTransfer } from '@ghostvue/themes'

const people = [
  { value: 'u1', label: 'Amara Okafor', role: 'Design' },
  { value: 'u2', label: 'Ben Carter', role: 'Engineering' },
  { value: 'u3', label: 'Chloe Martin', role: 'Engineering' },
  { value: 'u4', label: 'Daniel Reyes', role: 'Support' },
  { value: 'u5', label: 'Emma Novak', role: 'Design' },
  { value: 'u6', label: 'Farah Aziz', role: 'Engineering' },
  { value: 'u7', label: 'George Lin', role: 'Sales' },
]
const team = ref(['u5'])

const matches = (person: { label: string; role: string }, query: string) =>
  `${person.label} ${person.role}`.toLowerCase().includes(query.toLowerCase())
</script>

<template>
  <GhostTransfer
    v-model="team"
    :items="people"
    source-label="Everyone"
    target-label="Launch team"
    aria-label="Launch team members"
    filterable
    :filter="matches"
  >
    <template #item="{ item }">
      <span class="person">
        {{ item.label }}
        <small>{{ item.role }}</small>
      </span>
    </template>
  </GhostTransfer>
</template>

<style scoped>
.person {
  display: grid;
}
</style>
