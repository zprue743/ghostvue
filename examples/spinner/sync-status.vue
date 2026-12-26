<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostSpinner,
} from '@ghostvue/themes'

const syncing = ref(true)

// Stand-in for the sync job reporting back, so each phase can be inspected.
function nextStep(): void {
  syncing.value = !syncing.value
}
</script>

<template>
  <div class="spinner-showcase">
    <GhostCard>
      <div class="spinner-showcase__row">
        <div class="spinner-showcase__status">
          <!--
            The status line below announces both phases, so the spinner is
            decorative here. Without a status line of your own, drop
            aria-hidden and pass a label instead.
          -->
          <GhostSpinner v-if="syncing" size="sm" aria-hidden="true" />
          <GhostBadge v-else tone="success" variant="soft" size="sm">
            Up to date
          </GhostBadge>
          <div class="spinner-showcase__copy">
            <!-- One mounted status region: its text changes in place. -->
            <span class="spinner-showcase__title" role="status">
              {{
                syncing
                  ? 'Syncing registry manifests…'
                  : 'Registry manifests synced'
              }}
            </span>
            <span class="spinner-showcase__meta">
              {{
                syncing
                  ? 'Checking 48 component contracts against dist exports'
                  : 'Verified 48 contracts at 10:42 · no drift detected'
              }}
            </span>
          </div>
        </div>

        <GhostButton
          size="sm"
          variant="outline"
          tone="neutral"
          @click="nextStep"
        >
          {{ syncing ? 'Finish sync' : 'Sync again' }}
        </GhostButton>
      </div>
    </GhostCard>
  </div>
</template>

<style scoped>
.spinner-showcase {
  container: spinner-showcase / inline-size;
  display: grid;
}

.spinner-showcase__row {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.spinner-showcase__status {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  min-inline-size: 0;
}

.spinner-showcase__copy {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.spinner-showcase__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.spinner-showcase__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  line-height: var(--ghost-type-line-normal);
}

@container spinner-showcase (min-width: 28rem) {
  .spinner-showcase__row {
    align-items: center;
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
</style>
