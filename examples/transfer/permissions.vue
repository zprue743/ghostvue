<script setup lang="ts">
import { ref } from 'vue'

import { GhostTransfer } from '@ghostvue/themes'

const permissions = [
  { value: 'view', label: 'View reports', disabled: true },
  { value: 'comment', label: 'Comment' },
  { value: 'edit', label: 'Edit reports' },
  { value: 'publish', label: 'Publish reports' },
  { value: 'invite', label: 'Invite people' },
  { value: 'billing', label: 'Manage billing' },
]
const granted = ref(['view', 'comment'])
</script>

<template>
  <div class="permissions">
    <p>
      <strong id="permissions-heading">Permissions for editors</strong>
      <span id="permissions-hint">Everyone can view reports.</span>
    </p>
    <GhostTransfer
      v-model="granted"
      :items="permissions"
      source-label="Available permissions"
      target-label="Granted permissions"
      aria-labelledby="permissions-heading"
      aria-describedby="permissions-hint"
    />
  </div>
</template>

<style scoped>
.permissions {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

.permissions p {
  display: grid;
  margin: 0;
}
</style>
