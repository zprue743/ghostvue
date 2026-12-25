<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostRadioCard,
  GhostRadioGroup,
} from '@ghostvue/themes'

/*
 * Frozen choice-card states for visual regression and forced-colors checks.
 * Hover and focus use data-visual-state on the card root; selected, disabled
 * and invalid use the real group and card props. The last block puts a live
 * group inside <fieldset disabled>, which disables the inputs without setting
 * either disabled prop.
 */
const modes = ['light', 'dark'] as const

const fieldsetRoute = ref('coast')
const fieldsetExtras = ref<string[]>(['ferry'])
</script>

<template>
  <section
    aria-labelledby="choice-card-heading"
    data-testid="choice-card-section"
  >
    <h2 id="choice-card-heading">Choice cards</h2>
    <p>
      <code>GhostRadioCard</code> and <code>GhostCheckboxCard</code> in every
      state. Hover and focus are frozen with <code>data-visual-state</code>.
    </p>

    <!-- Each fixed-width shot scrolls inside its own wrapper, so the gallery
    never widens the page on a narrow viewport. -->
    <div
      v-for="mode in modes"
      :key="mode"
      class="choice-card-scroll"
      role="region"
      :aria-labelledby="`choice-card-mode-${mode}`"
    >
      <div
        class="choice-card-mode ghost-theme"
        :data-ghost-mode="mode"
        :data-testid="`choice-card-shot-${mode}`"
      >
        <h3 :id="`choice-card-mode-${mode}`">{{ mode }}</h3>
        <div class="choice-card-grid">
          <GhostRadioGroup
            :name="`choice-card-states-${mode}`"
            default-value="selected"
            class="choice-card-states"
          >
            <legend>Shipping speed ({{ mode }})</legend>
            <GhostRadioCard value="rest">
              Ground
              <template #description>Five to seven days · Free</template>
            </GhostRadioCard>
            <GhostRadioCard value="hover" data-visual-state="hover">
              Two-day
              <template #description>Hover state · $9</template>
            </GhostRadioCard>
            <GhostRadioCard value="selected">
              Overnight
              <template #description>Selected · $24</template>
            </GhostRadioCard>
            <GhostRadioCard value="focus" data-visual-state="focus-visible">
              Same day
              <template #description>Focus state · $40</template>
            </GhostRadioCard>
            <GhostRadioCard value="disabled" disabled>
              Drone drop
              <template #description>Disabled · Not in your area</template>
            </GhostRadioCard>
          </GhostRadioGroup>

          <GhostRadioGroup
            :name="`choice-card-invalid-${mode}`"
            default-value="annual"
            invalid
            class="choice-card-states"
          >
            <legend>Billing plan, invalid group ({{ mode }})</legend>
            <GhostRadioCard value="monthly">
              Monthly
              <template #description>Card on file expired</template>
            </GhostRadioCard>
            <GhostRadioCard value="annual">
              Annual
              <template #description>Selected in an invalid group</template>
            </GhostRadioCard>
          </GhostRadioGroup>

          <GhostCheckboxGroup
            :name="`choice-card-checkbox-${mode}`"
            :default-value="['checked', 'locked']"
            class="choice-card-states"
          >
            <legend>Workspace add-ons ({{ mode }})</legend>
            <GhostCheckboxCard value="rest">
              Audit log
              <template #description>Unchecked · $4 a seat</template>
            </GhostCheckboxCard>
            <GhostCheckboxCard value="checked">
              Single sign-on
              <template #description>Checked · $6 a seat</template>
            </GhostCheckboxCard>
            <GhostCheckboxCard value="focus" data-visual-state="focus-visible">
              Data residency
              <template #description>Focus state · $8 a seat</template>
            </GhostCheckboxCard>
            <GhostCheckboxCard value="locked" disabled>
              Priority support
              <template #description>Checked and disabled · Included</template>
            </GhostCheckboxCard>
          </GhostCheckboxGroup>
        </div>
      </div>
    </div>

    <form class="ghost-theme" data-testid="choice-card-fieldset">
      <fieldset disabled data-testid="choice-card-fieldset-disabled">
        <legend>Trip, locked while the quote loads</legend>
        <GhostRadioGroup v-model="fieldsetRoute" name="route">
          <legend>Route</legend>
          <GhostRadioCard
            value="coast"
            data-testid="choice-card-fieldset-coast"
          >
            Coast road
            <template #description>Four hours</template>
          </GhostRadioCard>
          <GhostRadioCard
            value="mountain"
            data-testid="choice-card-fieldset-mountain"
          >
            Mountain pass
            <template #description>Three hours</template>
          </GhostRadioCard>
        </GhostRadioGroup>
        <GhostCheckboxGroup v-model="fieldsetExtras" name="trip-extras">
          <legend>Trip extras</legend>
          <GhostCheckboxCard
            value="ferry"
            data-testid="choice-card-fieldset-ferry"
          >
            Ferry crossing
          </GhostCheckboxCard>
          <GhostCheckboxCard
            value="tolls"
            data-testid="choice-card-fieldset-tolls"
          >
            Toll pass
          </GhostCheckboxCard>
        </GhostCheckboxGroup>
      </fieldset>
      <p data-testid="choice-card-fieldset-values">
        Route: {{ fieldsetRoute }}; extras: {{ fieldsetExtras.join(', ') }}
      </p>
    </form>
  </section>
</template>

<style scoped>
.choice-card-scroll {
  max-inline-size: 100%;
  overflow-x: auto;
}

.choice-card-mode {
  background: var(--ghost-surface-bg);
  /* The padding counts, or the scroll wrapper would cut off the shot. */
  box-sizing: border-box;
  color: var(--ghost-surface-fg);
  inline-size: 1200px;
  margin-block-end: 1rem;
  padding: 1rem;
}

.choice-card-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

/* The themed groups put `class` on their inner fieldset. */
.choice-card-mode :deep(.choice-card-states) {
  gap: 0.75rem;
}
</style>
