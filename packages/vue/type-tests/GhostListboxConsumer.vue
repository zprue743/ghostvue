<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostListbox,
  GhostListboxGroup,
  GhostListboxLabel,
  GhostListboxOption,
  type GhostListboxExposed,
  type GhostListboxModelValue,
  type GhostListboxOptionExposed,
  type GhostListboxValueInput,
} from '../src'

const message = ref<string | undefined>('m1')
const messages = ref<string[]>(['m1'])
const frozen: readonly string[] = Object.freeze(['m1', 'm2'])
const isMulti = ref(false)
const either = ref<string | string[] | undefined>('m1')

function onSingle(value: string | undefined): void {
  message.value = value
}
function onMultiple(value: string[]): void {
  messages.value = value
}
function onEither(value: string | string[] | undefined): void {
  either.value = value
}

// Helper types match the Select inference table.
const singleInput: GhostListboxValueInput = 'm1'
const multipleInput: GhostListboxValueInput<true> = frozen
const singleEmit: GhostListboxModelValue = undefined
const multipleEmit: GhostListboxModelValue<true> = ['m1']

const listbox = useTemplateRef<GhostListboxExposed>('listbox')
const option = useTemplateRef<GhostListboxOptionExposed>('option')

function focusSecond(): boolean {
  const moved: boolean =
    listbox.value?.focusOption('m2', {
      preventScroll: true,
    }) ?? false
  listbox.value?.focus()
  option.value?.focus()
  const element: HTMLElement | null = listbox.value?.element ?? null
  return moved && element !== null
}
</script>

<template>
  <GhostListbox
    ref="listbox"
    v-model="message"
    aria-label="Inbox"
    selection-follows-focus
    @update:model-value="onSingle"
  >
    <template #default="{ selectedValues, activeValue }">
      <GhostListboxOption ref="option" value="m1" text-value="Billing">
        <template #default="{ selected, active, focused, disabled }">
          {{ selected }} {{ active }} {{ focused }} {{ disabled }}
        </template>
      </GhostListboxOption>
      {{ selectedValues.length }} {{ activeValue }}
    </template>
  </GhostListbox>

  <GhostListbox default-value="m1" aria-label="Default" loop>
    <GhostListboxGroup>
      <GhostListboxLabel>Today</GhostListboxLabel>
      <GhostListboxOption value="m1" disabled>Billing</GhostListboxOption>
    </GhostListboxGroup>
  </GhostListbox>

  <GhostListbox
    v-model="messages"
    multiple
    selection-behavior="replace"
    aria-label="Multiple"
    @update:model-value="onMultiple"
  >
    <GhostListboxOption value="m1">Billing</GhostListboxOption>
  </GhostListbox>

  <GhostListbox
    multiple
    :model-value="frozen"
    :default-value="['m1']"
    aria-label="Frozen"
    @update:model-value="onMultiple"
  />

  <GhostListbox
    as="ul"
    orientation="horizontal"
    aria-label="List root"
    :disabled="true"
  >
    <GhostListboxOption as="li" value="m1">Billing</GhostListboxOption>
  </GhostListbox>

  <!-- A wide boolean compiles to the union (discouraged). -->
  <GhostListbox
    :multiple="isMulti"
    :model-value="either"
    aria-label="Either"
    @update:model-value="onEither"
  />

  <button type="button" @click="focusSecond">
    {{ singleInput }} {{ multipleInput.length }} {{ singleEmit }}
    {{ multipleEmit.length }}
  </button>
</template>
