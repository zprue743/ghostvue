<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/themes'

/*
 * Tab strips for docs/components/tabs-spec.md#tabs-baseline-amendment: the
 * states side by side, and ten tabs below the first screen with the last one
 * active. `?dir=rtl` mirrors the page.
 */
const states = ['Overview', 'Members', 'Audit log', 'Exports']
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
]
const month = ref('October')
const dir = new URLSearchParams(location.search).get('dir') ?? 'ltr'
</script>

<template>
  <div class="ghost-theme page" :dir="dir">
    <h1>Tab strips</h1>
    <div class="states" data-testid="states">
      <GhostTabs
        v-for="orientation in ['horizontal', 'vertical'] as const"
        :key="orientation"
        activation-mode="manual"
        :orientation="orientation"
      >
        <GhostTabsList
          :aria-label="`States, ${orientation}`"
          :data-testid="orientation"
        >
          <GhostTabsTrigger
            v-for="name in states"
            :key="name"
            :value="name"
            :disabled="name === 'Exports'"
          >
            {{ name }}
          </GhostTabsTrigger>
        </GhostTabsList>
      </GhostTabs>
    </div>

    <div class="below" data-testid="below">
      <button type="button" @click="month = 'January'">Show January</button>
      <GhostTabs v-model="month">
        <GhostTabsList aria-label="Months" data-testid="months">
          <GhostTabsTrigger v-for="name in months" :key="name" :value="name">
            {{ name }}
          </GhostTabsTrigger>
        </GhostTabsList>
        <GhostTabsContent v-for="name in months" :key="name" :value="name">
          Report of {{ name }}
        </GhostTabsContent>
      </GhostTabs>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 1rem;
}

.states {
  display: grid;
  gap: 1.5rem;
  justify-items: start;
  max-inline-size: 26rem;
  padding: 1rem;
}

.below {
  margin-block-start: 150vh;
  max-inline-size: 40rem;
}
</style>
