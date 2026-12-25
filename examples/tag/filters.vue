<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostTag, GhostTagGroup } from '@ghostvue/themes'

interface Filter {
  id: string
  label: string
}

const allFilters: Filter[] = [
  { id: 'status', label: 'Status: Open' },
  { id: 'assignee', label: 'Assignee: Priya' },
  { id: 'label', label: 'Label: Billing' },
  { id: 'due', label: 'Due: This week' },
]
const filters = ref([...allFilters])

const summary = computed(() => {
  const count = filters.value.length
  if (count === 0) return 'Showing every issue in Website.'
  return `${String(count)} ${count === 1 ? 'filter' : 'filters'} applied to Website.`
})

function removeFilter(id: string): void {
  filters.value = filters.value.filter((filter) => filter.id !== id)
}
</script>

<template>
  <div class="tag-filters">
    <GhostTagGroup aria-label="Active filters">
      <!-- The page is always about one project, so this tag has no button. -->
      <GhostTag variant="outline">Project: Website</GhostTag>
      <GhostTag
        v-for="filter in filters"
        :key="filter.id"
        removable
        @remove="removeFilter(filter.id)"
      >
        {{ filter.label }}
      </GhostTag>
    </GhostTagGroup>
    <p>{{ summary }}</p>
    <GhostButton size="sm" variant="outline" @click="filters = [...allFilters]">
      Restore filters
    </GhostButton>
  </div>
</template>

<style scoped>
.tag-filters {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
}

.tag-filters p {
  margin: 0;
}
</style>
