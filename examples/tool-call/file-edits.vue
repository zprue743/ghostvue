<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostDiff,
  GhostToolCall,
  type GhostToolCallDecideEvent,
} from '@ghostvue/themes'

interface Edit {
  path: string
  before: string
  after: string
}

interface Call {
  id: string
  input: Edit
  decision?: GhostToolCallDecideEvent['decision']
}

const proposed: Call[] = [
  {
    id: 'edit-1',
    input: {
      path: 'config/export.json',
      before: '{\n  "schedule": "daily",\n  "retries": 0\n}\n',
      after: '{\n  "schedule": "daily",\n  "retries": 3\n}\n',
    },
  },
  {
    id: 'edit-2',
    input: {
      path: 'docs/exports.md',
      before:
        '# Exports\n\nExports run once a day.\nA failed run is reported by mail.\n',
      after:
        '# Exports\n\nExports run once a day.\nA failed run is tried three more times.\n',
    },
  },
]

const calls = ref(structuredClone(proposed))
const current = computed(() => calls.value.find((call) => !call.decision))
const decided = computed(() => calls.value.filter((call) => call.decision))

function decide({ callId, decision }: GhostToolCallDecideEvent): void {
  const call = calls.value.find(({ id }) => id === callId)
  if (call) call.decision = decision
}

function startAgain(): void {
  calls.value = structuredClone(proposed)
}

const isEdit = (input: unknown): input is Edit =>
  typeof input === 'object' && input !== null && 'after' in input
</script>

<template>
  <div class="tool-call-edits">
    <!-- The next request takes the same place. A double click on Approve
         still decides only the first one. -->
    <GhostToolCall
      v-if="current"
      :call-id="current.id"
      :name="`edit_file ${current.input.path}`"
      status="awaiting-approval"
      :input="current.input"
      @decide="decide"
    >
      <template #input="{ value, text }">
        <GhostDiff
          v-if="isEdit(value)"
          :before="value.before"
          :after="value.after"
          :title="value.path"
          wrap
        />
        <pre v-else>{{ text }}</pre>
      </template>
    </GhostToolCall>
    <ul v-if="decided.length" class="tool-call-edits__decided">
      <li v-for="call in decided" :key="call.id">
        {{ call.input.path }}:
        {{ call.decision === 'approve' ? 'approved' : 'rejected' }}
      </li>
    </ul>
    <p role="status" class="tool-call-edits__status">
      {{
        current
          ? `Approval needed: ${current.input.path}`
          : 'All edits are decided.'
      }}
    </p>
    <GhostButton
      v-if="!current"
      class="tool-call-edits__start"
      size="sm"
      @click="startAgain"
    >
      Start again
    </GhostButton>
  </div>
</template>

<style scoped>
.tool-call-edits {
  display: grid;
  gap: var(--ghost-space-gap-md);
  max-inline-size: 40rem;
}

.tool-call-edits__start {
  justify-self: start;
}

.tool-call-edits__status {
  margin: 0;
}

.tool-call-edits__decided {
  margin: 0;
  padding-inline-start: 1.25em;
}
</style>
