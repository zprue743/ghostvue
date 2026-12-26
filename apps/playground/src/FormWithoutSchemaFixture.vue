<script setup lang="ts">
/**
 * Test-only fixture for `/form-without-schema.html`: a `GhostForm` with only the
 * browser's rules and a server that rejects one address. A save lasts until a
 * spec calls `finishSave()` on the window.
 */
import { reactive, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  type GhostFormSubmitPayload,
} from '@ghostvue/vue'

interface Invitation {
  email: string
  note: string
}

const values = reactive<Invitation>({ email: '', note: '' })
const attempts = ref(0)
const invited = ref('')

function invite({
  output,
  waitUntil,
  setFieldErrors,
}: GhostFormSubmitPayload<Invitation, Invitation>): void {
  attempts.value += 1
  const { email } = output
  waitUntil(
    new Promise<void>((resolve) => {
      Object.assign(window, { finishSave: resolve })
    }).then(() => {
      if (email === 'taken@example.com') {
        setFieldErrors('email', ['This person is already a member.'])
      } else {
        invited.value = email
      }
    }),
  )
}

function onReset(): void {
  Object.assign(values, { email: '', note: '' })
}
</script>

<template>
  <h1>Invite someone</h1>
  <GhostForm
    v-slot="{ isSubmitting }"
    :values="values"
    @submit="invite"
    @reset="onReset"
  >
    <GhostField name="email" required>
      <GhostFieldLabel>Email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput v-bind="field" v-model="values.email" type="email" />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <GhostField name="note">
      <GhostFieldLabel>Note</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput v-bind="field" v-model="values.note" />
      </GhostFieldControl>
    </GhostField>
    <button type="submit">{{ isSubmitting ? 'Inviting' : 'Invite' }}</button>
    <button type="reset">Reset</button>
  </GhostForm>
  <p role="status">Attempts: {{ attempts }}. Invited: {{ invited }}</p>
</template>
