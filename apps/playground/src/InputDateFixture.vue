<script setup lang="ts">
/**
 * Test-only fixture for `/input-date.html`: `GhostInput type="date"` with
 * parents that follow, refuse or leave the value alone, in a native form, in a
 * `GhostForm`, and beside a text field in every size.
 */
import { reactive, ref, shallowRef } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'
import { GhostForm } from '@ghostvue/vue'

const start = shallowRef('2026-03-15')
const invalid = shallowRef(false)
const sent = ref(0)
const saved = ref(0)
const booking = reactive({ day: '' })
const sizes = ['sm', 'md', 'lg'] as const
</script>

<template>
  <div class="ghost-theme fixture">
    <h1>Date input fixture</h1>
    <form aria-label="Models" @reset="start = '2026-03-15'">
      <label>
        Start
        <GhostInput v-model="start" type="date" :invalid />
      </label>
      <output aria-label="Start value">{{ start }}</output>
      <button type="button" @click="start = '2027-11-05'">Set</button>
      <button type="button" @click="start = ''">Empty</button>
      <button type="button" @click="invalid = !invalid">Mark</button>
      <label>
        Due
        <GhostInput default-value="2026-03-15" type="date" />
      </label>
      <label>
        Locked
        <GhostInput model-value="2026-03-15" type="date" />
      </label>
      <label>
        Read-only
        <GhostInput model-value="2026-03-15" type="date" readonly />
      </label>
      <button type="reset">Reset</button>
    </form>

    <form aria-label="Native" @submit.prevent="sent += 1">
      <label>
        Arrival
        <GhostInput type="date" min="2026-03-10" max="2026-03-20" />
      </label>
      <button type="submit">Send</button>
      <output aria-label="Sent">{{ sent }}</output>
    </form>

    <GhostForm aria-label="Booking" :values="booking" @submit="saved += 1">
      <GhostField name="day">
        <GhostFieldLabel>Day</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="booking.day"
            type="date"
            min="2026-03-10"
            max="2026-03-20"
          />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
      <button type="submit">Book</button>
      <output aria-label="Saved">{{ saved }}</output>
    </GhostForm>

    <section aria-label="Sizes">
      <div v-for="size in sizes" :key="size" class="row">
        <GhostInput :aria-label="`Text ${size}`" :size model-value="Text" />
        <GhostInput
          :aria-label="`Date ${size}`"
          :size
          type="date"
          model-value="2026-03-15"
        />
        <GhostInput :aria-label="`Empty ${size}`" :size type="date" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.row {
  align-items: start;
  display: flex;
  gap: 8px;
}
</style>
