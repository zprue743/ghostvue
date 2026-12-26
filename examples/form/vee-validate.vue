<script setup lang="ts">
import { useForm } from 'vee-validate'
import { nextTick, ref, useTemplateRef, watch } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostInput,
  GhostNumberInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

interface Invitation {
  email: string
  role: string | undefined
  spendingLimit: number | null
}

/** Stands in for the server, which rejects a person who is already a member. */
async function sendInvitation(values: Invitation): Promise<string | undefined> {
  await new Promise((resolve) => setTimeout(resolve, 80))
  return values.email === 'taken@example.com'
    ? 'This person is already a member.'
    : undefined
}

const form = useTemplateRef<HTMLFormElement>('form')
const status = ref('')

const {
  defineField,
  errors,
  handleSubmit,
  isSubmitting,
  resetForm,
  submitCount,
} = useForm<Invitation>({
  initialValues: { email: '', role: undefined, spendingLimit: 50 },
  // Your own Zod, Valibot or Yup schema goes here in the same way.
  validationSchema: {
    email: (value: string) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ||
      'Enter an address like name@example.com.',
    role: (value?: string) => Boolean(value) || 'Choose a role.',
    spendingLimit: (value: number | null) =>
      (value !== null && value <= 500) || 'Enter an amount up to $500.',
  },
})

// Say nothing while someone fills in the form for the first time. After a
// submit, each edit checks its field again.
const afterSubmit = () => ({
  validateOnModelUpdate: submitCount.value > 0,
})
const [email] = defineField('email', afterSubmit)
const [role] = defineField('role', afterSubmit)
const [spendingLimit] = defineField('spendingLimit', afterSubmit)

// The server's answer stays apart from `errors`: VeeValidate replaces those
// whenever any field is checked. It goes away with the address it is about.
const emailServerError = ref('')
watch(email, () => {
  emailServerError.value = ''
})

async function focusFirstInvalid(): Promise<void> {
  await nextTick()
  form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

const save = handleSubmit(
  async (values) => {
    emailServerError.value = ''
    status.value = ''
    const rejection = await sendInvitation(values)
    if (rejection) {
      // The fields stay editable during a save, so the answer may be about an
      // address that is no longer there.
      if (values.email !== email.value) return
      emailServerError.value = rejection
      await focusFirstInvalid()
      return
    }
    status.value = `Invited ${values.email} as ${values.role ?? ''}.`
  },
  () => void focusFirstInvalid(),
)

function submit(): void {
  // Enter in a text field submits again even while the button is loading.
  if (!isSubmitting.value) void save()
}

function reset(): void {
  resetForm()
  emailServerError.value = ''
  status.value = ''
}
</script>

<template>
  <form
    ref="form"
    class="vee-validate-form"
    aria-labelledby="vee-validate-form-title"
    novalidate
    @submit.prevent="submit"
  >
    <GhostCard>
      <template #header>
        <h2 id="vee-validate-form-title" class="vee-validate-form__title">
          Invite a teammate
        </h2>
      </template>

      <div class="vee-validate-form__fields">
        <GhostField
          v-slot="{ control }"
          label="Email"
          description="Try taken@example.com for an answer from the server."
          :error="errors.email || emailServerError"
          required
        >
          <GhostInput
            v-bind="control"
            v-model="email"
            type="email"
            name="email"
            autocomplete="off"
            block
          />
        </GhostField>

        <GhostField
          v-slot="{ control }"
          label="Role"
          :error="errors.role"
          required
        >
          <GhostSelect v-model="role" name="role" placeholder="Choose a role">
            <GhostSelectTrigger v-bind="control">
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostSelectContent>
              <GhostSelectOption value="Editor">Editor</GhostSelectOption>
              <GhostSelectOption value="Viewer">Viewer</GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
        </GhostField>

        <GhostField
          v-slot="{ control }"
          label="Monthly spending limit"
          :error="errors.spendingLimit"
          required
        >
          <GhostNumberInput
            v-bind="control"
            v-model="spendingLimit"
            name="spendingLimit"
            :min="0"
            :format-options="{ style: 'currency', currency: 'USD' }"
          />
        </GhostField>
      </div>

      <template #footer>
        <div class="vee-validate-form__actions">
          <p class="vee-validate-form__status" role="status">{{ status }}</p>
          <GhostButton
            type="button"
            variant="ghost"
            tone="neutral"
            :disabled="isSubmitting"
            @click="reset"
          >
            Reset
          </GhostButton>
          <GhostButton type="submit" :loading="isSubmitting"
            >Invite</GhostButton
          >
        </div>
      </template>
    </GhostCard>
  </form>
</template>

<style scoped>
.vee-validate-form {
  max-inline-size: 30rem;
}

.vee-validate-form__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.vee-validate-form__fields {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.vee-validate-form__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

.vee-validate-form__status {
  color: var(--ghost-text-muted);
  flex: 1 1 auto;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
