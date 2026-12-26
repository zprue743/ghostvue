<script setup lang="ts">
import { useId } from 'vue'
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
  GhostTextarea,
} from '@ghostvue/themes'

import { formatAmount, type Invoice } from './invoices'

/**
 * The refund confirmation, shared by the invoice drawer and the row menu so
 * both ask the same question. The parent owns the `GhostDialog` root, the
 * open state and the reason, and decides where focus returns.
 */
defineProps<{
  invoice: Invoice
  returnFocus?: (() => HTMLElement | null) | undefined
}>()
const emit = defineEmits<{ confirm: [] }>()
const formId = useId()
const reason = defineModel<string>('reason', { required: true })
</script>

<template>
  <GhostDialogOverlay />
  <GhostDialogContent class="billing-refund" :return-focus="returnFocus">
    <GhostDialogTitle>Refund {{ invoice.id }}?</GhostDialogTitle>
    <GhostDialogDescription>
      Refund {{ formatAmount(invoice.amountCents) }} to
      {{ invoice.customer }} in this demo.
    </GhostDialogDescription>
    <form
      :id="formId"
      data-part="body"
      aria-label="Refund details"
      @submit.prevent="emit('confirm')"
    >
      <GhostField>
        <GhostFieldLabel>Refund reason</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostTextarea v-bind="field" v-model="reason" :rows="3" required />
        </GhostFieldControl>
      </GhostField>
    </form>
    <div data-part="footer">
      <GhostDialogClose :as="GhostButton" variant="ghost"
        >Cancel</GhostDialogClose
      >
      <GhostButton
        type="submit"
        :form="formId"
        tone="danger"
        :disabled="!reason.trim()"
        >Confirm refund</GhostButton
      >
    </div>
  </GhostDialogContent>
</template>
