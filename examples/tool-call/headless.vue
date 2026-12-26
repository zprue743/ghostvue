<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostToolCall,
  type GhostToolCallDecideEvent,
  type GhostToolCallStatus,
} from '@ghostvue/vue'

const status = ref<GhostToolCallStatus>('awaiting-approval')
const alwaysAllow = ref(false)
const input = { to: 'crew@example.org', subject: 'Low tide at 14:20' }

function decide({ decision }: GhostToolCallDecideEvent): void {
  status.value = decision === 'approve' ? 'complete' : 'rejected'
}
</script>

<template>
  <GhostToolCall
    class="tool-call-headless"
    call-id="mail-1"
    name="send_mail"
    :status="status"
    :input="input"
    :output="status === 'complete' ? 'Sent' : undefined"
    @decide="decide"
  >
    <template #label>Send a mail to the crew</template>
    <template #approval="{ approve, reject, decided }">
      <label>
        <input v-model="alwaysAllow" type="checkbox" :disabled="decided" />
        Always allow
      </label>
      <button type="button" :disabled="decided" @click="approve">
        Send it
      </button>
      <button type="button" :disabled="decided" @click="reject">
        Do not send
      </button>
    </template>
  </GhostToolCall>
</template>

<style scoped>
.tool-call-headless {
  border-inline-start: 0.25rem solid currentcolor;
  display: grid;
  gap: 0.75rem;
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 32rem;
  padding-inline-start: 1rem;
}

.tool-call-headless[data-status='rejected'] {
  border-inline-start-style: dashed;
}

.tool-call-headless :deep([data-part='trigger']) {
  background: none;
  border: 0;
  color: inherit;
  display: flex;
  font: inherit;
  font-weight: 600;
  gap: 1rem;
  justify-content: space-between;
  padding: 0.25rem 0;
}

.tool-call-headless :deep([data-part='status']) {
  font-weight: 400;
}

.tool-call-headless :deep([data-part='header']),
.tool-call-headless :deep([data-part='approval']) {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
