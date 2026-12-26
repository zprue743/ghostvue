<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostField,
  GhostInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
} from '@ghostvue/themes'

const email = ref('ada@analytical-engines')
const channel = ref('email')

const emailError = computed(() =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)
    ? undefined
    : 'Enter an address like team@company.com.',
)
</script>

<template>
  <div class="alerts">
    <GhostField
      v-slot="{ control }"
      label="Alert email"
      description="We write only when a deploy fails."
      :error="emailError"
      required
    >
      <GhostInput v-bind="control" v-model="email" type="email" name="email" />
    </GhostField>

    <!-- A <label> cannot name a group, so the group points at the label. -->
    <GhostField v-slot="{ control, labelId }" label="Send alerts by">
      <GhostRadioGroup
        v-bind="control"
        v-model="channel"
        :aria-labelledby="labelId"
        name="channel"
      >
        <label class="alerts__option">
          <GhostRadioGroupItem value="email" />
          Email
        </label>
        <label class="alerts__option">
          <GhostRadioGroupItem value="sms" />
          Text message
        </label>
      </GhostRadioGroup>
    </GhostField>
  </div>
</template>

<style scoped>
.alerts {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 24rem;
}

.alerts__option {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}
</style>
