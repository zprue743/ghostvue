<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  useGhostCommandPaletteAsyncSearch,
  type GhostCommandPaletteCommandPayload,
  type GhostCommandPaletteSearchPayload,
} from '@ghostvue/themes'

interface Page {
  id: string
  title: string
  space: string
}

const catalog: Page[] = [
  { id: 'page-roadmap', title: 'Roadmap', space: 'Product' },
  { id: 'page-release-notes', title: 'Release notes', space: 'Product' },
  { id: 'page-retro', title: 'Sprint retro', space: 'Engineering' },
  { id: 'page-onboarding', title: 'Onboarding checklist', space: 'People' },
  { id: 'page-oncall', title: 'On-call runbook', space: 'Engineering' },
  { id: 'page-pricing', title: 'Pricing experiments', space: 'Growth' },
]

const search = ref('')
const results = ref<Page[]>(catalog)
const loading = ref(false)
const opened = ref('Nothing yet')

const { begin, isLatest } = useGhostCommandPaletteAsyncSearch()

/*
 * Deterministic fake server: shorter queries answer more slowly, so typing
 * "r" then "re" quickly resolves out of order. `isLatest` drops the slow,
 * stale "r" response so it never replaces the newer results or clears
 * `loading` early.
 */
function fetchPages(query: string): Promise<Page[]> {
  const delay = Math.max(80, 400 - query.length * 120)
  const lowered = query.trim().toLowerCase()
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        catalog.filter((page) => page.title.toLowerCase().includes(lowered)),
      )
    }, delay)
  })
}

async function onSearch({
  query,
  requestId,
}: GhostCommandPaletteSearchPayload): Promise<void> {
  begin(requestId)
  loading.value = true
  const pages = await fetchPages(query)
  if (!isLatest(requestId)) {
    return
  }
  results.value = pages
  loading.value = false
}

function onCommand({ id }: GhostCommandPaletteCommandPayload): void {
  opened.value = catalog.find((page) => page.id === id)?.title ?? id
}
</script>

<template>
  <div class="palette-async">
    <GhostCommandPalette
      v-model:search="search"
      :loading="loading"
      @search="onSearch"
      @command="onCommand"
    >
      <GhostCommandPaletteTrigger :as="GhostButton" variant="outline">
        Search pages
      </GhostCommandPaletteTrigger>
      <GhostCommandPaletteOverlay />
      <GhostCommandPaletteContent>
        <GhostCommandPaletteTitle>Search pages</GhostCommandPaletteTitle>
        <GhostCommandPaletteInput placeholder="Page title" />
        <!--
          While loading, the list keeps the previous results and the palette
          announces "Loading results" itself, so this visible line is hidden
          from assistive technology to avoid a second announcement.
        -->
        <p class="palette-async__status" aria-hidden="true">
          {{ loading ? 'Searching pages…' : 'Results update as you type' }}
        </p>
        <GhostCommandPaletteList>
          <GhostCommandPaletteItem
            v-for="page in results"
            :id="page.id"
            :key="page.id"
            :text-value="page.title"
          >
            <span class="palette-async__title">{{ page.title }}</span>
            <span class="palette-async__space">{{ page.space }}</span>
          </GhostCommandPaletteItem>
          <GhostCommandPaletteEmpty>
            No pages match “{{ search.trim() }}”. Try a shorter title.
          </GhostCommandPaletteEmpty>
        </GhostCommandPaletteList>
      </GhostCommandPaletteContent>
    </GhostCommandPalette>
    <p class="palette-async__result">
      Opened: <output>{{ opened }}</output>
    </p>
  </div>
</template>

<style scoped>
.palette-async {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.palette-async__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.palette-async__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  padding-inline: var(--ghost-space-inset-sm);
}

.palette-async__title {
  flex: 1;
}

.palette-async__space {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}
</style>
