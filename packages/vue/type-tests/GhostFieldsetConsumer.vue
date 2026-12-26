<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostFieldset,
  type GhostFieldsetErrorSlotProps,
  type GhostFieldsetExposed,
  type GhostFieldsetProps,
  type GhostFieldsetSlotProps,
} from '../src'

import { markUsed } from './mark-used'

const group = useTemplateRef<GhostFieldsetExposed>('group')
const props: GhostFieldsetProps = { id: 'billing', name: 'billing' }

function readGroup(slot: GhostFieldsetSlotProps): string {
  return slot.invalid ? (slot.error ?? '') : String(slot.errors.length)
}

function readError(slot: GhostFieldsetErrorSlotProps): string {
  return slot.message ?? slot.errors.join(' ')
}

const host: HTMLFieldSetElement | null | undefined = group.value?.element

markUsed(host)
</script>

<template>
  <GhostFieldset
    ref="group"
    v-bind="props"
    class="billing"
    form="checkout"
    :invalid="undefined"
    disabled
  >
    <template #legend>Billing address</template>
    <template #description>Use the address on your invoice.</template>
    <template #error="slot">{{ readError(slot) }}</template>
    <template #default="slot">{{ readGroup(slot) }}</template>
  </GhostFieldset>
  <!-- @vue-expect-error disabled is a boolean -->
  <GhostFieldset disabled="yes" />
</template>
