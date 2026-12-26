<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectItem,
} from '@ghostvue/themes'

const regions: Record<string, string[]> = {
  Europe: ['Lisbon', 'London', 'Lyon', 'Oslo'],
  'North America': ['Boston', 'Chicago', 'Toronto'],
}

/** Stands in for the server, which returns matches with their parents. */
function find(query: string): GhostTreeSelectItem[] {
  return Object.entries(regions)
    .map(([region, cities]) => ({
      value: region,
      label: region,
      children: cities
        .filter((city) => city.toLowerCase().includes(query.toLowerCase()))
        .map((city) => ({ value: city, label: city })),
    }))
    .filter((region) => region.children.length > 0)
}

const office = ref<string>()
const search = ref('')
const items = ref(find(''))
const loading = ref(false)
let latest = 0

function onSearch(query: string): void {
  search.value = query
  const request = ++latest
  loading.value = true
  setTimeout(() => {
    // An answer to an older question is dropped.
    if (request !== latest) return
    items.value = find(query.trim())
    loading.value = false
  }, 500)
}
</script>

<template>
  <div class="office">
    <span id="office-label">Office</span>
    <GhostTreeSelect
      v-model="office"
      :items="items"
      :filter="() => true"
      :loading="loading"
      placeholder="Choose an office"
      :search="search"
      @update:search="onSearch"
    >
      <GhostTreeSelectTrigger aria-labelledby="office-label" block>
        <GhostTreeSelectValue />
      </GhostTreeSelectTrigger>
      <GhostTreeSelectContent />
    </GhostTreeSelect>
  </div>
</template>

<style scoped>
.office {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  max-inline-size: 22rem;
}
</style>
