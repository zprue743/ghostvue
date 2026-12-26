<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostPasswordInput,
} from '@ghostvue/themes'

const password = ref('')
const repeated = ref('')
const attempted = ref(false)
const saved = ref(false)

const tooShort = computed(() => attempted.value && password.value.length < 12)
const different = computed(
  () => attempted.value && repeated.value !== password.value,
)

function save(): void {
  attempted.value = true
  saved.value = !tooShort.value && !different.value
}
</script>

<template>
  <form class="new-password" novalidate @submit.prevent="save">
    <GhostField :invalid="tooShort" required>
      <GhostFieldLabel>New password</GhostFieldLabel>
      <GhostFieldDescription>Use 12 characters or more.</GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          v-model="password"
          :messages="{ toggle: 'Show new password' }"
          name="new-password"
          autocomplete="new-password"
          block
        />
      </GhostFieldControl>
      <GhostFieldError v-if="tooShort">
        This password has {{ password.length }} characters. Add
        {{ 12 - password.length }} more.
      </GhostFieldError>
    </GhostField>
    <GhostField :invalid="different" required>
      <GhostFieldLabel>Repeat new password</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          v-model="repeated"
          :messages="{ toggle: 'Show repeated password' }"
          name="repeat-password"
          autocomplete="new-password"
          block
        />
      </GhostFieldControl>
      <GhostFieldError v-if="different">
        The two passwords are different.
      </GhostFieldError>
    </GhostField>
    <div class="new-password__actions">
      <GhostButton type="submit">Change password</GhostButton>
      <p class="new-password__message" role="status">
        {{ saved ? 'Password changed.' : '' }}
      </p>
    </div>
  </form>
</template>

<style scoped>
.new-password {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 22rem;
  min-inline-size: 0;
}

.new-password__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.new-password__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
