<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostCard,
  GhostPagination,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

const pageSizes = ['10', '25', '50'] as const
type PageSize = (typeof pageSizes)[number]

function isPageSize(value: unknown): value is PageSize {
  return pageSizes.some((size) => size === value)
}

const totalEvents = 120
const pageSize = ref<PageSize>('25')
const page = ref(2)

// The parent owns both numbers: the page count follows the chosen size.
const pageCount = computed(() =>
  Math.max(1, Math.ceil(totalEvents / Number(pageSize.value))),
)

const rangeLabel = computed(() => {
  const size = Number(pageSize.value)
  const start = (page.value - 1) * size + 1
  const end = Math.min(page.value * size, totalEvents)
  return `Events ${String(start)}–${String(end)} of ${String(totalEvents)} · page ${String(page.value)} of ${String(pageCount.value)}`
})

/*
 * Changing the page size changes pageCount. Keep the first event the user
 * was looking at on screen by moving to the page that now contains it,
 * which also keeps the page inside the new bounds.
 */
function setPageSize(next: unknown): void {
  if (!isPageSize(next)) return
  const firstEvent = (page.value - 1) * Number(pageSize.value)
  pageSize.value = next
  page.value = Math.floor(firstEvent / Number(next)) + 1
}
</script>

<template>
  <GhostCard as="section" class="audit" aria-label="Audit log">
    <div class="audit__controls">
      <GhostSegmentedControl
        :model-value="pageSize"
        aria-label="Events per page"
        @update:model-value="setPageSize"
      >
        <GhostSegmentedControlItem
          v-for="size in pageSizes"
          :key="size"
          :value="size"
        >
          {{ size }}
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
      <!-- Controlled: the parent passes the page and applies each update. -->
      <GhostPagination
        :model-value="page"
        :page-count="pageCount"
        size="sm"
        aria-label="Audit log pages"
        @update:model-value="page = $event"
      />
    </div>
    <p class="audit__status" role="status">{{ rangeLabel }}</p>
  </GhostCard>
</template>

<style scoped>
.audit {
  inline-size: 100%;
  max-inline-size: 40rem;
}

.audit__controls {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
  justify-content: space-between;
}

.audit__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: var(--ghost-type-numeric-tabular);
  margin: var(--ghost-space-stack-sm) 0 0;
}
</style>
