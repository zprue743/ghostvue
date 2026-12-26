<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostInputGroup,
  GhostInputGroupText,
} from '@ghostvue/themes'

const LIMIT = 80
const NEAR = 10

const summary = ref('Checkout is slow for some customers in us-east.')
const saved = ref('')

// Counts an emoji as one character, where `length` would say two.
const used = computed(() => Array.from(summary.value).length)
const tooLong = computed(() => used.value > LIMIT)

/*
 * The text stays the same from key to key, so a screen reader says it once
 * when the reader comes near the limit. Past the limit the error speaks.
 */
const announcement = computed(() =>
  !tooLong.value && LIMIT - used.value <= NEAR
    ? `${String(NEAR)} or fewer characters left.`
    : '',
)

function save(): void {
  if (tooLong.value) return
  saved.value = `Posted: ${summary.value}`
}
</script>

<template>
  <form class="incident-summary" novalidate @submit.prevent="save">
    <GhostField :invalid="tooLong">
      <GhostFieldLabel>Incident summary</GhostFieldLabel>
      <GhostFieldDescription>
        Shown at the top of the status page.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostInputGroup v-slot="control" v-bind="field" block>
          <GhostInput
            v-bind="control"
            v-model="summary"
            name="summary"
            autocomplete="off"
          />
          <GhostInputGroupText class="incident-summary__count">
            {{ used }} of {{ LIMIT }}
          </GhostInputGroupText>
        </GhostInputGroup>
      </GhostFieldControl>
      <GhostFieldError v-if="tooLong">
        Shorten the summary to {{ LIMIT }} characters.
      </GhostFieldError>
    </GhostField>
    <GhostVisuallyHidden role="status">{{ announcement }}</GhostVisuallyHidden>
    <div class="incident-summary__actions">
      <GhostButton type="submit">Post summary</GhostButton>
      <output aria-label="Result" class="incident-summary__result">
        {{ saved }}
      </output>
    </div>
  </form>
</template>

<style scoped>
.incident-summary {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 32rem;
  min-inline-size: 0;
}

/* Digits of one width keep the text from moving while the count changes. */
.incident-summary__count {
  font-variant-numeric: tabular-nums;
}

.incident-summary__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.incident-summary__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  overflow-wrap: anywhere;
}
</style>
