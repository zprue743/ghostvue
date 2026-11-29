<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostRadioGroup,
  GhostRadioGroupItem,
} from '@ghostvue/themes'

const submitted = ref('')

function save(event: SubmitEvent): void {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  submitted.value = [...new FormData(form)]
    .map(
      ([name, value]) =>
        `${name}=${typeof value === 'string' ? value : value.name}`,
    )
    .join(', ')
}
</script>

<template>
  <!--
    A single radio question is already a group: GhostRadioGroup renders a
    native fieldset, so its legend goes first in the default slot. Wrapping it
    in another fieldset would name the same question twice.
  -->
  <form class="cadence-form" @submit.prevent="save">
    <GhostRadioGroup
      name="cadence"
      default-value="annual"
      orientation="horizontal"
      class="cadence"
    >
      <legend class="cadence__legend">Billing cadence</legend>
      <label class="cadence__option">
        <GhostRadioGroupItem value="monthly" />
        Monthly
      </label>
      <label class="cadence__option">
        <GhostRadioGroupItem value="annual" />
        Annual
      </label>
    </GhostRadioGroup>

    <div class="cadence-form__actions">
      <GhostButton type="submit">Save cadence</GhostButton>
      <p class="cadence-form__status" role="status">
        {{ submitted ? `Submitted ${submitted}.` : 'Not submitted yet.' }}
      </p>
    </div>
  </form>
</template>

<style scoped>
.cadence-form {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 32rem;
}

.cadence {
  margin: 0;
  min-inline-size: 0;
}

.cadence__legend {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  margin-block-end: var(--ghost-space-stack-sm);
  padding: 0;
}

.cadence__option {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}

.cadence-form__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.cadence-form__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
