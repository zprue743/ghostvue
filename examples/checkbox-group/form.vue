<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
} from '@ghostvue/themes'

type ExportColumn = 'id' | 'customer' | 'total' | 'tax'

const defaultColumns: readonly ExportColumn[] = ['id', 'total']
const columns = ref<ExportColumn[]>([...defaultColumns])
const submitted = ref<string[] | null>(null)

function onSubmit(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  submitted.value = new FormData(form)
    .getAll('columns')
    .filter((entry): entry is string => typeof entry === 'string')
}

function onReset(): void {
  submitted.value = null
}
</script>

<template>
  <form class="export-form" @submit.prevent="onSubmit" @reset="onReset">
    <GhostCheckboxGroup
      v-model="columns"
      :default-value="defaultColumns"
      name="columns"
    >
      <legend>Export columns</legend>
      <label class="export-form__option">
        <GhostCheckbox value="id" />
        Invoice ID
      </label>
      <label class="export-form__option">
        <GhostCheckbox value="customer" />
        Customer name
      </label>
      <label class="export-form__option">
        <GhostCheckbox value="total" />
        Total amount
      </label>
      <label class="export-form__option">
        <GhostCheckbox value="tax" />
        Tax breakdown
      </label>
    </GhostCheckboxGroup>

    <div class="export-form__actions">
      <GhostButton type="reset" variant="ghost" tone="neutral">
        Reset
      </GhostButton>
      <GhostButton type="submit">Export CSV</GhostButton>
    </div>

    <p class="export-form__result" role="status">
      {{
        submitted === null
          ? `Model: ${JSON.stringify(columns)}`
          : `Submitted getAll("columns"): ${JSON.stringify(submitted)}`
      }}
    </p>
  </form>
</template>

<style scoped>
.export-form {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 28rem;
}

.export-form__option {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  line-height: var(--ghost-type-line-snug);
}

.export-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.export-form__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
