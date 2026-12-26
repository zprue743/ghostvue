<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import {
  GhostAvatar,
  GhostBadge,
  GhostButton,
  GhostDialog,
  GhostDialogTrigger,
  GhostDrawerClose,
  GhostDrawerContent,
  GhostDrawerDescription,
  GhostDrawerOverlay,
  GhostDrawerTitle,
  GhostTable,
} from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCell,
  GhostTableFoot,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

import {
  formatAmount,
  formatIssued,
  formatLineQuantity,
  formatTaxRate,
  invoiceActivity,
  invoiceStatusTones,
  paymentMethodLabel,
  paymentMethodNote,
  type Invoice,
} from './invoices'
import InvoiceRefundDialogContent from './InvoiceRefundDialogContent.vue'

const props = defineProps<{ invoice: Invoice; viewOnly: boolean }>()
const emit = defineEmits<{
  refund: [invoiceId: string, reason: string]
  markPaid: [invoiceId: string]
  remind: [invoiceId: string]
}>()
const refundOpen = ref(false)
const reason = ref('')
const ids = {
  close: useId(),
  customer: useId(),
  lines: useId(),
  payment: useId(),
  activity: useId(),
}

const activity = computed(() => invoiceActivity(props.invoice))

/** The dates that matter for the current status, beside the issue date. */
const summary = computed(() => {
  const { invoice } = props
  const issued = formatIssued(invoice.issued)
  if (invoice.refund)
    return `Issued ${issued} · Refunded ${formatIssued(invoice.refund.on)}`
  if (invoice.paidOn)
    return invoice.sentOn
      ? `Issued ${issued} · Paid ${formatIssued(invoice.paidOn)}`
      : `Dated ${issued} · Paid ${formatIssued(invoice.paidOn)}`
  if (!invoice.sentOn) return `Draft dated ${issued} · Not sent yet`
  return `Issued ${issued} · Due ${formatIssued(invoice.due)}`
})

function closeButton(): HTMLElement | null {
  return document.getElementById(ids.close)
}

/**
 * The footer's primary action belongs to the status, so an action that
 * changes the status removes the button that has focus. Close is the one
 * control every status keeps, so focus moves there.
 */
async function focusCloseAfterStatusChange(): Promise<void> {
  await nextTick()
  // A refused action leaves the status, and so the focused button, in place.
  if (document.activeElement === document.body) closeButton()?.focus()
}

function markPaid(): void {
  if (props.invoice.status !== 'Draft') return
  emit('markPaid', props.invoice.id)
  void focusCloseAfterStatusChange()
}

function remind(): void {
  if (props.invoice.status !== 'Past due') return
  emit('remind', props.invoice.id)
}

function setRefundOpen(open: boolean): void {
  if (open && (props.invoice.status !== 'Paid' || props.viewOnly)) return
  if (open) reason.value = ''
  refundOpen.value = open
}

/**
 * The refund dialog normally returns focus to Issue refund. A confirmed
 * refund removes that button, so focus goes to Close instead.
 */
function refundReturnFocus(): HTMLElement | null {
  return props.invoice.status === 'Paid' ? null : closeButton()
}

function refund(): void {
  const text = reason.value.trim()
  if (props.invoice.status !== 'Paid' || !text) return
  emit('refund', props.invoice.id, text)
  refundOpen.value = false
}
</script>

<template>
  <GhostDrawerOverlay />
  <GhostDrawerContent class="billing-inspector" :initial-focus="closeButton">
    <header class="billing-inspector__header">
      <div class="billing-inspector__heading">
        <GhostDrawerTitle class="billing-inspector__title"
          >Invoice {{ invoice.id }}</GhostDrawerTitle
        >
        <GhostBadge :tone="invoiceStatusTones[invoice.status]" variant="soft">
          {{ invoice.status }}
        </GhostBadge>
      </div>
      <GhostDrawerDescription>{{ summary }}</GhostDrawerDescription>
      <p class="billing-inspector__total billing-amount">
        {{ formatAmount(invoice.amountCents) }}
      </p>
    </header>

    <!--
      The body has no controls, so it is a Tab stop itself: the arrow keys scroll
      a long invoice.
    -->
    <div
      class="billing-inspector__body"
      data-part="body"
      role="region"
      aria-label="Invoice details"
      tabindex="0"
    >
      <section
        class="billing-inspector__section"
        :aria-labelledby="ids.customer"
      >
        <h3 :id="ids.customer">Billed to</h3>
        <div class="billing-inspector__customer">
          <GhostAvatar :name="invoice.customer" aria-hidden="true" />
          <!--
            Plain text rather than a hover card or mail link: the drawer has room
            for everything.
          -->
          <div class="billing-inspector__customer-text">
            <p class="billing-inspector__customer-name">
              {{ invoice.customer }}
            </p>
            <p>Billing contact: {{ invoice.contact }}</p>
            <p>{{ invoice.email }}</p>
          </div>
        </div>
      </section>

      <section class="billing-inspector__section" :aria-labelledby="ids.lines">
        <h3 :id="ids.lines">Line items</h3>
        <GhostTable
          class="billing-inspector__lines"
          aria-label="Invoice line items"
        >
          <GhostTableHead>
            <GhostTableRow>
              <GhostTableHeaderCell scope="col"
                >Description</GhostTableHeaderCell
              >
              <GhostTableHeaderCell scope="col" class="billing-amount"
                >Amount</GhostTableHeaderCell
              >
            </GhostTableRow>
          </GhostTableHead>
          <GhostTableBody>
            <GhostTableRow
              v-for="line in invoice.lines"
              :key="line.description"
            >
              <GhostTableCell>
                <span class="billing-line__description">{{
                  line.description
                }}</span>
                <span
                  v-if="formatLineQuantity(line)"
                  class="billing-line__quantity"
                  >{{ formatLineQuantity(line) }}</span
                >
              </GhostTableCell>
              <GhostTableCell class="billing-amount">{{
                formatAmount(line.amountCents)
              }}</GhostTableCell>
            </GhostTableRow>
          </GhostTableBody>
          <GhostTableFoot>
            <GhostTableRow>
              <GhostTableHeaderCell scope="row">Subtotal</GhostTableHeaderCell>
              <GhostTableCell class="billing-amount">{{
                formatAmount(invoice.subtotalCents)
              }}</GhostTableCell>
            </GhostTableRow>
            <GhostTableRow>
              <GhostTableHeaderCell scope="row">{{
                formatTaxRate(invoice.taxBasisPoints)
              }}</GhostTableHeaderCell>
              <GhostTableCell class="billing-amount">{{
                formatAmount(invoice.taxCents)
              }}</GhostTableCell>
            </GhostTableRow>
            <GhostTableRow class="billing-line__total">
              <GhostTableHeaderCell scope="row">Total</GhostTableHeaderCell>
              <GhostTableCell class="billing-amount">{{
                formatAmount(invoice.amountCents)
              }}</GhostTableCell>
            </GhostTableRow>
          </GhostTableFoot>
        </GhostTable>
      </section>

      <section
        class="billing-inspector__section"
        :aria-labelledby="ids.payment"
      >
        <h3 :id="ids.payment">Payment method</h3>
        <p>{{ paymentMethodLabel(invoice.payment) }}</p>
        <p class="billing-inspector__note">
          {{ paymentMethodNote(invoice.payment) }}
        </p>
      </section>

      <section
        class="billing-inspector__section"
        :aria-labelledby="ids.activity"
      >
        <h3 :id="ids.activity">Activity</h3>
        <ol class="billing-activity">
          <li
            v-for="(event, index) in activity"
            :key="`${event.on}-${String(index)}`"
          >
            <span>{{ event.label }}</span>
            <time :datetime="event.on">{{ formatIssued(event.on) }}</time>
          </li>
        </ol>
      </section>
    </div>

    <!--
      Close comes first in the footer and is where focus lands when the drawer
      opens. The primary action follows it and depends on the status; a Refunded
      invoice has none.
    -->
    <footer data-part="footer">
      <GhostDrawerClose
        :id="ids.close"
        :as="GhostButton"
        variant="outline"
        tone="neutral"
        >Close</GhostDrawerClose
      >
      <GhostButton
        v-if="invoice.status === 'Past due'"
        :aria-disabled="viewOnly"
        @click="remind"
        >Send reminder</GhostButton
      >
      <GhostButton
        v-else-if="invoice.status === 'Draft'"
        :aria-disabled="viewOnly"
        @click="markPaid"
        >Mark paid</GhostButton
      >
      <!--
        The dialog stays mounted for every status so it can finish closing,
        and hand focus back, after a refund removes its trigger.
      -->
      <GhostDialog :open="refundOpen" @update:open="setRefundOpen">
        <GhostDialogTrigger
          v-if="invoice.status === 'Paid'"
          :as="GhostButton"
          tone="danger"
          :aria-disabled="viewOnly"
        >
          Issue refund
        </GhostDialogTrigger>
        <InvoiceRefundDialogContent
          v-model:reason="reason"
          :invoice="invoice"
          :return-focus="refundReturnFocus"
          @confirm="refund"
        />
      </GhostDialog>
    </footer>
  </GhostDrawerContent>
</template>
