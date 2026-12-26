<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostReasoning,
  useGhostReasoning,
  type GhostReasoningExposed,
  type GhostReasoningProps,
  type GhostReasoningStatus,
  type UseGhostReasoningReturn,
} from '../src'

import { markUsed } from './mark-used'

const open = ref(false)
const status = ref<GhostReasoningStatus>('streaming')
const reasoning = useTemplateRef<GhostReasoningExposed>('reasoning')

const custom: UseGhostReasoningReturn = useGhostReasoning({
  status,
  open: () => open.value,
  contentElement: () => reasoning.value?.element,
  onOpenChange: (next: boolean) => {
    open.value = next
  },
})

// @ts-expect-error isOpen changes through toggle()
custom.isOpen.value = true

// @ts-expect-error a stopped run is complete
const failed = { status: 'failed' } satisfies GhostReasoningProps

function takesStatus(value: GhostReasoningStatus, isOpen: boolean): string {
  return `${value} ${String(isOpen)}`
}

markUsed([custom, failed])
</script>

<template>
  <GhostReasoning
    id="why"
    ref="reasoning"
    v-model:open="open"
    :status="status"
    :collapse-on-complete="false"
    :messages="{ complete: 'Steps' }"
    aria-describedby="hint"
  >
    <template #label="{ status: current, open: isOpen }">
      {{ takesStatus(current, isOpen) }}
    </template>
    <template #default="{ status: current, open: isOpen }">
      {{ takesStatus(current, isOpen) }}
    </template>
  </GhostReasoning>
  <!-- @vue-expect-error status takes two values -->
  <GhostReasoning status="typing">Text</GhostReasoning>
</template>
