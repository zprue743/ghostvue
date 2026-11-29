<script setup lang="ts">
import { ref } from 'vue'

import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/themes'

type Channel = 'email' | 'slack' | 'webhooks'

const channels = ref<Channel[]>(['email'])
</script>

<template>
  <div class="basic-group">
    <GhostCheckboxGroup v-model="channels" name="channels">
      <legend>Release updates</legend>
      <label class="basic-group__option">
        <GhostCheckbox value="email" />
        Email digest
      </label>
      <label class="basic-group__option">
        <GhostCheckbox value="slack" />
        Slack channel
      </label>
      <label class="basic-group__option">
        <GhostCheckbox value="webhooks" />
        Webhook events
      </label>
    </GhostCheckboxGroup>

    <p class="basic-group__summary">
      Selected: {{ channels.length ? channels.join(', ') : 'none' }}
    </p>
  </div>
</template>

<style scoped>
.basic-group {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

.basic-group__option {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  line-height: var(--ghost-type-line-snug);
}

.basic-group__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
