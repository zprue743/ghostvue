<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

const timeout = ref('30')
const submitted = ref('')
// One ID per instance, so sibling copies reference their own unit.
const unitId = `${useId()}-unit`

const invalid = computed(() => {
  const seconds = Number(timeout.value)
  return !/^\d+$/.test(timeout.value) || seconds < 1 || seconds > 120
})

/*
 * GhostFieldControl passes its own aria-describedby without merging caller
 * IDs, so join them here. The unit comes first so it qualifies the value
 * before the hint is read.
 */
function describedBy(fieldIds: string | undefined): string {
  return [unitId, fieldIds].filter(Boolean).join(' ')
}

function save(event: SubmitEvent): void {
  if (invalid.value || !(event.currentTarget instanceof HTMLFormElement)) return
  submitted.value = Array.from(
    new FormData(event.currentTarget),
    ([name, value]) =>
      `${name}=${typeof value === 'string' ? value : value.name}`,
  ).join(', ')
}
</script>

<template>
  <form class="webhook-timeout" novalidate @submit.prevent="save">
    <GhostField :invalid>
      <GhostFieldLabel>Request timeout</GhostFieldLabel>
      <GhostFieldDescription>Between 1 and 120.</GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <span class="webhook-timeout__group">
          <GhostInput
            v-bind="field"
            v-model="timeout"
            :aria-describedby="describedBy(field['aria-describedby'])"
            name="timeoutSeconds"
            inputmode="numeric"
            autocomplete="off"
            block
          />
          <span :id="unitId" class="webhook-timeout__unit">seconds</span>
        </span>
      </GhostFieldControl>
      <GhostFieldError v-if="invalid">
        Enter a whole number from 1 to 120.
      </GhostFieldError>
    </GhostField>
    <div class="webhook-timeout__actions">
      <GhostButton type="submit">Save timeout</GhostButton>
      <output aria-label="Submitted entries" class="webhook-timeout__result">
        {{ submitted }}
      </output>
    </div>
  </form>
</template>

<style scoped>
.webhook-timeout {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

/*
 * Grid tracks size the direct child without selecting the themed input's
 * scope span. The input keeps at least half the width; a long unit wraps in
 * its own track.
 */
.webhook-timeout__group {
  align-items: center;
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(50%, 1fr) minmax(0, auto);
}

.webhook-timeout__unit,
.webhook-timeout__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  overflow-wrap: anywhere;
}

.webhook-timeout__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}
</style>
