<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

import {
  GhostButton,
  GhostToolCall,
  type GhostToolCallDecideEvent,
  type GhostToolCallStatus,
} from '@ghostvue/themes'

interface Call {
  id: string
  tool: string
  input: { files: string[] }
  status: GhostToolCallStatus
  result?: string
}

const call = ref<Call>()
const problem = ref('')
const answer = ref('')
/** One status region for the whole conversation, never one per call. */
const announcement = ref('')

let calls = 0
let approvalsSent = 0
let timer: ReturnType<typeof setTimeout> | undefined

function ask(): void {
  clearTimeout(timer)
  calls += 1
  approvalsSent = 0
  problem.value = ''
  answer.value = ''
  call.value = {
    id: `call-${String(calls)}`,
    tool: 'delete_files',
    input: { files: ['exports/2026-09.csv', 'exports/2026-10.csv'] },
    // Set only once the input is complete.
    status: 'awaiting-approval',
  }
  announcement.value = 'Approval needed: delete_files'
}

function decide({ callId, decision, input }: GhostToolCallDecideEvent): void {
  const current = call.value
  // The person approved what they saw. Never run anything else.
  if (current?.id !== callId || current.input !== input) return

  problem.value = ''
  if (decision === 'reject') {
    current.status = 'rejected'
    answer.value = 'I kept both files.'
    announcement.value = answer.value
    return
  }

  current.status = 'pending'
  announcement.value = 'Sending the approval'
  timer = setTimeout(() => {
    approvalsSent += 1
    if (approvalsSent === 1) onSendFailed(current)
    else run(current)
  }, 600)
}

/** Stands in for your server, which must check the approval itself. */
function run(current: Call): void {
  current.status = 'running'
  timer = setTimeout(() => {
    current.status = 'complete'
    current.result = 'Deleted 2 files.'
    answer.value = 'I deleted both exports.'
    announcement.value = answer.value
  }, 900)
}

function onSendFailed(current: Call): void {
  // Asking again is a new request, so the buttons work again.
  current.status = 'awaiting-approval'
  problem.value = 'Your approval was not sent. Check the connection.'
  announcement.value = `${problem.value} Approval needed: ${current.tool}`
}

const label = computed(() =>
  call.value ? `Delete ${String(call.value.input.files.length)} files` : '',
)

onBeforeUnmount(() => {
  clearTimeout(timer)
})
</script>

<template>
  <div class="tool-call-approval">
    <GhostButton
      class="tool-call-approval__start"
      size="sm"
      variant="outline"
      tone="neutral"
      @click="ask"
    >
      {{ call ? 'Ask again' : 'Ask to clean up the exports' }}
    </GhostButton>
    <GhostToolCall
      v-if="call"
      :key="call.id"
      class="tool-call-approval__call"
      :call-id="call.id"
      :name="call.tool"
      :status="call.status"
      :input="call.input"
      :output="call.result"
      @decide="decide"
    >
      <template #label>{{ label }}</template>
      <template #footer>
        <p v-if="problem" class="tool-call-approval__problem">
          <bdi>{{ problem }}</bdi>
        </p>
      </template>
    </GhostToolCall>
    <p v-if="answer" class="tool-call-approval__answer">
      <bdi>{{ answer }}</bdi>
    </p>
    <p role="status" class="tool-call-approval__status">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.tool-call-approval {
  display: grid;
  gap: var(--ghost-space-gap-md);
  max-inline-size: 36rem;
  position: relative;
}

.tool-call-approval__start {
  justify-self: start;
}

.tool-call-approval__problem {
  color: var(--ghost-text-danger);
  margin: 0;
}

.tool-call-approval__answer {
  margin: 0;
}

/* For screen readers. The page shows the same facts beside the call. */
.tool-call-approval__status {
  block-size: 1px;
  clip-path: inset(50%);
  inline-size: 1px;
  margin: 0;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
}
</style>
