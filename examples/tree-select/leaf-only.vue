<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectItem,
} from '@ghostvue/themes'

const units: GhostTreeSelectItem[] = [
  {
    value: 'product',
    label: 'Product',
    children: [
      {
        value: 'engineering',
        label: 'Engineering',
        children: [
          { value: 'platform', label: 'Platform team' },
          { value: 'web', label: 'Web team' },
        ],
      },
      { value: 'design', label: 'Design team' },
    ],
  },
  {
    value: 'operations',
    label: 'Operations',
    children: [
      { value: 'support', label: 'Support team' },
      { value: 'facilities', label: 'Facilities team' },
    ],
  },
]
const team = ref<string>()
</script>

<template>
  <div class="assign">
    <span id="team-label">Team</span>
    <GhostTreeSelect
      v-model="team"
      :items="units"
      leaf-only
      placeholder="Choose a team"
      :searchable="false"
    >
      <GhostTreeSelectTrigger aria-labelledby="team-label" block>
        <GhostTreeSelectValue />
      </GhostTreeSelectTrigger>
      <GhostTreeSelectContent />
    </GhostTreeSelect>
  </div>
</template>

<style scoped>
.assign {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  max-inline-size: 22rem;
}
</style>
