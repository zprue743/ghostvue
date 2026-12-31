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
  gap: 0.5rem;
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 32rem;
  padding-inline-start: 1rem;
}

.tool-call-headless[data-status='rejected'] {
  border-inline-start-style: dashed;
}

.tool-call-headless :deep(button) {
  background: none;
  border: 1px solid currentcolor;
  border-radius: 0.375rem;
  color: inherit;
  font: inherit;
  min-block-size: 44px;
  min-inline-size: 44px;
  padding-inline: 0.625rem;
}

.tool-call-headless :deep(:focus-visible) {
  outline: 2px solid currentcolor;
  outline-offset: 2px;
}

.tool-call-headless :deep([data-part='trigger']) {
  align-items: center;
  border: 0;
  display: grid;
  font-weight: 600;
  gap: 0.75rem;
  grid-template-columns: minmax(0, 1fr) fit-content(40%);
  overflow-wrap: anywhere;
  padding: 0;
  text-align: start;
}

.tool-call-headless :deep([data-part='status']) {
  font-size: 0.875rem;
  font-weight: 400;
  text-align: end;
}

.tool-call-headless :deep([data-part='header']) {
  justify-content: space-between;
}

.tool-call-headless :deep([data-part='viewport']) {
  margin-block: 0.5rem;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.tool-call-headless label {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
  margin-inline-end: auto;
  min-block-size: 44px;
}

/* Keep both decisions on the same row below the option on a small screen. */
@media (max-width: 36rem) {
  .tool-call-headless label {
    flex-basis: 100%;
  }
}

.tool-call-headless :deep([data-part='header']),
.tool-call-headless :deep([data-part='approval']) {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
