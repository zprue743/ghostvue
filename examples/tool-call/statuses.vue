<script setup lang="ts">
import { GhostToolCall, type GhostToolCallStatus } from '@ghostvue/themes'

interface Call {
  id: string
  tool: string
  status: GhostToolCallStatus
  input?: unknown
  result?: unknown
}

const calls: Call[] = [
  { id: 'call-1', tool: 'search_orders', status: 'pending' },
  {
    id: 'call-2',
    tool: 'refund_order',
    status: 'awaiting-approval',
    input: { order: 'NS-2041', amount: '48.00', currency: 'EUR' },
  },
  {
    id: 'call-3',
    tool: 'read_invoice',
    status: 'running',
    input: { order: 'NS-2041' },
  },
  {
    id: 'call-4',
    tool: 'find_customer',
    status: 'complete',
    input: { email: 'billing@northstar.example' },
    result: { id: 'c-118', name: 'Northstar Studio', openOrders: 2 },
  },
  {
    id: 'call-5',
    tool: 'send_receipt',
    status: 'failed',
    input: { order: 'NS-2038' },
    result: 'The mail server did not answer within 30 seconds.',
  },
  {
    id: 'call-6',
    tool: 'delete_order',
    status: 'rejected',
    input: { order: 'NS-2039' },
  },
  {
    id: 'call-7',
    tool: 'export_orders',
    status: 'cancelled',
    input: { month: '2026-11' },
  },
]
</script>

<template>
  <ul
    class="tool-call-statuses"
    style="
      display: grid;
      gap: var(--ghost-space-gap-sm);
      max-inline-size: 36rem;
      grid-template-columns: minmax(0, 1fr);
      list-style: none;
      margin: 0;
      padding: 0;
    "
  >
    <li v-for="call in calls" :key="call.id">
      <GhostToolCall
        :call-id="call.id"
        :name="call.tool"
        :status="call.status"
        :input="call.input"
        :output="call.result"
        :default-open="call.status === 'failed' ? true : undefined"
      />
    </li>
  </ul>
</template>
