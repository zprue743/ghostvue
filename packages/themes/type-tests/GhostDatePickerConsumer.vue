<script setup lang="ts">
import type {
  GhostDatePickerError,
  GhostDatePickerErrorCode,
} from '@ghostvue/vue'

import { GhostDatePicker } from '../src/components'

/*
 * Themed GhostDatePicker types its default slot like the headless root, so
 * slot `errors` can be mapped under `noImplicitAny` without a helper.
 */
function messagesOf(errors: GhostDatePickerError[]): string[] {
  return errors.map((e) => e.message)
}

function codeOf(error: GhostDatePickerError): GhostDatePickerErrorCode {
  return error.code
}
</script>

<template>
  <GhostDatePicker v-slot="{ errors, open, pending, clear }">
    <ul v-if="errors.length > 0">
      <li v-for="e in errors" :key="`${e.part}-${codeOf(e)}`">
        {{ e.message }}
      </li>
    </ul>
    <output>{{ errors.map((e) => e.message).join('. ') }}</output>
    <output>{{ messagesOf(errors) }}</output>
    <button
      type="button"
      :aria-expanded="open"
      :disabled="pending"
      @click="clear"
    >
      Clear
    </button>
  </GhostDatePicker>

  <GhostDatePicker v-slot="slotProps">
    <!-- @vue-expect-error the slot has no `message` prop. -->
    {{ slotProps.message }}
  </GhostDatePicker>
</template>
