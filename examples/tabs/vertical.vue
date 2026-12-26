<script setup lang="ts">
import {
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <div class="tabs-frame">
    <!-- ArrowUp and ArrowDown move between tabs in a vertical list. -->
    <GhostTabs orientation="vertical" default-value="overview">
      <div class="tabs">
        <GhostTabsList aria-label="Record" class="tabs__list">
          <GhostTabsTrigger value="overview">Overview</GhostTabsTrigger>
          <GhostTabsTrigger value="details">Details</GhostTabsTrigger>
          <GhostTabsTrigger value="history">History</GhostTabsTrigger>
        </GhostTabsList>
        <GhostTabsContent value="overview">
          High-level summary of the current record.
        </GhostTabsContent>
        <GhostTabsContent value="details">
          Field-level metadata and validation rules.
        </GhostTabsContent>
        <GhostTabsContent value="history">
          Audit trail of the most recent edits.
        </GhostTabsContent>
      </div>
    </GhostTabs>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.tabs-frame {
  container: tabs-frame / inline-size;
}

/* The list stacks above the panel when narrow and sits beside it from 24rem. */
.tabs {
  display: grid;
  gap: var(--ghost-space-stack-sm, 0.5rem) var(--ghost-space-gap-md, 0.75rem);
}

.tabs__list {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

@container tabs-frame (min-width: 24rem) {
  .tabs {
    align-items: start;
    grid-template-columns: auto minmax(0, 1fr);
  }
}
</style>
