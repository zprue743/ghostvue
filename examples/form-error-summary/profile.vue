<script setup lang="ts">
import { reactive, ref } from 'vue'

import { GhostForm, type StandardSchemaV1 } from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFormErrorSummary,
  GhostInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
} from '@ghostvue/themes'

interface Profile {
  name: string
  email: string
  contact: string
}

const schema: StandardSchemaV1<Profile> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const value = raw as Profile
      const issues: StandardSchemaV1.Issue[] = []
      if (!value.name) {
        issues.push({ message: 'Enter your name.', path: ['name'] })
      }
      if (!value.email.includes('@')) {
        issues.push({
          message: 'Enter an email address, such as sam@example.com.',
          path: ['email'],
        })
      }
      if (!value.contact) {
        issues.push({
          message: 'Choose how we contact you.',
          path: ['contact'],
        })
      }
      return issues.length > 0 ? { issues } : { value }
    },
  },
}

const values = reactive<Profile>({ name: '', email: 'sam', contact: '' })
// Without JavaScript the server checks the form and sends it back with these.
const initialIssues: StandardSchemaV1.Issue[] = [
  { message: 'Enter your name.', path: ['name'] },
  {
    message: 'Enter an email address, such as sam@example.com.',
    path: ['email'],
  },
  { message: 'Choose how we contact you.', path: ['contact'] },
]
const message = ref('')
</script>

<template>
  <GhostForm
    class="profile"
    :values
    :schema
    :initial-issues
    @submit="message = 'Profile saved.'"
    @invalid="message = ''"
  >
    <GhostFormErrorSummary />
    <GhostField name="name">
      <GhostFieldLabel>Name</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="values.name"
          name="name"
          autocomplete="name"
          block
        />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostField name="email">
      <GhostFieldLabel>Email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="values.email"
          type="email"
          name="email"
          autocomplete="email"
          block
        />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostField name="contact">
      <GhostFieldLabel id="profile-contact-label"
        >Contact me by</GhostFieldLabel
      >
      <GhostFieldControl v-slot="field">
        <GhostRadioGroup
          v-bind="field"
          v-model="values.contact"
          name="contact"
          aria-labelledby="profile-contact-label"
        >
          <label class="profile__choice">
            <GhostRadioGroupItem value="email" />
            Email
          </label>
          <label class="profile__choice">
            <GhostRadioGroupItem value="phone" />
            Phone
          </label>
        </GhostRadioGroup>
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <div class="profile__actions">
      <GhostButton type="submit">Save profile</GhostButton>
      <p class="profile__message" role="status">{{ message }}</p>
    </div>
  </GhostForm>
</template>

<style scoped>
.profile {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.profile__choice {
  align-items: center;
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}

.profile__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.profile__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
