<script setup lang="ts">
import { ref } from 'vue'

import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/vue'

type Feature = 'audit' | 'sso' | 'scim'

const features = ref<Feature[]>(['audit'])
</script>

<template>
  <div class="headless-group-demo">
    <GhostCheckboxGroup v-model="features" name="features">
      <legend>Workspace security</legend>
      <label class="headless-group-demo__option">
        <GhostCheckbox value="audit" />
        Audit log stream
      </label>
      <label class="headless-group-demo__option">
        <GhostCheckbox value="sso" />
        SAML single sign-on
      </label>
      <label class="headless-group-demo__option">
        <GhostCheckbox value="scim" disabled />
        SCIM provisioning (enterprise)
      </label>
    </GhostCheckboxGroup>

    <p class="headless-group-demo__status">
      Model: {{ JSON.stringify(features) }}
    </p>
  </div>
</template>

<style scoped>
.headless-group-demo {
  color: var(--ghost-text-default, CanvasText);
  display: grid;
  gap: 0.75rem;
}

.headless-group-demo :deep(.ghost-checkbox-group) {
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 0.375rem;
  display: grid;
  gap: 0.5rem;
  margin: 0;
  min-inline-size: 0;
  padding: 0.75rem 1rem;
}

.headless-group-demo :deep(.ghost-checkbox-group > legend) {
  font-weight: 600;
  padding-inline: 0.25rem;
}

.headless-group-demo__option {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
}

.headless-group-demo__status {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
  margin: 0;
}
</style>
