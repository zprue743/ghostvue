<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostToolbar } from '@ghostvue/themes'

const lastAction = ref('No action yet')
</script>

<template>
  <div class="deployment-actions">
    <GhostToolbar label="checkout-api deployment actions">
      <div role="group" aria-label="Release">
        <GhostButton
          size="sm"
          @click="lastAction = 'Promoted checkout-api to production'"
        >
          Promote
        </GhostButton>
        <!-- Nothing earlier to return to yet, so arrow keys skip it. -->
        <GhostButton size="sm" variant="outline" tone="neutral" disabled>
          Roll back
        </GhostButton>
      </div>
      <div role="group" aria-label="Inspect">
        <GhostButton
          size="sm"
          variant="outline"
          tone="neutral"
          @click="lastAction = 'Opened the build log'"
        >
          View logs
        </GhostButton>
        <GhostButton
          size="sm"
          variant="outline"
          tone="neutral"
          @click="lastAction = 'Opened the preview'"
        >
          Open preview
        </GhostButton>
      </div>
    </GhostToolbar>
    <p role="status">{{ lastAction }}</p>
  </div>
</template>

<style scoped>
.deployment-actions {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.deployment-actions p {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
