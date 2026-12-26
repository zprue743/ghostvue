<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import {
  GhostButton,
  GhostToolCall,
  type GhostToolCallStatus,
} from '@ghostvue/themes'

interface Call {
  id: string
  tool: string
  input: Record<string, string>
  status: GhostToolCallStatus
  result?: unknown
}

const calls = ref<Call[]>([
  {
    id: 'read-log',
    tool: 'read_log',
    input: { file: 'exports/nightly.log' },
    status: 'complete',
    result: Array.from(
      { length: 24 },
      (_, index) => `${String(index).padStart(2, '0')}:00 export finished`,
    ).join('\n'),
  },
  {
    id: 'check-key',
    tool: 'check_storage_key',
    input: { bucket: 'northwind-exports' },
    status: 'failed',
    result: 'The key was not accepted.',
  },
])

const timers = new Map<string, ReturnType<typeof setTimeout>>()

function setCall(id: string, change: Partial<Call>): void {
  const call = calls.value.find((candidate) => candidate.id === id)
  if (call) Object.assign(call, change)
}

/** Results come back in any order. The id says which call one belongs to. */
function run(id: string, duration: number, result: unknown): void {
  clearTimeout(timers.get(id))
  const call = calls.value.find((candidate) => candidate.id === id)
  if (call) {
    call.status = 'running'
    delete call.result
  }
  timers.set(
    id,
    setTimeout(() => {
      setCall(id, { status: 'complete', result })
    }, duration),
  )
}

function runAgain(): void {
  run('read-log', 1600, 'No errors since Monday.')
  run('check-key', 800, { accepted: true, expires: '2027-01-31' })
}

function cancel(id: string): void {
  clearTimeout(timers.get(id))
  setCall(id, { status: 'cancelled' })
}

onBeforeUnmount(() => {
  for (const timer of timers.values()) clearTimeout(timer)
})
</script>

<template>
  <div class="tool-call-history">
    <GhostButton
      class="tool-call-history__start"
      size="sm"
      variant="outline"
      tone="neutral"
      @click="runAgain"
    >
      Run both again
    </GhostButton>
    <GhostToolCall
      v-for="call in calls"
      :key="call.id"
      :call-id="call.id"
      :name="call.tool"
      :status="call.status"
      :input="call.input"
      :output="call.result"
    >
      <template #footer="{ status }">
        <GhostButton
          v-if="status === 'running'"
          size="sm"
          variant="outline"
          tone="neutral"
          :aria-label="`Cancel ${call.tool}`"
          @click="cancel(call.id)"
        >
          Cancel
        </GhostButton>
        <GhostButton
          v-else-if="status === 'failed' || status === 'cancelled'"
          size="sm"
          variant="outline"
          tone="neutral"
          :aria-label="`Retry ${call.tool}`"
          @click="run(call.id, 800, 'Done.')"
        >
          Retry
        </GhostButton>
      </template>
    </GhostToolCall>
  </div>
</template>

<style scoped>
.tool-call-history {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 36rem;
}

.tool-call-history__start {
  justify-self: start;
}
</style>
