<script setup lang="ts">
import { GhostIcon, GhostTable } from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCaption,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

const passed = 'M5 12.5 10 17.5 19 7'
const failed = 'M6 6l12 12M18 6 6 18'

const regions = ['us-east', 'eu-west'] as const
const projects = [
  { name: 'checkout-api', checks: { 'us-east': true, 'eu-west': true } },
  { name: 'edge-gateway', checks: { 'us-east': true, 'eu-west': false } },
]
</script>

<template>
  <GhostTable>
    <GhostTableCaption>Health checks by region</GhostTableCaption>
    <GhostTableHead>
      <GhostTableRow>
        <GhostTableHeaderCell scope="col">Project</GhostTableHeaderCell>
        <GhostTableHeaderCell
          v-for="region in regions"
          :key="region"
          scope="col"
        >
          {{ region }}
        </GhostTableHeaderCell>
      </GhostTableRow>
    </GhostTableHead>
    <GhostTableBody>
      <GhostTableRow v-for="project in projects" :key="project.name">
        <GhostTableHeaderCell scope="row">
          {{ project.name }}
        </GhostTableHeaderCell>
        <GhostTableCell v-for="region in regions" :key="region">
          <!-- No text beside the icon, so the icon itself needs a name. -->
          <GhostIcon
            v-if="project.checks[region]"
            class="passed"
            :path="passed"
            aria-label="Passed"
          />
          <GhostIcon v-else class="failed" :path="failed" aria-label="Failed" />
        </GhostTableCell>
      </GhostTableRow>
    </GhostTableBody>
  </GhostTable>
</template>

<style scoped>
.passed {
  color: var(--ghost-text-success);
}

.failed {
  color: var(--ghost-text-danger);
}
</style>
