<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import {
  GhostButton,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInlineAlert,
  GhostInput,
} from '@ghostvue/themes'

import type { ServerInvoice } from './billing-server'
import type { ChangeProblem } from './change-problem'

/**
 * The billing email form. The parent owns the `GhostDialog` root, sends the
 * save and keeps the draft, so a failed save changes nothing in here except
 * the message and the button's label.
 */
const props = defineProps<{
  invoice: ServerInvoice
  problem: ChangeProblem | undefined
  saving: boolean
  returnFocus: () => HTMLElement | null
}>()
const emit = defineEmits<{ save: [] }>()
const formId = useId()
const email = defineModel<string>('email', { required: true })

/** Rebuilds the alert for each failure, so the same words are read again. */
const failures = ref(0)
watch(
  () => props.problem,
  () => {
    failures.value += 1
  },
)
const saveLabel = computed(() => (props.problem ? 'Try again' : 'Save email'))
</script>

<template>
  <GhostDialogOverlay />
  <GhostDialogContent class="billing-email" :return-focus="returnFocus">
    <GhostDialogTitle>Billing email for {{ invoice.id }}</GhostDialogTitle>
    <GhostDialogDescription>
      Reminders for {{ invoice.customer }} go to this address.
    </GhostDialogDescription>
    <form
      :id="formId"
      data-part="body"
      aria-label="Billing email"
      @submit.prevent="emit('save')"
    >
      <GhostField>
        <GhostFieldLabel>Billing email</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <!-- Read-only while saving, so nothing typed then is lost. -->
          <GhostInput
            v-bind="field"
            v-model="email"
            type="email"
            autocomplete="off"
            required
            :readonly="saving"
          />
        </GhostFieldControl>
      </GhostField>
      <GhostInlineAlert
        v-if="problem"
        :key="failures"
        tone="danger"
        variant="outline"
        announce="alert"
      >
        <template #title>{{ problem.title }}</template>
        <template #message>{{ problem.message }}</template>
      </GhostInlineAlert>
    </form>
    <div data-part="footer">
      <GhostDialogClose :as="GhostButton" variant="ghost"
        >Cancel</GhostDialogClose
      >
      <!-- One button for every try, so focus stays where it was pressed. -->
      <GhostButton type="submit" :form="formId" :loading="saving">{{
        saveLabel
      }}</GhostButton>
    </div>
  </GhostDialogContent>
</template>
