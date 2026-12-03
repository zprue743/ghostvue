<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostListbox,
  GhostListboxGroup,
  GhostListboxLabel,
  GhostListboxOption,
} from '@ghostvue/themes'

const groups = [
  {
    label: 'Pinned',
    views: [
      { value: 'my-issues', label: 'My open issues' },
      { value: 'review', label: 'Waiting for my review' },
    ],
  },
  {
    label: 'Team',
    views: [
      { value: 'triage', label: 'Needs triage' },
      { value: 'archived', label: 'Archived board', disabled: true },
      { value: 'release', label: 'Release blockers' },
    ],
  },
]

const view = ref<string | undefined>('review')
</script>

<template>
  <div class="listbox-groups-example">
    <GhostListbox v-model="view" aria-label="Saved views">
      <GhostListboxGroup v-for="group in groups" :key="group.label">
        <GhostListboxLabel>{{ group.label }}</GhostListboxLabel>
        <GhostListboxOption
          v-for="item in group.views"
          :key="item.value"
          :value="item.value"
          :disabled="item.disabled ?? false"
        >
          {{ item.label }}
        </GhostListboxOption>
      </GhostListboxGroup>
    </GhostListbox>
  </div>
</template>

<style scoped>
.listbox-groups-example {
  max-inline-size: 18rem;
}
</style>
