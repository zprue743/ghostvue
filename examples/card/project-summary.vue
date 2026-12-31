<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostAvatar,
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostLink,
} from '@ghostvue/themes'

// Deploy acts in place, so the card root stays a static article and each
// footer control keeps its own tab stop.
const nextDeploy = ref(49)
const deployStatus = ref('')

function deploy() {
  deployStatus.value = `Deploy #${String(nextDeploy.value)} queued for us-west-2.`
  nextDeploy.value += 1
}
</script>

<template>
  <div class="card-showcase-frame">
    <div class="card-showcase">
      <GhostCard>
        <template #header>
          <div class="card-showcase__header">
            <div class="card-showcase__identity">
              <GhostAvatar name="Northwind Web" size="sm" />
              <div class="card-showcase__titles">
                <span class="card-showcase__title">Northwind Web</span>
                <span class="card-showcase__subtitle">
                  Production · us-west-2
                </span>
              </div>
            </div>
            <GhostBadge tone="success" variant="soft" size="sm">
              Healthy
            </GhostBadge>
          </div>
        </template>

        <span class="card-showcase__body">
          Latest build passed all 48 integration checks. Edge cache warming is
          active across 12 regions.
        </span>
        <!-- Stays mounted so the queued message is announced when it appears. -->
        <span role="status" class="card-showcase__status">{{
          deployStatus
        }}</span>

        <template #footer>
          <div class="card-showcase__footer">
            <GhostLink
              href="#northwind-web-logs"
              appearance="button"
              size="sm"
              variant="outline"
              tone="neutral"
            >
              View logs
            </GhostLink>
            <GhostButton size="sm" @click="deploy">Deploy</GhostButton>
          </div>
        </template>
      </GhostCard>

      <!-- The whole card is one link, so it holds no buttons or nested links. -->
      <GhostCard
        as="a"
        class="card-showcase__runbook"
        href="#deployment-guide"
        interactive="spotlight"
      >
        <template #header>
          <div class="card-showcase__header">
            <span class="card-showcase__title">Deployment runbook</span>
            <GhostBadge tone="neutral" variant="outline" size="sm">
              Guide
            </GhostBadge>
          </div>
        </template>

        <span class="card-showcase__body">
          Review rollback thresholds, canary weights, and regional drain steps
          before promoting a release.
        </span>

        <template #footer>
          <span class="card-showcase__link-hint">Read runbook →</span>
        </template>
      </GhostCard>
    </div>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.card-showcase-frame {
  container: card-showcase-frame / inline-size;
}

.card-showcase {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

/* A card that is a link would underline every line in it. */
.card-showcase__runbook {
  text-decoration: none;
}

.card-showcase__header {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.card-showcase__identity {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  min-inline-size: 0;
}

.card-showcase__titles {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.card-showcase__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.card-showcase__subtitle {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  line-height: var(--ghost-type-line-normal);
}

.card-showcase__body {
  color: var(--ghost-text-muted);
  display: block;
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.card-showcase__status {
  color: var(--ghost-text-default);
  display: block;
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.card-showcase__status:not(:empty) {
  margin-block-start: var(--ghost-space-gap-xs);
}

.card-showcase__footer {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
  justify-content: flex-end;
}

.card-showcase__link-hint {
  color: var(--ghost-text-primary);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-normal);
}

@container card-showcase-frame (min-width: 34rem) {
  .card-showcase {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
