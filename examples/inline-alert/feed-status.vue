<script setup lang="ts">
import { computed, reactive, ref } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostInlineAlert,
  type GhostInlineAlertTone,
} from '@ghostvue/themes'

type FeedId = 'buoy' | 'wind' | 'tide'

interface Feed {
  name: string
  reading: string
  /** Minutes since the reading was measured. */
  age: number
  available: boolean
}

type Phase = 'checking' | 'partial' | 'retrying' | 'current'

interface PhaseCopy {
  tone: GhostInlineAlertTone
  title: string
  message: string
  action: string
}

const feeds = reactive<Record<FeedId, Feed>>({
  buoy: {
    name: 'Harbor buoy',
    reading: '1.2 m swell',
    age: 18,
    available: true,
  },
  wind: { name: 'Pier wind', reading: '14 kn SW', age: 9, available: true },
  tide: {
    name: 'Tide gauge',
    reading: '2.1 m rising',
    age: 9,
    available: true,
  },
})

const phase = ref<Phase>('checking')

const copy: Record<Phase, PhaseCopy> = {
  checking: {
    tone: 'neutral',
    title: 'Checking 3 feeds…',
    message: 'Saved readings stay on screen until each feed responds.',
    action: 'Receive responses',
  },
  partial: {
    tone: 'danger',
    title: 'Harbor buoy is unavailable',
    message:
      'Showing its saved reading. Pier wind and tide gauge are up to date.',
    action: 'Retry harbor buoy',
  },
  retrying: {
    tone: 'neutral',
    title: 'Retrying harbor buoy…',
    message: 'Its saved reading stays on screen until the feed responds.',
    action: 'Receive response',
  },
  current: {
    tone: 'accent',
    title: 'All 3 feeds are up to date',
    message: 'Readings refresh every 10 minutes.',
    action: 'Refresh feeds',
  },
}

const current = computed(() => copy[phase.value])

function ageText(feed: Feed): string {
  const prefix = feed.available ? 'Updated' : 'Saved'
  return feed.age === 0
    ? `${prefix} just now`
    : `${prefix} ${String(feed.age)} min ago`
}

// Stand-ins for feed responses, so each phase can be inspected. Readings and
// their ages change outside the alert, so they are not announced.
function nextStep(): void {
  switch (phase.value) {
    case 'checking':
      feeds.wind = { ...feeds.wind, reading: '16 kn SW', age: 0 }
      feeds.tide = { ...feeds.tide, reading: '2.3 m rising', age: 0 }
      feeds.buoy.available = false
      phase.value = 'partial'
      break
    case 'partial':
      phase.value = 'retrying'
      break
    case 'retrying':
      feeds.buoy = { ...feeds.buoy, reading: '1.4 m swell', age: 0 }
      feeds.buoy.available = true
      phase.value = 'current'
      break
    case 'current':
      for (const feed of Object.values(feeds)) feed.age += 10
      phase.value = 'checking'
      break
  }
}
</script>

<template>
  <section class="feed-status" aria-labelledby="feed-status-title">
    <GhostCard>
      <template #header>
        <h2 id="feed-status-title" class="feed-status__title">
          Coastal conditions
        </h2>
      </template>

      <div class="feed-status__body">
        <!--
          One alert stays mounted for the whole refresh, so its role="status"
          region exists before the text changes and each change is announced
          politely. Remounting it per phase could drop announcements.
        -->
        <GhostInlineAlert
          announce="status"
          variant="soft"
          :tone="current.tone"
          :heading-level="3"
        >
          <template #title>{{ current.title }}</template>
          <template #message>{{ current.message }}</template>
        </GhostInlineAlert>

        <ul class="feed-status__list">
          <li v-for="feed in feeds" :key="feed.name" class="feed-status__item">
            <span class="feed-status__name">{{ feed.name }}</span>
            <span class="feed-status__reading">{{ feed.reading }}</span>
            <span class="feed-status__age">
              {{ ageText(feed) }}
              <GhostBadge
                v-if="!feed.available"
                size="sm"
                tone="danger"
                variant="soft"
              >
                Offline
              </GhostBadge>
            </span>
          </li>
        </ul>
      </div>

      <template #footer>
        <GhostButton
          size="sm"
          variant="outline"
          tone="neutral"
          @click="nextStep"
        >
          {{ current.action }}
        </GhostButton>
      </template>
    </GhostCard>
  </section>
</template>

<style scoped>
.feed-status {
  max-inline-size: 36rem;
}

.feed-status__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.feed-status__body {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.feed-status__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.feed-status__item {
  align-items: baseline;
  column-gap: var(--ghost-space-gap-sm);
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  row-gap: var(--ghost-space-gap-2xs);
}

.feed-status__name {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.feed-status__reading {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: tabular-nums;
  line-height: var(--ghost-type-line-snug);
  text-align: end;
}

.feed-status__age {
  align-items: center;
  color: var(--ghost-text-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-xs);
  gap: var(--ghost-space-gap-xs);
  grid-column: 1 / -1;
  line-height: var(--ghost-type-line-normal);
}
</style>
