<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostFormErrorSummary,
  type GhostFormErrorSummaryExposed,
  type GhostFormErrorSummaryItem,
  type GhostFormErrorSummaryMessages,
  type GhostFormErrorSummaryProps,
  type GhostFormErrorSummarySelectPayload,
  type GhostFormErrorSummarySlotProps,
} from '../src'

import { markUsed } from './mark-used'

const summary = useTemplateRef<GhostFormErrorSummaryExposed>('summary')
const messages: Partial<GhostFormErrorSummaryMessages> = {
  title: (count) => `${count.toFixed(0)} problems`,
}
const props: GhostFormErrorSummaryProps = { headingLevel: 3, messages }

function open(payload: GhostFormErrorSummarySelectPayload): void {
  const path: string | null = payload.item.path
  payload.preventDefault()
  if (path) markUsed(summary.value?.focusItem(path))
}

function read(items: readonly GhostFormErrorSummaryItem[]): string {
  return items
    .map((item) => `${item.href ?? ''}${item.message}${item.messages.join()}`)
    .join()
}

function readSlot(slot: GhostFormErrorSummarySlotProps): string {
  return slot.focusItem('email') ? read(slot.items) : ''
}

summary.value?.focus({ preventScroll: true })
</script>

<template>
  <GhostFormErrorSummary
    v-bind="props"
    id="problems"
    ref="summary"
    class="problems"
    :focus-on-submit="false"
    @select="open"
  >
    <template #default="slot">{{ readSlot(slot) }}</template>
  </GhostFormErrorSummary>
  <!-- @vue-expect-error there is no heading level 7 -->
  <GhostFormErrorSummary :heading-level="7" />
</template>
