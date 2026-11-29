<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostCard, GhostPagination } from '@ghostvue/themes'

const pageSize = 24
const totalProducts = 960
const pageCount = totalProducts / pageSize
const page = ref(15)

const rangeLabel = computed(() => {
  const start = (page.value - 1) * pageSize + 1
  const end = Math.min(page.value * pageSize, totalProducts)
  return `Products ${String(start)}–${String(end)} of ${String(totalProducts)}`
})
</script>

<template>
  <!--
    Forty pages would not fit on one line. With siblingCount and
    boundaryCount at 1 the pager keeps the first and last page, one page on
    each side of the current one, and an ellipsis for each hidden run.
  -->
  <GhostCard as="section" class="catalog" aria-label="Product catalog">
    <div class="catalog__row">
      <p class="catalog__status" role="status">{{ rangeLabel }}</p>
      <GhostPagination
        v-model="page"
        :page-count="pageCount"
        :sibling-count="1"
        :boundary-count="1"
        size="sm"
        aria-label="Catalog pages"
      />
    </div>
  </GhostCard>
</template>

<style scoped>
.catalog {
  inline-size: 100%;
  max-inline-size: 40rem;
}

.catalog__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
  justify-content: space-between;
}

.catalog__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: var(--ghost-type-numeric-tabular);
  margin: 0;
}
</style>
