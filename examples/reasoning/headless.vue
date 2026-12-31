<script setup lang="ts">
import { ref } from 'vue'

import { GhostReasoning, type GhostReasoningStatus } from '@ghostvue/vue'

const status = ref<GhostReasoningStatus>('streaming')
</script>

<template>
  <div
    class="reasoning-headless"
    style="display: grid; gap: 0.75rem; max-inline-size: 30rem"
  >
    <GhostReasoning
      class="reasoning-headless__root"
      :status="status"
      :messages="{ streaming: 'Working on it', complete: 'How I got there' }"
    >
      <bdi
        >Compared the three plans and checked which one includes single
        sign-on.</bdi
      >
    </GhostReasoning>
    <label
      class="reasoning-headless__option"
      style="
        align-items: center;
        display: inline-flex;
        gap: 0.5rem;
        min-block-size: 44px;
      "
    >
      <input
        v-model="status"
        type="checkbox"
        true-value="complete"
        false-value="streaming"
      />
      Work is complete
    </label>
  </div>
</template>

<style scoped>
.reasoning-headless__root :deep(> [data-part='trigger']) {
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  min-block-size: 44px;
  padding: 0.25rem 0;
  text-align: start;
}

.reasoning-headless__root :deep(> [data-part='trigger'])::before {
  content: '+' / '';
  display: inline-block;
  inline-size: 1.25em;
}

.reasoning-headless__root[data-state='open']
  :deep(> [data-part='trigger'])::before {
  content: '−' / '';
}

.reasoning-headless__root :deep(> [data-part='content']) {
  padding-inline-start: 1.25em;
}
</style>
