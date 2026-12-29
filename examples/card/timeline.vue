<script setup lang="ts">
import { useId } from 'vue'

import { GhostCard, GhostIcon } from '@ghostvue/themes'

const titleId = useId()

const icons = {
  Passed: 'M5 12.5 10 17.5 19 7',
  Failed: 'M6 6l12 12M18 6 6 18',
  Note: 'M4 6h16v10H9l-5 4z',
}

interface TimelineEvent {
  /** A word, so that the marker's shape and color are not the only sign. */
  kind: keyof typeof icons
  title: string
  detail: string
  /** For machines. The visible text names the time zone. */
  at: string
  time: string
}

// Oldest first, which is the order that an ordered list announces.
const events: TimelineEvent[] = [
  {
    kind: 'Passed',
    title: 'Build finished',
    detail: 'All 48 integration checks are green.',
    at: '2026-11-03T09:12:00Z',
    time: 'Nov 3, 09:12 UTC',
  },
  {
    kind: 'Failed',
    title: 'Rollout stopped at 10%',
    detail: 'Checkout errors rose to 2.3% in eu-west.',
    at: '2026-11-03T09:40:00Z',
    time: 'Nov 3, 09:40 UTC',
  },
  {
    kind: 'Note',
    title: 'Priya Natarajan wrote a note',
    detail: 'The payment timeout was too short. Raised it to 8 seconds.',
    at: '2026-11-03T10:05:00Z',
    time: 'Nov 3, 10:05 UTC',
  },
  {
    kind: 'Passed',
    title: 'Rollout reached 100%',
    detail: 'Errors are back to 0.1% in every region.',
    at: '2026-11-04T08:30:00Z',
    time: 'Nov 4, 08:30 UTC',
  },
]
</script>

<template>
  <GhostCard class="history">
    <template #header>
      <span :id="titleId" class="history__heading">Deployment 214</span>
    </template>

    <ol class="history__list" role="list" :aria-labelledby="titleId">
      <li
        v-for="event in events"
        :key="event.at"
        class="history__event"
        :data-kind="event.kind"
      >
        <span class="history__marker">
          <GhostIcon :path="icons[event.kind]" />
        </span>
        <div class="history__body">
          <span class="history__title">{{ event.title }}</span>
          <span class="history__meta">
            {{ event.kind }} ·
            <time :datetime="event.at">{{ event.time }}</time>
          </span>
          <span class="history__detail">{{ event.detail }}</span>
        </div>
      </li>
    </ol>
  </GhostCard>
</template>

<style scoped>
.history {
  font-family: var(--ghost-type-family-sans);
  max-inline-size: 34rem;
}

.history__heading {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
}

.history__list {
  --marker: 1.75rem;

  list-style: none;
  margin: 0;
  padding: 0;
}

.history__event {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: var(--marker) minmax(0, 1fr);
  margin: 0;
  padding-block-end: var(--ghost-space-stack-lg);
  position: relative;
}

.history__event:last-child {
  padding-block-end: 0;
}

/* The line runs from one marker to the next, so the last event has none. */
.history__event:not(:last-child)::before {
  border-inline-start: 2px solid var(--ghost-border-default);
  content: '';
  inset-block: var(--marker) 0;
  inset-inline-start: calc(var(--marker) / 2 - 1px);
  position: absolute;
}

.history__marker {
  align-items: center;
  background: var(--ghost-status-info-bg);
  block-size: var(--marker);
  border: 1px solid var(--ghost-status-info-border);
  border-radius: var(--ghost-radius-pill);
  box-sizing: border-box;
  color: var(--ghost-status-info-fg);
  display: flex;
  justify-content: center;
}

.history__event[data-kind='Passed'] .history__marker {
  background: var(--ghost-status-success-bg);
  border-color: var(--ghost-status-success-border);
  color: var(--ghost-status-success-fg);
}

.history__event[data-kind='Failed'] .history__marker {
  background: var(--ghost-status-danger-bg);
  border-color: var(--ghost-status-danger-border);
  color: var(--ghost-status-danger-fg);
}

.history__body {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  /* Lines the title up with the middle of the marker. */
  padding-block-start: calc((var(--marker) - 1lh) / 2);
}

.history__title,
.history__meta,
.history__detail {
  line-height: var(--ghost-type-line-normal);
}

.history__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-semibold);
}

.history__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
}

.history__detail {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
}
</style>
