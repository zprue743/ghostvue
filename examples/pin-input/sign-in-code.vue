<script setup lang="ts">
import { reactive, ref, useTemplateRef } from 'vue'

import {
  GhostForm,
  type GhostFormExposed,
  type StandardSchemaV1,
} from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostPinInput,
} from '@ghostvue/themes'

interface CodeValues {
  code: string
}

const schema: StandardSchemaV1<CodeValues> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const value = raw as CodeValues
      return value.code.length === 6
        ? { value }
        : { issues: [{ message: 'Enter all 6 digits.', path: ['code'] }] }
    },
  },
}

const values = reactive<CodeValues>({ code: '' })
const message = ref('')
const form = useTemplateRef<GhostFormExposed>('form')

function signIn(): void {
  message.value = 'Signed in.'
}

// The code is already in `values` when `complete` fires.
function sendForm(): void {
  void form.value?.submit()
}
</script>

<template>
  <GhostForm ref="form" class="sign-in-code" :values :schema @submit="signIn">
    <GhostField name="code" required>
      <GhostFieldLabel>Sign-in code</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostPinInput
          v-bind="field"
          v-model="values.code"
          name="code"
          @complete="sendForm"
        />
      </GhostFieldControl>
      <GhostFieldDescription>
        Enter the 6-digit code from your email. The form is sent when the code
        is full.
      </GhostFieldDescription>
      <GhostFieldError />
    </GhostField>
    <div class="sign-in-code__actions">
      <GhostButton type="submit">Sign in</GhostButton>
      <p class="sign-in-code__message" role="status">{{ message }}</p>
    </div>
  </GhostForm>
</template>

<style scoped>
.sign-in-code {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.sign-in-code__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.sign-in-code__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
