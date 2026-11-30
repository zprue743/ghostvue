<script setup lang="ts">
import { GhostBadge, GhostTable } from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCaption,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

type Health = 'healthy' | 'degraded' | 'down'

interface Service {
  name: string
  health: Health
  uptime: string
  note: string
}

// Deterministic local data: no clock or network.
const services: readonly Service[] = [
  {
    name: 'Checkout API',
    health: 'healthy',
    uptime: '99.98%',
    note: 'No incidents in the last 30 days.',
  },
  {
    name: 'Search',
    health: 'degraded',
    uptime: '99.71%',
    note: 'Index rebuild in eu-west-1 is slowing queries until 18:00 UTC.',
  },
  {
    name: 'Webhooks',
    health: 'down',
    uptime: '98.42%',
    note: 'Deliveries are queued. Retries resume when the broker recovers.',
  },
]

const healthLabel: Record<Health, string> = {
  healthy: 'Healthy',
  degraded: 'Degraded',
  down: 'Down',
}

// Badge tone is a color intent, not a status vocabulary: map it here.
const healthTone: Record<Health, 'accent' | 'neutral' | 'danger'> = {
  healthy: 'accent',
  degraded: 'neutral',
  down: 'danger',
}
</script>

<template>
  <!--
    Each service name is a row header (scope="row"), so a screen reader
    announces "Search" with that row's status and uptime instead of reading
    bare values. Three columns fit a 320px phone without a scroll region.
  -->
  <div class="service-health">
    <GhostTable>
      <GhostTableCaption>Service health, last 30 days</GhostTableCaption>
      <GhostTableHead>
        <GhostTableRow>
          <GhostTableHeaderCell scope="col">Service</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col">Status</GhostTableHeaderCell>
          <GhostTableHeaderCell scope="col" class="service-health__number">
            Uptime
          </GhostTableHeaderCell>
        </GhostTableRow>
      </GhostTableHead>
      <GhostTableBody>
        <GhostTableRow v-for="service in services" :key="service.name">
          <GhostTableHeaderCell scope="row">
            {{ service.name }}
          </GhostTableHeaderCell>
          <GhostTableCell>
            <span class="service-health__status">
              <GhostBadge :tone="healthTone[service.health]">
                {{ healthLabel[service.health] }}
              </GhostBadge>
              <span class="service-health__note">{{ service.note }}</span>
            </span>
          </GhostTableCell>
          <GhostTableCell class="service-health__number">
            {{ service.uptime }}
          </GhostTableCell>
        </GhostTableRow>
      </GhostTableBody>
    </GhostTable>
  </div>
</template>

<style scoped>
/* A summary table; the recipe fills whatever width it is given. */
.service-health {
  max-inline-size: 36rem;
}

/*
 * Notes wrap, so rows grow to several lines on a phone. One step down the
 * spacing scale (--ghost-space-inset-xs) keeps those rows short and lets
 * three columns fit a 320px screen; every other recipe value stays as
 * shipped. `:deep()` because the cells render inside GhostTable.
 */
.service-health :deep(:is(.ghost-table-cell, .ghost-table-header-cell)) {
  padding: var(--ghost-space-inset-xs);
}

/*
 * The recipe centres cells on the row. These rows wrap, so the service name
 * and uptime align with the first line of the status cell instead.
 */
.service-health
  :deep(.ghost-table-body :is(.ghost-table-cell, .ghost-table-header-cell)) {
  vertical-align: baseline;
}

/* Numbers align on the end edge and use tabular figures so digits line up. */
.service-health__number {
  font-variant-numeric: var(--ghost-type-numeric-tabular);
  text-align: end;
  white-space: nowrap;
}

/* The badge sits above its note; the note wraps inside the cell. */
.service-health__status {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  justify-items: start;
}

.service-health__note {
  color: var(--ghost-text-muted);
}
</style>
