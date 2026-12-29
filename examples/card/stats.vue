<script setup lang="ts">
import { useId } from 'vue'

import { GhostBadge, GhostCard, GhostIcon } from '@ghostvue/themes'

const titleId = useId()

const arrows = {
  up: 'M6 18 18 6M9 6h9v9',
  down: 'M6 6l12 12M9 18h9V9',
  same: 'M4 12h16',
}

interface Stat {
  label: string
  value: string
  direction: keyof typeof arrows
  /** Says the trend in words. The arrow beside it is only decoration. */
  trend: string
  note?: string
}

const stats: Stat[] = [
  {
    label: 'Requests',
    value: '48.2M',
    direction: 'up',
    trend: 'Up 12% from October',
  },
  {
    label: 'Response time',
    value: '84 ms',
    direction: 'same',
    trend: 'Same as October',
  },
  {
    label: 'Error rate',
    value: '0.31%',
    direction: 'up',
    trend: 'Up 0.06 points from October',
    note: 'Above the 0.25% goal',
  },
  {
    label: 'Deploy time',
    value: '2.4 min',
    direction: 'down',
    trend: 'Down 0.3 min from October',
  },
]
</script>

<template>
  <div class="stats-frame">
    <p :id="titleId" class="stats-title">checkout-api in November</p>
    <ul class="stats" role="list" :aria-labelledby="titleId">
      <li v-for="stat in stats" :key="stat.label" class="stats__item">
        <GhostCard as="div" class="stats__card">
          <span class="stats__label">{{ stat.label }}</span>
          <!-- bdi keeps "84 ms" in this order on a right-to-left page. -->
          <span class="stats__value"
            ><bdi>{{ stat.value }}</bdi></span
          >
          <span class="stats__trend">
            <GhostIcon :path="arrows[stat.direction]" />
            {{ stat.trend }}
          </span>
          <GhostBadge
            v-if="stat.note"
            class="stats__note"
            size="sm"
            tone="warning"
            variant="soft"
          >
            {{ stat.note }}
          </GhostBadge>
        </GhostCard>
      </li>
    </ul>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.stats-frame {
  container: stats-frame / inline-size;
}

.stats-title {
  color: var(--ghost-text-default);
  font-family: var(--ghost-type-family-sans);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  margin: 0 0 var(--ghost-space-stack-md);
}

.stats {
  display: grid;
  font-family: var(--ghost-type-family-sans);
  gap: var(--ghost-space-stack-md);
  list-style: none;
  margin: 0;
  padding: 0;
}

.stats__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  min-inline-size: 0;
}

.stats__label,
.stats__value,
.stats__trend {
  display: block;
  line-height: var(--ghost-type-line-snug);
}

.stats__label {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}

.stats__value {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-2xl);
  font-weight: var(--ghost-type-weight-semibold);
  margin-block: var(--ghost-space-stack-sm);
}

.stats__trend {
  align-items: start;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}

.stats__note {
  white-space: normal;
  margin-block-start: var(--ghost-space-stack-sm);
}

@container stats-frame (min-width: 28rem) {
  .stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@container stats-frame (min-width: 56rem) {
  .stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
