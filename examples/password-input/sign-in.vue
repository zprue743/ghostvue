<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
  GhostPasswordInput,
} from '@ghostvue/themes'

const email = ref('')
const password = ref('')
const message = ref('')

function signIn(): void {
  message.value = `Signing in as ${email.value}`
}
</script>

<template>
  <form class="sign-in" @submit.prevent="signIn">
    <GhostField required>
      <GhostFieldLabel>Work email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="email"
          type="email"
          name="email"
          autocomplete="username"
          block
        />
      </GhostFieldControl>
    </GhostField>
    <GhostField required>
      <GhostFieldLabel>Password</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPasswordInput
          v-bind="field"
          v-model="password"
          name="password"
          autocomplete="current-password"
          block
        />
      </GhostFieldControl>
    </GhostField>
    <div class="sign-in__actions">
      <GhostButton type="submit">Sign in</GhostButton>
      <p class="sign-in__message" role="status">{{ message }}</p>
    </div>
  </form>
</template>

<style scoped>
.sign-in {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 22rem;
  min-inline-size: 0;
}

.sign-in__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.sign-in__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
