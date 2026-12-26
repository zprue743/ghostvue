<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostPasswordInput,
  useGhostPasswordInput,
  type GhostPasswordInputExposed,
  type GhostPasswordInputMessages,
} from '../src'

import { markUsed } from './mark-used'

const password = ref('')
const revealed = ref(false)
const field = useTemplateRef<GhostPasswordInputExposed>('field')
const messages: Partial<GhostPasswordInputMessages> = {
  toggle: 'Show new password',
}

function readState(value: boolean): string {
  return value ? 'Hide' : 'Show'
}

function focusField(): HTMLInputElement | null {
  field.value?.focus({ preventScroll: true })
  return field.value?.element ?? null
}

const own = useGhostPasswordInput({ defaultRevealed: true, messages })
const isRevealed: boolean = own.revealed.value

markUsed(focusField, isRevealed, own.toggle)
</script>

<template>
  <GhostPasswordInput
    id="new-password"
    ref="field"
    v-model="password"
    v-model:revealed="revealed"
    class="password"
    name="password"
    autocomplete="new-password"
    minlength="12"
    :messages
  >
    <template #toggle="{ revealed: visible }">{{
      readState(visible)
    }}</template>
  </GhostPasswordInput>
  <input v-bind="own.inputProps.value" />
  <button v-bind="own.toggleProps.value">Show</button>
  <!-- @vue-expect-error revealed is a boolean -->
  <GhostPasswordInput revealed="yes" />
</template>
