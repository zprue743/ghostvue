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
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInlineAlert,
  GhostInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

interface PlaygroundFormInput {
  plan: string
  region: string
  displayName: string
  seatLimit: string
}

interface PlaygroundFormOutput {
  plan: string
  region: string
  displayName: string
  seatLimit: number
}

const formSchema: StandardSchemaV1<PlaygroundFormInput, PlaygroundFormOutput> =
  {
    '~standard': {
      version: 1,
      vendor: 'playground',
      validate(raw) {
        const data = raw as PlaygroundFormInput
        const issues: StandardSchemaV1.Issue[] = []
        if (!data.plan) {
          issues.push({ message: 'Select a billing plan.', path: ['plan'] })
        }
        if (!data.region) {
          issues.push({
            message: 'Select a primary region.',
            path: ['region'],
          })
        }
        const displayName = data.displayName.trim()
        if (!displayName) {
          issues.push({
            message: 'Enter a workspace name.',
            path: ['displayName'],
          })
        }
        const seatLimit = Number(data.seatLimit.trim())
        if (!Number.isInteger(seatLimit) || seatLimit < 1) {
          issues.push({
            message: 'Enter at least 1 seat.',
            path: ['seatLimit'],
          })
        }
        if (seatLimit > 100 && data.plan === 'starter') {
          issues.push({
            message:
              'Starter workspaces support up to 100 seats; upgrade to Pro.',
          })
        }
        if (issues.length > 0) {
          return { issues }
        }
        return {
          value: {
            plan: data.plan,
            region: data.region,
            displayName,
            seatLimit,
          },
        }
      },
    },
  }

const initial = (): PlaygroundFormInput => ({
  plan: '',
  region: 'us-east',
  displayName: '',
  seatLimit: '10',
})

const values = reactive<PlaygroundFormInput>(initial())
const submittedPayload = ref('')

function handleSubmit({
  output,
}: GhostFormSubmitPayload<PlaygroundFormOutput, PlaygroundFormInput>): void {
  submittedPayload.value = JSON.stringify(output)
}

function handleReset(): void {
  Object.assign(values, initial())
  submittedPayload.value = ''
}
</script>

<template>
  <section
    aria-labelledby="ghost-form-heading"
    class="ghost-theme"
    data-ghost-mode="light"
    data-testid="form-reference"
  >
    <h2 id="ghost-form-heading">GhostForm</h2>
    <GhostForm
      v-slot="{ formErrors, isSubmitting }"
      class="playground-schema-form"
      :schema="formSchema"
      :values="values"
      @submit="handleSubmit"
      @reset="handleReset"
    >
      <GhostInlineAlert
        v-if="formErrors.length > 0"
        announce="alert"
        tone="danger"
        data-testid="form-reference-alert"
      >
        <template #title>Form validation failed</template>
        <template #message>{{ formErrors[0] }}</template>
      </GhostInlineAlert>

      <GhostField name="plan" required>
        <GhostFieldLabel id="form-plan-label">Billing plan</GhostFieldLabel>
        <GhostFieldDescription>
          Choose Starter or Pro billing.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostRadioGroup
            v-bind="field"
            v-model="values.plan"
            aria-labelledby="form-plan-label"
            data-testid="form-plan-group"
          >
            <label>
              <GhostRadioGroupItem
                value="starter"
                data-testid="form-plan-starter"
              />
              Starter
            </label>
            <label>
              <GhostRadioGroupItem value="pro" data-testid="form-plan-pro" />
              Pro
            </label>
          </GhostRadioGroup>
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>

      <GhostField name="region" required>
        <GhostFieldLabel>Region</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostSelect v-model="values.region" placeholder="Choose region">
            <GhostSelectTrigger
              v-bind="field"
              data-testid="form-region-trigger"
            >
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostSelectContent>
              <GhostSelectOption value="us-east">US East</GhostSelectOption>
              <GhostSelectOption value="eu-west">EU West</GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>

      <GhostField name="displayName" required>
        <GhostFieldLabel>Workspace name</GhostFieldLabel>
        <GhostFieldDescription>
          Displayed in audit logs and billing receipts.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="values.displayName"
            name="displayName"
            data-testid="form-name-input"
          />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>

      <GhostField name="seatLimit" required>
        <GhostFieldLabel>Seat limit</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="values.seatLimit"
            name="seatLimit"
            inputmode="numeric"
            data-testid="form-seats-input"
          />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>

      <div class="playground-schema-form__actions">
        <GhostButton
          type="reset"
          variant="ghost"
          tone="neutral"
          data-testid="form-reset-btn"
        >
          Reset
        </GhostButton>
        <GhostButton
          type="submit"
          :loading="isSubmitting"
          data-testid="form-submit-btn"
        >
          Save workspace
        </GhostButton>
      </div>

      <p role="status" data-testid="form-reference-output">
        {{ submittedPayload }}
      </p>
    </GhostForm>
  </section>
</template>

<style scoped>
.playground-schema-form {
  display: grid;
  gap: 1rem;
  max-inline-size: 28rem;
}

.playground-schema-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
