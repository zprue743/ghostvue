<script setup lang="ts">
import { GhostBadge, GhostCard, GhostScrollArea } from '@ghostvue/themes'

/*
 * Six environments never fit a phone-width card, so the strip scrolls on the
 * inline axis instead of wrapping into an uneven grid. The tiles hold no
 * links or buttons: the scroll root itself becomes the keyboard stop, which
 * is why `label` names the region.
 */
const environments = [
  {
    name: 'Production',
    region: 'us-east-1',
    version: 'v2.14.0',
    status: 'Healthy',
    tone: 'neutral' as const,
  },
  {
    name: 'Canary',
    region: 'us-east-1',
    version: 'v2.15.0-rc.2',
    status: 'Rolling out',
    tone: 'accent' as const,
  },
  {
    name: 'Staging',
    region: 'us-west-2',
    version: 'v2.15.0-rc.2',
    status: 'Healthy',
    tone: 'neutral' as const,
  },
  {
    name: 'EU mirror',
    region: 'eu-central-1',
    version: 'v2.13.4',
    status: 'Degraded',
    tone: 'danger' as const,
  },
  {
    name: 'QA',
    region: 'us-west-2',
    version: 'v2.15.0-rc.3',
    status: 'Deploying',
    tone: 'accent' as const,
  },
  {
    name: 'Preview 482',
    region: 'us-west-2',
    version: 'pr-482',
    status: 'Idle',
    tone: 'neutral' as const,
  },
] as const
</script>

<template>
  <div class="environment-strip">
    <GhostCard>
      <template #header>
        <div class="environment-strip__header">
          <span class="environment-strip__title">Deployment environments</span>
          <GhostBadge tone="neutral" variant="outline" size="sm">
            {{ environments.length }} environments
          </GhostBadge>
        </div>
      </template>

      <GhostScrollArea
        label="Deployment environments"
        orientation="horizontal"
        class="environment-strip__scroll"
      >
        <ul class="environment-strip__list">
          <li
            v-for="environment in environments"
            :key="environment.name"
            class="environment-strip__tile"
          >
            <span class="environment-strip__name">{{ environment.name }}</span>
            <span class="environment-strip__region">
              {{ environment.region }}
            </span>
            <span class="environment-strip__meta">
              <span class="environment-strip__version">
                {{ environment.version }}
              </span>
              <GhostBadge :tone="environment.tone" variant="soft" size="sm">
                {{ environment.status }}
              </GhostBadge>
            </span>
          </li>
        </ul>
      </GhostScrollArea>
    </GhostCard>
  </div>
</template>

<style scoped>
/*
 * `minmax(0, 1fr)` stops the max-content tile row from widening the card:
 * an `auto` track would grow to the row's width, leaving nothing to scroll.
 */
.environment-strip {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}

.environment-strip__header {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.environment-strip__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

/*
 * The region is a size container so tiles can be sized from its width.
 * Block padding leaves room below the tiles for an overlay scrollbar.
 */
.environment-strip__scroll {
  container-type: inline-size;
  padding-block: var(--ghost-space-gap-2xs) var(--ghost-space-gap-sm);
}

.environment-strip__list {
  display: flex;
  gap: var(--ghost-space-gap-sm);
  inline-size: max-content;
  list-style: none;
  margin: 0;
  padding: 0;
}

/*
 * At most 85% of the region, so a whole tile (the last one included) always
 * fits once scrolled into view, and the next tile peeks in to show there is
 * more to scroll.
 */
.environment-strip__tile {
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  box-sizing: border-box;
  display: grid;
  gap: var(--ghost-space-gap-2xs);
  inline-size: min(11rem, 85cqi);
  padding: var(--ghost-space-inset-sm);
}

.environment-strip__name {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.environment-strip__region,
.environment-strip__version {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  line-height: var(--ghost-type-line-normal);
}

.environment-strip__version {
  font-variant-numeric: tabular-nums;
}

.environment-strip__meta {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
}
</style>
