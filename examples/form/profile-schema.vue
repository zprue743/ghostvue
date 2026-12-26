<script setup lang="ts">
import { reactive, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInlineAlert,
  GhostInput,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '@ghostvue/themes'

interface ProfileInput {
  displayName: string
  supportEmail: string
  seatLimit: string
  billing: {
    postalCode: string
  }
  webhooks: { url: string }[]
}

interface ProfileOutput {
  displayName: string
  supportEmail: string
  seatLimit: number
  billing: {
    postalCode: string
  }
  webhooks: { url: URL }[]
}

/*
 * Any Standard Schema v1 validator (Zod, Valibot, ArkType) satisfies this
 * interface. Shown inline to make the ~standard input -> output contract clear.
 */
const profileSchema: StandardSchemaV1<ProfileInput, ProfileOutput> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const data = raw as ProfileInput
      const issues: StandardSchemaV1.Issue[] = []

      const displayName = data.displayName.trim()
      if (displayName.length === 0) {
        issues.push({
          message: 'Enter a display name.',
          path: ['displayName'],
        })
      }

      const supportEmail = data.supportEmail.trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
        issues.push({
          message: 'Enter an address like team@company.com.',
          path: [{ key: 'supportEmail' }],
        })
      }

      const parsedSeats = Number(data.seatLimit.trim())
      if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
        issues.push({
          message: 'Seat limit must be a whole number of at least 1.',
          path: ['seatLimit'],
        })
      }

      const postalCode = data.billing.postalCode.trim()
      if (postalCode.length < 3) {
        issues.push({
          message: 'Enter a valid billing postal code.',
          path: ['billing', 'postalCode'],
        })
      }

      const webhooks: { url: URL }[] = []
      data.webhooks.forEach((entry, index) => {
        try {
          webhooks.push({ url: new URL(entry.url.trim()) })
        } catch {
          issues.push({
            message: 'Enter a full https:// webhook URL.',
            path: ['webhooks', index, 'url'],
          })
        }
      })

      if (parsedSeats > 100 && webhooks.length === 0) {
        issues.push({
          message: 'Plans above 100 seats require at least one audit webhook.',
        })
      }

      if (issues.length > 0) {
        return { issues }
      }

      return {
        value: {
          displayName,
          supportEmail,
          seatLimit: parsedSeats,
          billing: { postalCode },
          webhooks,
        },
      }
    },
  },
}

const initialValues = (): ProfileInput => ({
  displayName: 'Ada Lovelace',
  supportEmail: 'ada@analytical-engines.org',
  seatLimit: '25',
  billing: { postalCode: 'EC1A 1BB' },
  webhooks: [{ url: 'https://hooks.analytical.engine/audit' }],
})

const values = reactive<ProfileInput>(initialValues())
const billingId = 'org_01J9XK2M8P'
const lastSavedSummary = ref<string>('')

function handleSave({
  output,
  setFieldErrors,
  waitUntil,
}: GhostFormSubmitPayload<ProfileOutput, ProfileInput>): void {
  waitUntil(
    Promise.resolve().then(() => {
      if (output.supportEmail.endsWith('@blocked.example')) {
        setFieldErrors('supportEmail', [
          'Use a verified workspace domain for support alerts.',
        ])
        return
      }
      lastSavedSummary.value = `Saved ${String(output.seatLimit)} seats for ${output.displayName} (${output.webhooks[0]?.url.hostname ?? 'no webhook'}).`
    }),
  )
}

function handleReset(): void {
  Object.assign(values, initialValues())
  lastSavedSummary.value = ''
}
</script>

<template>
  <GhostForm
    v-slot="{ formErrors, isSubmitting }"
    class="profile-schema-form"
    :schema="profileSchema"
    :values="values"
    @submit="handleSave"
    @reset="handleReset"
  >
    <GhostCard as="section" aria-labelledby="form-profile-title">
      <template #header>
        <div class="profile-schema-form__header">
          <h2 id="form-profile-title" class="profile-schema-form__title">
            Workspace profile
          </h2>
          <p class="profile-schema-form__lead">
            Validates with Standard Schema v1 and transforms strings to typed
            numbers and URLs on submit.
          </p>
        </div>
      </template>

      <div class="profile-schema-form__fields">
        <GhostInlineAlert
          v-if="formErrors.length > 0"
          announce="alert"
          tone="danger"
        >
          <template #title>Unable to save profile</template>
          <template #message>
            <ul class="profile-schema-form__alert-list">
              <li v-for="(err, idx) in formErrors" :key="idx">{{ err }}</li>
            </ul>
          </template>
        </GhostInlineAlert>

        <GhostField name="displayName" required>
          <GhostFieldLabel>Display name</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="values.displayName"
              name="displayName"
              autocomplete="name"
              block
            />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>

        <GhostField name="supportEmail" required>
          <GhostFieldLabel>Support email</GhostFieldLabel>
          <GhostFieldDescription>
            Alerts and billing receipts are sent to this address.
          </GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="values.supportEmail"
              type="email"
              name="supportEmail"
              autocomplete="email"
              block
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
              inputmode="numeric"
              name="seatLimit"
              block
            />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>

        <GhostField name="billing.postalCode" required>
          <GhostFieldLabel>Billing postal code</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="values.billing.postalCode"
              name="billing.postalCode"
              autocomplete="postal-code"
              block
            />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>

        <GhostField
          v-for="(hook, index) in values.webhooks"
          :key="index"
          :name="`webhooks.${index}.url`"
          required
        >
          <GhostFieldLabel>Webhook URL {{ index + 1 }}</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="hook.url"
              type="url"
              :name="`webhooks.${index}.url`"
              block
            />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>

        <!-- No `name` prop: opts out of GhostForm validation and stays prop-driven. -->
        <GhostField disabled>
          <GhostFieldLabel>Organization ID</GhostFieldLabel>
          <GhostFieldDescription>
            Assigned by your workspace administrator.
          </GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <GhostInput v-bind="field" :model-value="billingId" block />
          </GhostFieldControl>
        </GhostField>
      </div>

      <template #footer>
        <div class="profile-schema-form__actions">
          <p class="profile-schema-form__status" role="status">
            {{ lastSavedSummary }}
          </p>
          <GhostButton
            type="reset"
            variant="ghost"
            tone="neutral"
            class="profile-schema-form__action"
          >
            Reset
          </GhostButton>
          <GhostButton
            type="submit"
            :loading="isSubmitting"
            class="profile-schema-form__action"
          >
            Save profile
          </GhostButton>
        </div>
      </template>
    </GhostCard>
  </GhostForm>
</template>

<style scoped>
.profile-schema-form {
  container: profile-schema-form / inline-size;
  max-inline-size: 32rem;
}

.profile-schema-form__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  padding-block-end: var(--ghost-space-stack-sm);
}

.profile-schema-form__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.profile-schema-form__lead,
.profile-schema-form__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}

.profile-schema-form__fields {
  display: grid;
  gap: var(--ghost-space-stack-lg);
}

.profile-schema-form__alert-list {
  margin: 0;
  padding-inline-start: 1.25rem;
}

.profile-schema-form :deep([data-part='description']),
.profile-schema-form :deep([data-part='error']) {
  overflow-wrap: anywhere;
}

.profile-schema-form__actions {
  display: grid;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.profile-schema-form :deep(.profile-schema-form__action) {
  inline-size: 100%;
}

@container profile-schema-form (min-width: 30rem) {
  .profile-schema-form__actions {
    align-items: center;
    display: flex;
    justify-content: flex-end;
  }

  .profile-schema-form__status {
    flex: 1 1 auto;
  }

  .profile-schema-form :deep(.profile-schema-form__action) {
    inline-size: auto;
  }
}
</style>
