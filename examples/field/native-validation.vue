<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

/*
 * Native constraint validation, no schema and no GhostForm: `required` and
 * `type="email"` on the inputs are the only rules. The form sets `novalidate`
 * so the browser does not show its own bubbles; the Constraint Validation API
 * (`element.validity`) still reports every failure, and this example turns it
 * into each field's `invalid` prop and error text.
 */
type ContactField = 'name' | 'email'

const name = ref('')
const email = ref('')
const errors = reactive<Record<ContactField, string>>({ name: '', email: '' })
// Errors stay hidden until the first submit, then follow each edit.
const attempted = ref(false)
const sent = ref('')

function isContactField(value: string): value is ContactField {
  return value === 'name' || value === 'email'
}

/*
 * Own copy for the failures these rules can produce. The browser's
 * `validationMessage` depends on its language and engine, so it is only the
 * fallback for a constraint this example does not set.
 */
function messageFor(field: ContactField, control: HTMLInputElement): string {
  const { validity } = control
  if (validity.valid) return ''
  if (validity.valueMissing) {
    return field === 'name' ? 'Enter your name.' : 'Enter your email address.'
  }
  if (validity.typeMismatch) {
    return 'Enter an email address like ada@example.com.'
  }
  return control.validationMessage
}

/** Reads the browser's validity for every contact input in document order. */
function validate(form: HTMLFormElement): HTMLInputElement[] {
  const invalid: HTMLInputElement[] = []
  for (const control of form.elements) {
    if (!(control instanceof HTMLInputElement)) continue
    const field = control.name
    if (!isContactField(field)) continue
    errors[field] = messageFor(field, control)
    if (errors[field]) invalid.push(control)
  }
  return invalid
}

async function submit(event: SubmitEvent): Promise<void> {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  attempted.value = true
  const invalid = validate(form)
  if (invalid.length === 0) {
    sent.value = `Thanks, ${name.value.trim()}. We will reply to ${email.value}.`
    return
  }
  sent.value = ''
  const first = invalid[0]
  if (!first) return
  await untilDescribedByError(first)
  first.focus()
}

/*
 * A newly shown GhostFieldError reports its content after it mounts, and the
 * field links it through `aria-describedby` on a later render. Focus waits for
 * that link so a screen reader announces the message with the field; the
 * bound only guards against a link that never comes.
 */
async function untilDescribedByError(control: HTMLInputElement): Promise<void> {
  for (let tick = 0; tick < 5; tick += 1) {
    await nextTick()
    const ids = control.getAttribute('aria-describedby')?.split(/\s+/) ?? []
    const linked = ids.some(
      (id) =>
        control.ownerDocument.getElementById(id)?.dataset['part'] === 'error',
    )
    if (linked) return
  }
}

function revalidate(event: Event): void {
  sent.value = ''
  const control = event.target
  if (!attempted.value || !(control instanceof HTMLInputElement)) return
  const field = control.name
  if (isContactField(field)) errors[field] = messageFor(field, control)
}
</script>

<template>
  <form
    class="contact-form"
    novalidate
    @submit.prevent="submit"
    @input="revalidate"
  >
    <GhostCard as="section" aria-labelledby="field-contact-title">
      <template #header>
        <div class="contact-form__header">
          <h2 id="field-contact-title" class="contact-form__title">
            Contact us
          </h2>
          <p class="contact-form__lead">
            We answer project questions within one business day.
          </p>
        </div>
      </template>

      <div class="contact-form__fields">
        <GhostField required :invalid="errors.name !== ''">
          <GhostFieldLabel>Name</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="name"
              name="name"
              autocomplete="name"
              block
            />
          </GhostFieldControl>
          <GhostFieldError v-if="errors.name">{{
            errors.name
          }}</GhostFieldError>
        </GhostField>

        <GhostField required :invalid="errors.email !== ''">
          <GhostFieldLabel>Email</GhostFieldLabel>
          <GhostFieldDescription>
            We only use it to reply to this message.
          </GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="email"
              type="email"
              name="email"
              autocomplete="email"
              block
            />
          </GhostFieldControl>
          <GhostFieldError v-if="errors.email">
            {{ errors.email }}
          </GhostFieldError>
        </GhostField>
      </div>

      <template #footer>
        <div class="contact-form__actions">
          <p class="contact-form__status" role="status">{{ sent }}</p>
          <GhostButton type="submit" class="contact-form__action">
            Send message
          </GhostButton>
        </div>
      </template>
    </GhostCard>
  </form>
</template>

<style scoped>
.contact-form {
  container: contact-form / inline-size;
  max-inline-size: 32rem;
}

.contact-form__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  padding-block-end: var(--ghost-space-stack-sm);
}

.contact-form__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.contact-form__lead,
.contact-form__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}

.contact-form__fields {
  display: grid;
  gap: var(--ghost-space-stack-lg);
}

.contact-form :deep([data-part='description']),
.contact-form :deep([data-part='error']) {
  overflow-wrap: anywhere;
}

.contact-form__actions {
  display: grid;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.contact-form :deep(.contact-form__action) {
  inline-size: 100%;
}

@container contact-form (min-width: 30rem) {
  .contact-form__actions {
    align-items: center;
    display: flex;
    justify-content: flex-end;
  }

  .contact-form__status {
    flex: 1 1 auto;
  }

  .contact-form :deep(.contact-form__action) {
    inline-size: auto;
  }
}
</style>
