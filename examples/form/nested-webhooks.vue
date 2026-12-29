<script setup lang="ts">
import { reactive, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '@ghostvue/themes'

interface EndpointInput {
  /** The row's `:key`, so its input and focus follow it when rows change. */
  id: number
  url: string
}

interface WebhooksInput {
  channel: string
  endpoints: EndpointInput[]
}

interface WebhooksOutput {
  channel: string
  endpoints: { url: URL }[]
}

const webhooksSchema: StandardSchemaV1<WebhooksInput, WebhooksOutput> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const data = raw as WebhooksInput
      const issues: StandardSchemaV1.Issue[] = []
      if (!data.channel) {
        issues.push({ message: 'Select an event stream.', path: ['channel'] })
      }
      const endpoints: { url: URL }[] = []
      data.endpoints.forEach((entry, index) => {
        try {
          const parsed = new URL(entry.url.trim())
          if (parsed.protocol !== 'https:') {
            issues.push({
              message: 'Webhook URL must use https://.',
              path: ['endpoints', index, 'url'],
            })
            return
          }
          endpoints.push({ url: parsed })
        } catch {
          issues.push({
            message: 'Enter a valid HTTPS URL.',
            path: ['endpoints', index, 'url'],
          })
        }
      })
      if (issues.length > 0) {
        return { issues }
      }
      return { value: { channel: data.channel, endpoints } }
    },
  },
}

let nextEndpointId = 0

function createEndpoint(url: string): EndpointInput {
  nextEndpointId += 1
  return { id: nextEndpointId, url }
}

const values = reactive<WebhooksInput>({
  channel: 'billing',
  endpoints: [
    createEndpoint('https://hooks.example.com/billing'),
    createEndpoint('https://hooks.example.com/backup'),
  ],
})

const savedMessage = ref('')

const addButton = useTemplateRef<{ focus: () => void }>('addButton')

function addEndpoint(): void {
  values.endpoints.push(createEndpoint(''))
}

function removeEndpoint(index: number): void {
  if (values.endpoints.length <= 1) return
  values.endpoints.splice(index, 1)
  // The pressed button goes away with its row, so focus moves to one that stays.
  addButton.value?.focus()
}

function handleSave({
  output,
}: GhostFormSubmitPayload<WebhooksOutput, WebhooksInput>): void {
  savedMessage.value = `Configured ${String(output.endpoints.length)} ${output.channel} endpoint(s).`
}

function handleReset(): void {
  values.channel = 'billing'
  values.endpoints = [
    createEndpoint('https://hooks.example.com/billing'),
    createEndpoint('https://hooks.example.com/backup'),
  ]
  savedMessage.value = ''
}
</script>

<template>
  <GhostForm
    class="webhooks-form"
    :schema="webhooksSchema"
    :values="values"
    validate-on="blur"
    @submit="handleSave"
    @reset="handleReset"
  >
    <GhostCard as="section" aria-labelledby="webhooks-form-title">
      <template #header>
        <h2 id="webhooks-form-title" class="webhooks-form__title">
          Event webhooks
        </h2>
      </template>

      <div class="webhooks-form__fields">
        <GhostField name="channel" required>
          <GhostFieldLabel>Event stream</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostSelect v-model="values.channel" placeholder="Choose a stream">
              <GhostSelectTrigger v-bind="field">
                <GhostSelectValue />
              </GhostSelectTrigger>
              <GhostSelectContent>
                <GhostSelectOption value="billing">
                  Billing events
                </GhostSelectOption>
                <GhostSelectOption value="audit"> Audit log </GhostSelectOption>
              </GhostSelectContent>
            </GhostSelect>
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>

        <div
          v-for="(endpoint, index) in values.endpoints"
          :key="endpoint.id"
          class="webhooks-form__row"
        >
          <GhostField :name="`endpoints.${index}.url`" required>
            <GhostFieldLabel>Endpoint {{ index + 1 }}</GhostFieldLabel>
            <div class="webhooks-form__input-row">
              <GhostFieldControl v-slot="field">
                <GhostInput
                  v-bind="field"
                  v-model="endpoint.url"
                  type="url"
                  :name="`endpoints.${index}.url`"
                  block
                />
              </GhostFieldControl>
              <GhostButton
                v-if="values.endpoints.length > 1"
                type="button"
                variant="ghost"
                tone="neutral"
                @click="removeEndpoint(index)"
              >
                Remove
              </GhostButton>
            </div>
            <GhostFieldError />
          </GhostField>
        </div>

        <div>
          <GhostButton
            ref="addButton"
            type="button"
            variant="outline"
            @click="addEndpoint"
          >
            Add endpoint
          </GhostButton>
        </div>
      </div>

      <template #footer>
        <div class="webhooks-form__actions">
          <p class="webhooks-form__status" role="status">
            {{ savedMessage }}
          </p>
          <GhostButton type="reset" variant="ghost" tone="neutral">
            Reset
          </GhostButton>
          <GhostButton type="submit">Save endpoints</GhostButton>
        </div>
      </template>
    </GhostCard>
  </GhostForm>
</template>

<style scoped>
.webhooks-form {
  max-inline-size: 32rem;
}

.webhooks-form__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.webhooks-form__fields {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.webhooks-form__input-row {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.webhooks-form__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

.webhooks-form__status {
  color: var(--ghost-text-muted);
  flex: 1 1 auto;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
