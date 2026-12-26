<script setup lang="ts">
import { reactive, ref } from 'vue'

import {
  GhostForm,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFormErrorSummary,
  GhostInput,
} from '@ghostvue/themes'

interface Workspace {
  address: string
}

const schema: StandardSchemaV1<Workspace> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const value = raw as Workspace
      return value.address
        ? { value }
        : { issues: [{ message: 'Enter an address.', path: ['address'] }] }
    },
  },
}

const values = reactive<Workspace>({ address: 'acme' })
const message = ref('')

/** Stands in for your server: "acme" is taken, and "offline" fails. */
async function createWorkspace(address: string) {
  await new Promise((resolve) => setTimeout(resolve, 400))
  if (address === 'offline') return { form: 'The service is not available.' }
  if (address === 'acme') return { address: 'This address is taken.' }
  return {}
}

function save({
  output,
  waitUntil,
  setFieldErrors,
  setFormErrors,
}: GhostFormSubmitPayload<Workspace, Workspace>) {
  message.value = 'Creating the workspace…'
  waitUntil(
    createWorkspace(output.address).then((problem) => {
      if (problem.form) setFormErrors([problem.form])
      if (problem.address) setFieldErrors('address', [problem.address])
      message.value =
        problem.form || problem.address ? '' : 'Workspace created.'
    }),
  )
}
</script>

<template>
  <GhostForm
    class="workspace"
    :values
    :schema
    @submit="save"
    @invalid="message = ''"
  >
    <GhostFormErrorSummary />
    <GhostField name="address">
      <GhostFieldLabel>Workspace address</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput
          v-bind="field"
          v-model="values.address"
          name="address"
          autocomplete="off"
          block
        />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <div class="workspace__actions">
      <GhostButton type="submit">Create workspace</GhostButton>
      <p class="workspace__message" role="status">{{ message }}</p>
    </div>
  </GhostForm>
</template>

<style scoped>
.workspace {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 24rem;
  min-inline-size: 0;
}

.workspace__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.workspace__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
