<script setup lang="ts">
import { useId } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
  GhostProgress,
  GhostSwitch,
} from '@ghostvue/themes'

/*
 * One small, fixed "screen" of themed components. It sets no theme or mode
 * itself: the caller wraps it in a `.ghost-theme` host with
 * `data-ghost-theme` / `data-ghost-mode`, so the same markup can sit next to
 * itself under every flagship (Theming pages, and the landing comparison
 * when it adopts this). Keep the content stable: docs visual baselines
 * capture it.
 */
const ids = {
  publish: useId(),
  welcome: useId(),
}
</script>

<template>
  <div class="theme-specimen">
    <div class="theme-specimen__header">
      <p class="theme-specimen__title">Invite a teammate</p>
      <GhostBadge tone="accent">Admin</GhostBadge>
    </div>

    <GhostField>
      <GhostFieldLabel>Email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          type="email"
          default-value="sam@example.com"
          autocomplete="off"
        />
      </GhostFieldControl>
    </GhostField>

    <div class="theme-specimen__option">
      <label :for="ids.publish">Can publish</label>
      <GhostSwitch :id="ids.publish" size="sm" default-value />
    </div>
    <label class="theme-specimen__option theme-specimen__option--start">
      <GhostCheckbox :id="ids.welcome" size="sm" default-value />
      Send a welcome email
    </label>

    <GhostProgress label="Seats used" size="sm" :value="60" />

    <div class="theme-specimen__actions">
      <GhostButton variant="ghost" tone="neutral" size="sm">Cancel</GhostButton>
      <GhostButton size="sm">Send invite</GhostButton>
    </div>
  </div>
</template>

<style>
.theme-specimen {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.theme-specimen__header {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
}

.theme-specimen__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.theme-specimen__option {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
}

.theme-specimen__option--start {
  cursor: pointer;
  justify-content: flex-start;
}

.theme-specimen__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
  justify-content: flex-end;
}
</style>
