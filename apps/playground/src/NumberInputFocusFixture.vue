<script setup lang="ts">
/**
 * Test-only fixture for `/number-input-focus.html`: number inputs whose display
 * is rounded, or whose model changes while they have focus, so the e2e spec can
 * Tab through them in a real browser and read the native form data. The spec
 * changes the quantity with an `external-update` event, because clicking a
 * button would blur the field first.
 */
import { ref, shallowRef, useTemplateRef } from 'vue'

import { GhostNumberInput } from '@ghostvue/vue'

const form = useTemplateRef<HTMLFormElement>('form')
const readonlyRate = shallowRef<number | null>(0.126)
const rate = shallowRef<number | null>(0.126)
const quantity = shallowRef<number | null>(4)
const updates = ref<string[]>([])
const submitted = shallowRef('')

const percent: Intl.NumberFormatOptions = { style: 'percent' }

function record(name: string, value: number | null): void {
  updates.value.push(`${name}=${String(value)}`)
}

function submit(): void {
  if (!form.value) return
  const data = new FormData(form.value)
  submitted.value = ['readonlyRate', 'rate', 'quantity']
    .map((name) => `${name}=${JSON.stringify(data.get(name))}`)
    .join(' ')
}

function onExternalUpdate(event: Event): void {
  if (event instanceof CustomEvent && typeof event.detail === 'number') {
    quantity.value = event.detail
  }
}
</script>

<template>
  <h1>Number input focus fixture</h1>
  <form
    ref="form"
    data-testid="form"
    @submit.prevent="submit"
    @external-update="onExternalUpdate"
  >
    <GhostNumberInput
      v-model="readonlyRate"
      name="readonlyRate"
      aria-label="Read-only rate"
      readonly
      locale="en-US"
      :format-options="percent"
      @update:model-value="record('readonlyRate', $event)"
    />
    <GhostNumberInput
      v-model="rate"
      name="rate"
      aria-label="Rate"
      locale="en-US"
      :format-options="percent"
      @update:model-value="record('rate', $event)"
    />
    <GhostNumberInput
      v-model="quantity"
      name="quantity"
      aria-label="Quantity"
      locale="en-US"
      @update:model-value="record('quantity', $event)"
    />
    <button type="submit">Save</button>
  </form>
  <p>
    Updates: <output data-testid="updates">{{ updates.join(' ') }}</output>
  </p>
  <p>
    Submitted: <output data-testid="submitted">{{ submitted }}</output>
  </p>
</template>
