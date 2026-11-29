<script setup lang="ts">
import { nextTick, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const channels = [
  { value: 'email', label: 'Email digest' },
  { value: 'slack', label: 'Slack channel' },
  { value: 'pager', label: 'Pager alert' },
  { value: 'webhook', label: 'Audit webhook' },
] as const

const defaultChannels = ['email', 'slack'] as const

const channelsMissing = ref(false)
const submittedChannels = ref<string[] | null>(null)
const status = ref('')

async function save(event: SubmitEvent): Promise<void> {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  if (!form.checkValidity()) {
    channelsMissing.value = true
    submittedChannels.value = null
    status.value = ''
    await nextTick()
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  channelsMissing.value = false
  submittedChannels.value = new FormData(form)
    .getAll('channels')
    .map((entry) => (typeof entry === 'string' ? entry : entry.name))
  status.value = 'Notification rules saved.'
}

function onReset(): void {
  channelsMissing.value = false
  submittedChannels.value = null
  status.value = 'Restored default channels.'
}

function onChannelsChange(next: string[]): void {
  if (next.length > 0) {
    channelsMissing.value = false
  }
}
</script>

<template>
  <form class="multi-form" novalidate @submit.prevent="save" @reset="onReset">
    <GhostCard as="section" aria-labelledby="multi-form-title">
      <template #header>
        <div class="multi-form__header">
          <h2 id="multi-form-title" class="multi-form__title">
            Notification channels
          </h2>
          <p class="multi-form__lead">
            Multiple values submit as repeated FormData entries and restore on
            reset.
          </p>
        </div>
      </template>

      <GhostField required :invalid="channelsMissing">
        <GhostFieldLabel required>Delivery channels</GhostFieldLabel>
        <GhostFieldDescription>
          Choose at least one channel before saving.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostSelect
            multiple
            name="channels"
            required
            :default-value="defaultChannels"
            placeholder="Choose channels"
            @update:model-value="onChannelsChange"
          >
            <GhostSelectTrigger v-bind="field">
              <GhostSelectValue />
              <svg
                class="multi-form__chevron"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="m4 6 4 4 4-4" />
              </svg>
            </GhostSelectTrigger>
            <GhostSelectContent :offset="6">
              <GhostSelectOption
                v-for="option in channels"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
        </GhostFieldControl>
        <GhostFieldError v-if="channelsMissing">
          Select at least one delivery channel.
        </GhostFieldError>
      </GhostField>

      <template #footer>
        <div class="multi-form__footer">
          <p class="multi-form__status" role="status">{{ status }}</p>
          <div class="multi-form__actions">
            <GhostButton type="reset" variant="ghost" tone="neutral">
              Reset
            </GhostButton>
            <GhostButton type="submit">Save channels</GhostButton>
          </div>
        </div>
        <p v-if="submittedChannels !== null" class="multi-form__output">
          <code>FormData.getAll('channels')</code>:
          <code>{{ JSON.stringify(submittedChannels) }}</code>
        </p>
      </template>
    </GhostCard>
  </form>
</template>

<style scoped>
.multi-form {
  max-inline-size: 30rem;
}

.multi-form__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  padding-block-end: var(--ghost-space-stack-sm);
}

.multi-form__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.multi-form__lead,
.multi-form__status,
.multi-form__output {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.multi-form__chevron {
  block-size: 1em;
  fill: none;
  inline-size: 1em;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.5;
}

.multi-form__footer {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
  justify-content: flex-end;
}

.multi-form__status {
  flex: 1 1 10rem;
}

.multi-form__actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.multi-form__output {
  border-block-start: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  color: var(--ghost-text-default);
  margin-block-start: var(--ghost-space-stack-md);
  padding-block-start: var(--ghost-space-stack-md);
}
</style>
