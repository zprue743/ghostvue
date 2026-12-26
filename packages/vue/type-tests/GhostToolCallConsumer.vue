<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostToolCall,
  type GhostToolCallDecideEvent,
  type GhostToolCallDecision,
  type GhostToolCallExposed,
  type GhostToolCallMessages,
  type GhostToolCallProps,
  type GhostToolCallStatus,
} from '../src'

import { markUsed } from './mark-used'

const call = useTemplateRef<GhostToolCallExposed>('call')
const open = ref(false)
const status = ref<GhostToolCallStatus>('awaiting-approval')

const messages: Partial<GhostToolCallMessages> = {
  status: (value) => value.toUpperCase(),
  approveLabel: (name) => `Approve ${name}`,
  code: { copy: 'Copy text' },
}

function decide({ callId, decision, input }: GhostToolCallDecideEvent): void {
  const known: GhostToolCallDecision = decision
  markUsed([callId.length, known, input])
}

// @ts-expect-error a call needs its id
const noId: GhostToolCallProps = { name: 'delete_file' }
// @ts-expect-error not a status
const badStatus: GhostToolCallStatus = 'approved'
// @ts-expect-error not a decision
const badDecision: GhostToolCallDecision = 'approved'

markUsed([call, noId, badStatus, badDecision])
</script>

<template>
  <GhostToolCall
    id="call"
    ref="call"
    v-model:open="open"
    call-id="call-1"
    name="delete_file"
    :status="status"
    :input="{ path: 'a.txt' }"
    :output="null"
    :messages="messages"
    @decide="decide"
    @click="(event: MouseEvent) => markUsed([event])"
  >
    <template #label="{ name, status: current, open: isOpen }">
      {{ name.length }} {{ current }} {{ isOpen }}
    </template>
    <template #input="{ value, text }">
      {{ typeof value }} {{ text.length }}
    </template>
    <template #output="{ text, status: current }">
      {{ text.length }} {{ current }}
    </template>
    <template #approval="{ approve, reject, decided }">
      <button type="button" :disabled="decided" @click="approve">Yes</button>
      <button type="button" :disabled="decided" @click="reject">No</button>
    </template>
    <template #footer="{ status: current }">{{ current }}</template>
  </GhostToolCall>
  <!-- @vue-expect-error name is required -->
  <GhostToolCall call-id="call-1" />
</template>
