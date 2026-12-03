<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostInlineAlert } from '@ghostvue/themes'

const status = ref('')
</script>

<template>
  <section class="service-health" aria-labelledby="service-health-title">
    <h2 id="service-health-title" class="service-health__title">
      Service health
    </h2>

    <!--
      The title says the status in words, so the tone only adds color. Pick
      success for healthy or completed, warning for degraded or needs attention
      soon, and danger for failures. Accent follows the brand color and does
      not mean success.
    -->
    <div class="service-health__stack">
      <GhostInlineAlert tone="neutral">
        <template #title>Maintenance window on Sunday</template>
        <template #message>
          Search indexing pauses from 02:00 to 03:00 UTC. Queries still return
          cached results.
        </template>
      </GhostInlineAlert>

      <GhostInlineAlert tone="success">
        <template #title>API gateway is healthy</template>
        <template #message>
          All 6 regions responded within 120 ms over the last hour.
        </template>
        <template #actions>
          <GhostButton
            size="sm"
            variant="ghost"
            @click="status = 'Opened the uptime report.'"
          >
            View uptime report
          </GhostButton>
        </template>
      </GhostInlineAlert>

      <GhostInlineAlert tone="warning">
        <template #title>Database replicas are degraded</template>
        <template #message>
          Replica lag in eu-west is 45 seconds. Reads may return stale rows
          until it catches up.
        </template>
        <template #actions>
          <GhostButton
            size="sm"
            variant="outline"
            @click="status = 'Opened the replica dashboard.'"
          >
            Review replicas
          </GhostButton>
        </template>
      </GhostInlineAlert>

      <GhostInlineAlert tone="danger">
        <template #title>Webhook delivery failed</template>
        <template #message>
          38 events could not be delivered. They will retry automatically for 24
          hours.
        </template>
      </GhostInlineAlert>
    </div>

    <p class="service-health__status" role="status">{{ status }}</p>
  </section>
</template>

<style scoped>
.service-health {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 38rem;
}

.service-health__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.service-health__stack {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

.service-health__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  min-block-size: 1lh;
}
</style>
