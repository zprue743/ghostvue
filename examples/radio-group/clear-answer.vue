<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostRadioGroup,
  GhostRadioGroupItem,
} from '@ghostvue/themes'

const answers = [
  { value: 'yes', label: 'Yes' },
  { value: 'partly', label: 'Partly' },
  { value: 'no', label: 'No' },
]

const answer = ref<string | undefined>('partly')
const status = ref('')

function clearAnswer(): void {
  // `undefined` means that nothing is chosen.
  answer.value = undefined
  status.value = 'Answer cleared.'
}
</script>

<template>
  <div class="question">
    <GhostRadioGroup
      v-model="answer"
      name="setup-guide"
      aria-labelledby="setup-guide-question"
      @update:model-value="status = ''"
    >
      <p id="setup-guide-question" class="question__title">
        Did the setup guide help? (optional)
      </p>
      <label v-for="{ value, label } in answers" :key="value">
        <GhostRadioGroupItem :value />
        {{ label }}
      </label>
    </GhostRadioGroup>
    <!-- Stays when there is no answer, so it does not take focus with it. -->
    <GhostButton
      class="question__clear"
      variant="outline"
      tone="neutral"
      @click="clearAnswer"
    >
      Clear answer
    </GhostButton>
    <p class="question__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.question {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
}

.question label {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.question__title {
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}

.question__clear {
  justify-self: start;
}

.question__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
}
</style>
