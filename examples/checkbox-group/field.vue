<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/themes'

type Scope = 'read' | 'write' | 'admin'

const scopes = ref<Scope[]>([])
const isInvalid = computed(() => scopes.value.length === 0)
</script>

<template>
  <div class="scope-field">
    <GhostCheckboxGroup
      v-model="scopes"
      name="scopes"
      :invalid="isInvalid"
      :aria-describedby="isInvalid ? 'scope-error' : 'scope-hint'"
    >
      <legend>API token scopes</legend>
      <p id="scope-hint" class="scope-field__hint">
        Select at least one permission for this token.
      </p>
      <label class="scope-field__option">
        <GhostCheckbox value="read" />
        Read deployments
      </label>
      <label class="scope-field__option">
        <GhostCheckbox value="write" />
        Trigger builds
      </label>
      <label class="scope-field__option">
        <GhostCheckbox value="admin" />
        Manage billing
      </label>
    </GhostCheckboxGroup>

    <p v-if="isInvalid" id="scope-error" class="scope-field__error">
      Choose at least one token scope before generating a key.
    </p>
  </div>
</template>

<style scoped>
.scope-field {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.scope-field__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.scope-field__option {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  line-height: var(--ghost-type-line-snug);
}

.scope-field__error {
  color: var(--ghost-status-danger-fg);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
