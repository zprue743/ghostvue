<script setup lang="ts">
import { reactive, ref } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  useGhostForm,
  type StandardSchemaV1,
} from '@ghostvue/vue'

interface InviteInput {
  email: string
}

interface InviteOutput {
  email: string
}

const inviteSchema: StandardSchemaV1<InviteInput, InviteOutput> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const data = raw as InviteInput
      const email = data.email.trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return {
          issues: [
            {
              message: 'Enter a valid teammate email address.',
              path: ['email'],
            },
          ],
        }
      }
      return { value: { email } }
    },
  },
}

const values = reactive<InviteInput>({ email: '' })
const invitedEmail = ref('')

const form = useGhostForm({
  schema: inviteSchema,
  values,
  onSubmit({ output }) {
    invitedEmail.value = output.email
  },
  onReset() {
    values.email = ''
    invitedEmail.value = ''
  },
})
</script>

<template>
  <form class="headless-form" v-bind="form.formProps.value">
    <GhostField name="email" required class="headless-form__field">
      <GhostFieldLabel class="headless-form__label">
        Teammate email
      </GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="values.email"
          type="email"
          name="email"
          class="headless-form__input"
        />
      </GhostFieldControl>
      <GhostFieldError class="headless-form__error" />
    </GhostField>

    <div class="headless-form__actions">
      <GhostButton type="submit" class="headless-form__button">
        Send invite
      </GhostButton>
      <p class="headless-form__status" role="status">
        {{ invitedEmail ? `Invited ${invitedEmail}` : '' }}
      </p>
    </div>
  </form>
</template>

<style scoped>
.headless-form {
  display: grid;
  gap: 0.75rem;
  max-inline-size: 24rem;
}

.headless-form__field {
  display: grid;
  gap: 0.35rem;
}

.headless-form__label {
  color: var(--ghost-text-default, CanvasText);
  font-size: 0.875rem;
  font-weight: 600;
}

.headless-form__input {
  background: var(--ghost-surface-default-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: 0.375rem;
  color: var(--ghost-text-default, CanvasText);
  padding: 0.5rem 0.75rem;
}

.headless-form__input[aria-invalid='true'] {
  border-color: var(--ghost-status-danger-border, Mark);
}

.headless-form__error {
  color: var(--ghost-status-danger-fg, CanvasText);
  font-size: 0.875rem;
}

.headless-form__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.headless-form__button {
  background: var(--ghost-action-primary-bg, ButtonFace);
  border: 1px solid var(--ghost-border-default, ButtonBorder);
  border-radius: 0.375rem;
  color: var(--ghost-action-primary-fg, ButtonText);
  cursor: pointer;
  padding: 0.5rem 0.9rem;
}

.headless-form__status {
  color: var(--ghost-text-muted, CanvasText);
  font-size: 0.875rem;
  margin: 0;
}
</style>
