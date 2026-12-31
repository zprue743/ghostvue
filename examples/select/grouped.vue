<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostSelect,
  GhostSelectContent,
  GhostSelectGroup,
  GhostSelectLabel,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

interface Region {
  id: string
  city: string
}

interface RegionGroup {
  name: string
  regions: readonly Region[]
}

const groups: readonly RegionGroup[] = [
  {
    name: 'Americas',
    regions: [
      { id: 'us-east', city: 'Virginia' },
      { id: 'us-west', city: 'Oregon' },
      { id: 'ca-central', city: 'Montreal' },
    ],
  },
  {
    name: 'Europe',
    regions: [
      { id: 'eu-west', city: 'Ireland' },
      { id: 'eu-central', city: 'Frankfurt' },
    ],
  },
  {
    name: 'Asia Pacific',
    regions: [
      { id: 'ap-south', city: 'Singapore' },
      { id: 'ap-northeast', city: 'Tokyo' },
    ],
  },
]

const region = ref<string | undefined>('eu-central')

// The trigger shows only the option, so the area is written out here.
const summary = computed(() => {
  const group = groups.find(({ regions }) =>
    regions.some(({ id }) => id === region.value),
  )
  return group ? `Data stays in ${group.name}.` : ''
})
</script>

<template>
  <div class="region-picker">
    <GhostField>
      <GhostFieldLabel>Database region</GhostFieldLabel>
      <GhostFieldDescription>
        Choose the one closest to most of your users.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostSelect v-model="region" placeholder="Choose a region">
          <GhostSelectTrigger v-bind="field" block>
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent>
            <!-- The label inside a group is also its name for screen readers. -->
            <GhostSelectGroup v-for="group in groups" :key="group.name">
              <GhostSelectLabel>{{ group.name }}</GhostSelectLabel>
              <GhostSelectOption
                v-for="item in group.regions"
                :key="item.id"
                :value="item.id"
              >
                {{ item.city }}
              </GhostSelectOption>
            </GhostSelectGroup>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>
    <p class="region-picker__summary" role="status">{{ summary }}</p>
  </div>
</template>

<style scoped>
.region-picker {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 22rem;
}

.region-picker__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
}
</style>
