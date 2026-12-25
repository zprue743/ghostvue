<script setup lang="ts">
import { GhostCopyButton, GhostTable } from '@ghostvue/themes'
import {
  GhostTableBody,
  GhostTableCaption,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
} from '@ghostvue/vue'

const keys = [
  { name: 'Production', id: 'pk_live_8Qm2xT4vR9' },
  { name: 'Staging', id: 'pk_test_3Jd7nW1cK5' },
  { name: 'Local development', id: 'pk_test_6Lb0yH8sZ2' },
]
</script>

<template>
  <GhostTable>
    <GhostTableCaption>Publishable API keys</GhostTableCaption>
    <GhostTableHead>
      <GhostTableRow>
        <GhostTableHeaderCell scope="col">Environment</GhostTableHeaderCell>
        <GhostTableHeaderCell scope="col">Key</GhostTableHeaderCell>
      </GhostTableRow>
    </GhostTableHead>
    <GhostTableBody>
      <GhostTableRow v-for="key in keys" :key="key.id">
        <GhostTableHeaderCell scope="row">{{ key.name }}</GhostTableHeaderCell>
        <GhostTableCell>
          <span class="key">
            <code>{{ key.id }}</code>
            <!-- The name says which key, so the buttons differ in a list. -->
            <GhostCopyButton
              :text="key.id"
              icon-only
              variant="ghost"
              tone="neutral"
              size="sm"
              :aria-label="`Copy ${key.name} key`"
              :messages="{ copied: `${key.name} key copied` }"
            />
          </span>
        </GhostTableCell>
      </GhostTableRow>
    </GhostTableBody>
  </GhostTable>
</template>

<style scoped>
.key {
  align-items: center;
  display: inline-flex;
  gap: var(--ghost-space-gap-xs);
}
</style>
