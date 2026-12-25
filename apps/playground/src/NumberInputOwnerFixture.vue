<script setup lang="ts">
/**
 * Test-only fixture for `/number-input-owner.html`: a required number input
 * inside form B that belongs to form A through its `form` attribute, so the e2e
 * spec can check which form validates, submits and resets it in a real browser.
 */
import { ref, shallowRef } from 'vue'

import { GhostNumberInput } from '@ghostvue/vue'

const ownedByA = shallowRef(true)
const disabled = shallowRef(false)
const submitted = ref<string[]>([])
const resets = ref<string[]>([])

function submit(name: string, event: Event): void {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const entries = [...new FormData(event.currentTarget)]
    .map(([key, value]) =>
      typeof value === 'string' ? `${key}=${value}` : `${key} is a file`,
    )
    .join(' ')
  submitted.value.push(`${name}[${entries}]`)
}
</script>

<template>
  <h1>Number input form owner fixture</h1>
  <form
    id="owner-a"
    aria-label="A"
    @submit.prevent="submit('A', $event)"
    @reset="resets.push('A')"
  >
    <button type="submit">Submit A</button>
    <button type="reset">Reset A</button>
  </form>
  <form
    id="owner-b"
    aria-label="B"
    @submit.prevent="submit('B', $event)"
    @reset="resets.push('B')"
  >
    <GhostNumberInput
      name="seats"
      aria-label="Seats"
      locale="en-US"
      required
      :disabled="disabled"
      :form="ownedByA ? 'owner-a' : undefined"
    />
    <button type="submit">Submit B</button>
    <button type="reset">Reset B</button>
  </form>
  <label><input v-model="ownedByA" type="checkbox" /> Owned by A</label>
  <label><input v-model="disabled" type="checkbox" /> Disabled</label>
  <p>
    Submitted:
    <output data-testid="submitted">{{ submitted.join(' ') }}</output>
  </p>
  <p>
    Resets: <output data-testid="resets">{{ resets.join(' ') }}</output>
  </p>
</template>
