<script setup lang="ts">
import { computed, ref } from 'vue'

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
  GhostSwitch,
  useGhostCommandPaletteAsyncSearch,
  type GhostCommandPaletteCommandPayload,
  type GhostCommandPaletteSearchPayload,
  type GhostComboboxMessages,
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
const failed = ref(false)
// Demo switch: while it is on, the fake server rejects every search.
const failing = ref(false)
const opened = ref('Nothing yet')

// A local command. It does not depend on the results, so it can always run.
const RETRY = 'retry-search'

const messages = computed<GhostComboboxMessages>(() =>
  failed.value
    ? { results: () => 'Search failed. Try again is available.' }
    : {},
)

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
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (failing.value) {
        reject(new Error('Search is unavailable'))
        return
      }
      resolve(
        catalog.filter((page) => page.title.toLowerCase().includes(lowered)),
      )
    }, delay)
  })
}

let latest: GhostCommandPaletteSearchPayload = { query: '', requestId: 0 }

async function onSearch(
  payload: GhostCommandPaletteSearchPayload,
): Promise<void> {
  latest = payload
  const { query, requestId } = payload
  begin(requestId)
  loading.value = true
  failed.value = false
  let pages: Page[] = []
  let error = false
  try {
    pages = await fetchPages(query)
  } catch {
    error = true
  }
  if (!isLatest(requestId)) {
    return
  }
  results.value = pages
  failed.value = error
  loading.value = false
}

function onCommand({ id }: GhostCommandPaletteCommandPayload): void {
  if (id === RETRY) {
    failing.value = false
    void onSearch(latest)
    return
  }
  opened.value = catalog.find((page) => page.id === id)?.title ?? id
}
</script>

<template>
  <div class="palette-async">
    <GhostCommandPalette
      v-model:search="search"
      :loading="loading"
      :messages="messages"
      :close-on-select="!failed"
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
          {{
            loading
              ? 'Searching pages…'
              : failed
                ? 'Could not search pages'
                : 'Results update as you type'
          }}
        </p>
        <GhostCommandPaletteList>
          <GhostCommandPaletteItem v-if="failed" :id="RETRY">
            Try again
          </GhostCommandPaletteItem>
          <!--
            Until the latest search answers, these pages belong to an older
            query. Disabled items stay visible, but neither Enter nor a click
            can open one.
          -->
          <GhostCommandPaletteItem
            v-for="page in results"
            :id="page.id"
            :key="page.id"
            :text-value="page.title"
            class="palette-async__item"
            :disabled="loading"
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
    <div class="palette-async__failure">
      <GhostSwitch id="palette-async-failure" v-model="failing" />
      <label for="palette-async-failure">Fail searches until I retry</label>
    </div>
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

.palette-async__failure {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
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

/* With large text, the space goes below its title instead of squeezing it. */
.palette-async__item {
  flex-wrap: wrap;
}

.palette-async__title {
  flex: 1;
  overflow-wrap: break-word;
}

.palette-async__space {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}
</style>
