<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const pageSize = ref('25')

/*
 * GHO-162 order fixture: keyed list mutations leave the option registry in
 * registration order; open-time focus and typeahead must follow the rendered
 * order instead. Banana, blueberry, and bilberry share a typeahead prefix.
 */
interface OrderOption {
  value: string
  disabled: boolean
}
const fruits = ['apple', 'banana', 'blueberry', 'cherry']
const orderOptions = ref<OrderOption[]>(
  fruits.map((value) => ({ value, disabled: false })),
)
const orderValue = ref<string | undefined>(undefined)

function setOrder(values: string[], disabled: string[] = []): void {
  orderOptions.value = values.map((value) => ({
    value,
    disabled: disabled.includes(value),
  }))
}

/*
 * Multiple mode (#421): selection-order model, one FormData entry per
 * member, an external form reached through the root `form` prop, and a
 * disabled selected option that keeps submitting.
 */
const issueLabels = ref<string[]>(['bug'])
const submittedLabels = ref('')
const submittedExternal = ref('')

function entriesOf(form: HTMLFormElement | null, name: string): string {
  if (!form) return ''
  const values = new FormData(form)
    .getAll(name)
    .map((value) => (typeof value === 'string' ? value : value.name))
  return JSON.stringify(values)
}

function readLabels(event: Event): void {
  const form = event.currentTarget
  submittedLabels.value = entriesOf(
    form instanceof HTMLFormElement ? form : null,
    'labels',
  )
}

function readExternal(): void {
  submittedExternal.value = entriesOf(
    document.querySelector<HTMLFormElement>('#select-multiple-external'),
    'tags',
  )
}

function labelOf(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
</script>

<template>
  <section
    aria-labelledby="select-heading"
    data-testid="select-demo-section"
    class="select-section"
  >
    <h2 id="select-heading">GhostSelect</h2>
    <GhostSelect v-model="pageSize">
      <GhostSelectTrigger
        data-testid="select-demo-trigger"
        aria-label="Rows per page"
      >
        <GhostSelectValue placeholder="Rows per page" />
      </GhostSelectTrigger>
      <GhostSelectContent data-testid="select-demo-content" :offset="6">
        <GhostSelectOption value="10">10 rows</GhostSelectOption>
        <GhostSelectOption value="25">25 rows</GhostSelectOption>
        <GhostSelectOption value="50">50 rows</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>

    <h3 id="select-order-heading">Dynamic option order</h3>
    <div
      role="group"
      aria-label="Select option list controls"
      class="select-order-controls"
    >
      <button
        type="button"
        data-testid="select-order-filter"
        @click="setOrder(['cherry'])"
      >
        Filter to cherry
      </button>
      <button
        type="button"
        data-testid="select-order-restore"
        @click="setOrder(fruits)"
      >
        Restore
      </button>
      <button
        type="button"
        data-testid="select-order-reorder"
        @click="setOrder(['cherry', 'blueberry', 'banana', 'apple'])"
      >
        Reverse
      </button>
      <button
        type="button"
        data-testid="select-order-insert"
        @click="setOrder(['bilberry', ...fruits], ['apple'])"
      >
        Insert bilberry first, disable apple
      </button>
    </div>
    <GhostSelect v-model="orderValue">
      <GhostSelectTrigger
        data-testid="select-order-trigger"
        aria-labelledby="select-order-heading"
      >
        <GhostSelectValue placeholder="Pick a fruit" />
      </GhostSelectTrigger>
      <GhostSelectContent data-testid="select-order-content" :offset="6">
        <GhostSelectOption
          v-for="option in orderOptions"
          :key="option.value"
          :value="option.value"
          :text-value="labelOf(option.value)"
          :disabled="option.disabled"
        >
          {{ labelOf(option.value) }}
        </GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>

    <h3 id="select-multiple-heading">Multiple selection</h3>
    <form
      data-testid="select-multiple-form"
      class="select-multiple-form"
      @submit.prevent="readLabels"
    >
      <GhostSelect
        v-model="issueLabels"
        multiple
        name="labels"
        :default-value="['bug', 'docs']"
        placeholder="Add labels"
      >
        <GhostSelectTrigger
          data-testid="select-multiple-trigger"
          aria-labelledby="select-multiple-heading"
        >
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent data-testid="select-multiple-content" :offset="6">
          <GhostSelectOption value="bug">Bug</GhostSelectOption>
          <GhostSelectOption value="docs">Docs</GhostSelectOption>
          <GhostSelectOption value="triage">Needs triage</GhostSelectOption>
          <GhostSelectOption value="locked" disabled>Locked</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
      <button type="submit" data-testid="select-multiple-submit">Read</button>
      <button type="reset" data-testid="select-multiple-reset">Reset</button>
      <output data-testid="select-multiple-entries">{{
        submittedLabels
      }}</output>
    </form>

    <h3 id="select-multiple-external-heading">Multiple, external form</h3>
    <form id="select-multiple-external" data-testid="select-external-form">
      <button type="reset" data-testid="select-external-reset">Reset</button>
    </form>
    <GhostSelect
      multiple
      name="tags"
      form="select-multiple-external"
      :default-value="['bug']"
      placeholder="No tags"
    >
      <GhostSelectTrigger
        data-testid="select-external-trigger"
        aria-labelledby="select-multiple-external-heading"
      >
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent data-testid="select-external-content" :offset="6">
        <GhostSelectOption value="bug">Bug</GhostSelectOption>
        <GhostSelectOption value="docs">Docs</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <button
      type="button"
      data-testid="select-external-read"
      @click="readExternal"
    >
      Read tags
    </button>
    <output data-testid="select-external-entries">{{
      submittedExternal
    }}</output>
  </section>
</template>

<style scoped>
.select-multiple-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.select-order-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 0.75rem;
}
</style>
