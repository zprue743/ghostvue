<script setup lang="ts">
import { shallowRef, useId, useTemplateRef } from 'vue'

import {
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  Time,
} from '@ghostvue/vue'

const id = useId()
const wakeUp = shallowRef<Time | null>(new Time(6, 45))
const input = useTemplateRef<{ focus: () => void }>('input')

// The button turns itself off, so focus moves to the field.
function turnOff(clear: () => void): void {
  clear()
  input.value?.focus()
}
</script>

<template>
  <div class="alarm">
    <GhostTimePicker
      v-slot="{ errors, value, clear }"
      v-model="wakeUp"
      :list-step="60"
      :messages="{ trigger: 'Show times' }"
    >
      <label class="alarm__label" :for="id">Wake me at</label>
      <div class="alarm__control">
        <GhostTimePickerInput :id="id" ref="input" class="alarm__input" />
        <GhostTimePickerTrigger class="alarm__trigger" />
      </div>
      <GhostTimePickerContent class="alarm__times" :offset="4" />
      <p v-for="error in errors" :key="error.code" class="alarm__error">
        {{ error.message }}
      </p>
      <button type="button" :disabled="!value" @click="turnOff(clear)">
        Turn the alarm off
      </button>
    </GhostTimePicker>
  </div>
</template>

<style scoped>
.alarm {
  color: CanvasText;
  display: grid;
  gap: 0.375rem;
  justify-items: start;
}

.alarm__label {
  font-weight: 600;
}

.alarm__control {
  background: Canvas;
  border: 1px solid GrayText;
  border-radius: 0.25rem;
  display: flex;
}

.alarm__input,
.alarm__trigger {
  background: transparent;
  border: 0;
  color: inherit;
  font: inherit;
  padding: 0.5rem 0.75rem;
}

.alarm__input {
  inline-size: 7rem;
}

.alarm__error {
  margin: 0;
}

.alarm__times {
  background: Canvas;
  border: 1px solid GrayText;
  border-radius: 0.25rem;
  box-sizing: border-box;
  color: CanvasText;
  display: flex;
  flex-direction: column;
  max-block-size: var(--ghost-time-picker-available-height);
  z-index: 50;
}

.alarm__times :deep([data-part='listbox']) {
  max-block-size: 12rem;
  overflow: auto;
}

.alarm__times :deep([data-part='option']) {
  padding: 0.5rem 0.75rem;
}

.alarm__times :deep([data-part='option']:hover) {
  background: color-mix(in srgb, CanvasText 10%, Canvas);
}

.alarm__times :deep([data-highlighted]) {
  outline: 2px solid Highlight;
  outline-offset: -2px;
}

.alarm__times :deep([aria-selected='true']) {
  font-weight: 700;
}
</style>
