<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostLink,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostToolbar,
} from '@ghostvue/themes'

const plan = ref('team')
</script>

<template>
  <div class="billing">
    <div class="billing__cell">
      <code class="billing__selector">.billing :deep(.billing__plans)</code>
      <GhostRadioGroup
        v-model="plan"
        class="billing__plans"
        name="plan"
        orientation="horizontal"
        aria-label="Plan"
      >
        <label class="billing__option">
          <GhostRadioGroupItem value="starter" />
          Starter
        </label>
        <label class="billing__option">
          <GhostRadioGroupItem value="team" />
          Team
        </label>
      </GhostRadioGroup>
    </div>

    <div class="billing__cell">
      <code class="billing__selector">.billing :deep(.billing__actions)</code>
      <GhostToolbar class="billing__actions" label="Plan actions">
        <GhostButton size="sm" variant="outline">Cancel</GhostButton>
        <GhostButton size="sm">Save plan</GhostButton>
      </GhostToolbar>
    </div>

    <div class="billing__cell">
      <code class="billing__selector">.billing :deep(.billing__help)</code>
      <GhostLink class="billing__help" href="#compare-plans">
        Compare plans
      </GhostLink>
    </div>

    <div class="billing__cell">
      <code class="billing__selector">.billing__summary</code>
      <GhostCard class="billing__summary">
        {{ plan === 'team' ? 'Team' : 'Starter' }} plan, billed monthly
      </GhostCard>
    </div>
  </div>
</template>

<style scoped>
.billing {
  display: grid;
  gap: var(--ghost-space-gap-lg);
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
}

.billing__cell {
  align-content: start;
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.billing__selector {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
}

.billing__option {
  align-items: center;
  display: inline-flex;
  gap: var(--ghost-space-gap-xs);
}

/*
 * GhostRadioGroup, GhostToolbar and GhostLink put `class` on the inner
 * element, but Vue puts this block's scope attribute on the wrapper's
 * `display: contents` span. A plain `.billing__plans` rule never
 * matches. `:deep()` keeps the scope check on `.billing`, an element
 * this template renders, and matches the class anywhere beneath it.
 */
.billing :deep(.billing__plans) {
  gap: var(--ghost-space-gap-lg);
}

.billing :deep(.billing__actions) {
  justify-content: flex-end;
}

.billing :deep(.billing__help) {
  font-weight: var(--ghost-type-weight-semibold);
  justify-self: start;
}

/*
 * GhostCard puts `class` and the scope attribute on the same `<article>`,
 * so an ordinary scoped selector works.
 */
.billing__summary {
  border-inline-start: 0.25rem solid var(--ghost-border-primary);
}
</style>
