<script setup lang="ts">
import { GhostBadge, GhostCard, GhostIcon } from '@ghostvue/themes'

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
    label: 'Orders',
    value: '1,284',
    direction: 'up',
    trend: 'Up 12% from October',
  },
  {
    label: 'Average order',
    value: '$64.20',
    direction: 'same',
    trend: 'Same as October',
  },
  {
    label: 'Returns',
    value: '3.1%',
    direction: 'up',
    trend: 'Up 0.4 points from October',
    note: 'Above the 3% goal',
  },
  {
    label: 'Delivery time',
    value: '2.4 days',
    direction: 'down',
    trend: 'Down 0.3 days from October',
  },
]
</script>

<template>
  <div class="stats-frame">
    <ul class="stats" role="list" aria-label="November figures">
      <li v-for="stat in stats" :key="stat.label" class="stats__item">
        <GhostCard as="div" class="stats__card">
          <span class="stats__label">{{ stat.label }}</span>
          <span class="stats__value">{{ stat.value }}</span>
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
