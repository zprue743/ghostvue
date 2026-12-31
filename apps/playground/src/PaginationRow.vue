<script setup lang="ts">
import { GhostPagination } from '@ghostvue/themes'

/*
 * Browser fixture for a themed pagination whose container is narrower than the
 * window. Tests set the width of the box.
 */
const sizes = ['sm', 'md', 'lg'] as const
</script>

<template>
  <h1>Pagination rows</h1>
  <div class="row-box" data-testid="box">
    <GhostPagination
      v-for="size in sizes"
      :key="size"
      :size
      :page-count="40"
      :default-page="15"
      :aria-label="size"
    />
    <GhostPagination
      :page-count="40"
      :default-page="15"
      :show-edges="false"
      aria-label="without edges"
    />
    <GhostPagination
      :page-count="40"
      :default-page="15"
      :get-page-href="(page) => `#page-${String(page)}`"
      aria-label="links"
    />
    <GhostPagination :page-count="40" :default-page="15" aria-label="icons">
      <template #first><span aria-hidden="true">A</span></template>
      <template #previous><span aria-hidden="true">B</span></template>
      <template #next><span aria-hidden="true">C</span></template>
      <template #last><span aria-hidden="true">D</span></template>
    </GhostPagination>
    <div class="row-center">
      <div>
        <GhostPagination
          :page-count="40"
          :default-page="15"
          aria-label="centered"
        />
      </div>
    </div>
    <div class="row-footer">
      <p data-testid="beside">1,234 invoices</p>
      <GhostPagination
        :page-count="40"
        :default-page="15"
        aria-label="footer"
      />
    </div>
  </div>
</template>

<style>
.row-box {
  display: grid;
  gap: 8px;
}

.row-center {
  display: flex;
  justify-content: center;
}

.row-footer {
  align-items: center;
  display: flex;
  justify-content: space-between;
}
</style>
