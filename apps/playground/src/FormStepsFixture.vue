<script setup lang="ts">
/**
 * Test-only fixture for `/form-steps.html`: a `GhostForm` with an async schema
 * whose Next button checks one step with `validateFields`, so browser specs can
 * check focus, ARIA state and answers that an edit, a second press or a reset
 * overtakes.
 */
import { reactive, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
  type GhostFormValidateFieldsResult,
  type StandardSchemaV1,
} from '@ghostvue/vue'

interface Account {
  email: string
  plan: string
  name: string
}

const initial = (): Account => ({
  email: 'ada@example.com',
  plan: '',
  name: '',
})
const values = reactive<Account>(initial())
const answer = ref('')
const moves = ref(0)
const passes = ref(0)

// Async, like a schema that asks a server: every pass takes a moment, so an
// edit or a second press can overtake it.
const schema: StandardSchemaV1<Account> = {
  '~standard': {
    version: 1,
    vendor: 'fixture',
    async validate(raw) {
      passes.value += 1
      const data = { ...(raw as Account) }
      await new Promise((resolve) => setTimeout(resolve, 300))
      const issues: StandardSchemaV1.Issue[] = []
      if (!data.email.includes('@')) {
        issues.push({ message: 'Enter an email.', path: ['email'] })
      }
      if (!data.plan) issues.push({ message: 'Choose a plan.', path: ['plan'] })
      if (!data.name.trim()) {
        issues.push({ message: 'Enter a name.', path: ['name'] })
      }
      return issues.length > 0 ? { issues } : { value: data }
    },
  },
}

async function next(
  validateFields: (
    paths: readonly ('plan' | 'name')[],
    options: { focusInvalid: boolean },
  ) => Promise<GhostFormValidateFieldsResult>,
): Promise<void> {
  const { status } = await validateFields(['plan', 'name'], {
    focusInvalid: true,
  })
  answer.value = status
  if (status === 'valid') moves.value += 1
}

function handleReset(): void {
  Object.assign(values, initial())
}
</script>

<template>
  <h1>Form steps fixture</h1>
  <GhostForm
    v-slot="{ setFieldErrors, validateFields }"
    aria-label="Account"
    :schema="schema"
    :values="values"
    @reset="handleReset"
  >
    <GhostField name="email">
      <GhostFieldLabel>Email</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostInput v-bind="field" v-model="values.email" data-testid="email" />
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>
    <button
      type="button"
      data-testid="reject"
      @click="setFieldErrors('email', ['Email is taken.'])"
    >
      Reject email
    </button>

    <fieldset>
      <legend>Plan step</legend>
      <GhostField name="plan">
        <GhostFieldLabel id="plan-label">Plan</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostRadioGroup
            v-bind="field"
            v-model="values.plan"
            aria-labelledby="plan-label"
            data-testid="plan"
          >
            <label>
              <GhostRadioGroupItem value="starter" data-testid="starter" />
              Starter
            </label>
            <label>
              <GhostRadioGroupItem value="pro" data-testid="pro" />
              Pro
            </label>
          </GhostRadioGroup>
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
      <GhostField name="name">
        <GhostFieldLabel>Name</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput v-bind="field" v-model="values.name" data-testid="name" />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
    </fieldset>

    <button type="button" data-testid="next" @click="next(validateFields)">
      Next
    </button>
    <button type="reset" data-testid="reset">Reset</button>
    <p role="status" data-testid="answer">{{ answer }}</p>
    <p data-testid="moves">Moves: {{ moves }}</p>
    <p data-testid="passes">Passes: {{ passes }}</p>
  </GhostForm>
</template>
