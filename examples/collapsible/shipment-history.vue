<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
} from '@ghostvue/themes'

const open = ref(false)

const scans = [
  { time: 'Nov 26, 08:12', location: 'Reno, NV', event: 'Picked up' },
  {
    time: 'Nov 26, 21:40',
    location: 'Salt Lake City, UT',
    event: 'In transit',
  },
  { time: 'Nov 27, 06:05', location: 'Denver, CO', event: 'At sort facility' },
  { time: 'Nov 27, 14:30', location: 'Denver, CO', event: 'Out for delivery' },
] as const
</script>

<template>
  <div class="shipment-history">
    <div class="shipment-history__summary">
      <span class="shipment-history__title">Order 48213</span>
      <span class="shipment-history__meta">
        Out for delivery · 4 carrier scans
      </span>
    </div>
    <!--
      An in-flow disclosure: the table pushes the content below it down
      instead of floating over it. Collapsing animates the height, and the
      panel receives native `hidden` once that motion finishes.
    -->
    <GhostCollapsible v-slot="{ open: isOpen }" v-model:open="open">
      <!-- One grid row, so the panel joins its trigger without a gap. -->
      <div>
        <GhostCollapsibleTrigger data-themed>
          {{ isOpen ? 'Hide scan history' : 'Show scan history' }}
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent data-themed>
          <div
            class="shipment-history__scroll"
            role="region"
            aria-label="Carrier scans"
            tabindex="0"
          >
            <table class="shipment-history__table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Location</th>
                  <th scope="col">Event</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="scan in scans" :key="scan.time">
                  <td>{{ scan.time }}</td>
                  <td>{{ scan.location }}</td>
                  <td>{{ scan.event }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </GhostCollapsibleContent>
      </div>
    </GhostCollapsible>
    <span class="shipment-history__meta">
      Delivery window: today, 2–6 PM.
    </span>
  </div>
</template>

<style scoped>
.shipment-history {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.shipment-history__summary {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.shipment-history__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.shipment-history__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

/* Narrow previews scroll the table instead of overflowing the page. */
.shipment-history__scroll {
  overflow-x: auto;
}

.shipment-history__scroll:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.shipment-history__table {
  border-collapse: collapse;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  inline-size: 100%;
  line-height: var(--ghost-type-line-normal);
  margin: 0;
}

.shipment-history__table th,
.shipment-history__table td {
  border: 0;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  padding: var(--ghost-space-gap-xs) var(--ghost-space-gap-sm);
  text-align: start;
  white-space: nowrap;
}

.shipment-history__table th {
  color: var(--ghost-text-muted);
  font-weight: var(--ghost-type-weight-medium);
}

.shipment-history__table tbody tr:last-child td {
  border-block-end: 0;
}
</style>
