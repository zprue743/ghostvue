<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostTransfer,
  type GhostTransferExposed,
  type GhostTransferItem,
  type GhostTransferItemSlotProps,
  type GhostTransferMessages,
  type GhostTransferProps,
  type GhostTransferSide,
  type GhostTransferSlots,
} from '../src'

import { markUsed } from './mark-used'

interface Person extends GhostTransferItem {
  role: 'design' | 'sales'
}

const people: readonly Person[] = [
  { value: 'u1', label: 'Amara', role: 'design' },
]
const team = ref<string[]>([])
const messages: Partial<GhostTransferMessages> = {
  added: (count, list) => `${String(count)} > ${list}`,
}
const filter: GhostTransferProps<Person>['filter'] = (person, query) =>
  person.role === query
const transfer = useTemplateRef<GhostTransferExposed>('transfer')
const describe = (slot: GhostTransferItemSlotProps<Person>): string => {
  const side: GhostTransferSide = slot.side
  transfer.value?.focus({ preventScroll: true })
  return side === 'source' ? slot.item.role : slot.item.label
}
const slots: GhostTransferSlots<Person> = { item: describe }
markUsed(slots)
</script>

<template>
  <GhostTransfer
    ref="transfer"
    v-model="team"
    class="team"
    :items="people"
    source-label="Everyone"
    target-label="Team"
    aria-label="Team"
    name="team"
    :filter="filter"
    :messages="messages"
  >
    <template #item="slot">{{ describe(slot) }}</template>
  </GhostTransfer>
  <!-- @vue-expect-error Items need a label. -->
  <GhostTransfer
    :items="[{ value: 'a' }]"
    source-label="Everyone"
    target-label="Team"
  />
</template>
