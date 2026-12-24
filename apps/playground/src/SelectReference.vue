<script setup lang="ts">
import { ref } from 'vue'
import { GhostSelect as HeadlessSelect } from '@ghostvue/vue'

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

function labelOf(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/*
 * Reset fixture: no `default-value`, so a native reset proposes `undefined`.
 * The parent accepts it unless "Keep region on reset" is checked.
 */
const region = ref<string | undefined>('us-east')
const keepRegion = ref(false)

function updateRegion(next: string | undefined): void {
  if (next === undefined && keepRegion.value) return
  region.value = next
}

const multiDefault = ['bug', 'docs']
const extMultiDefault = ['bug']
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

    <h3 id="select-reset-heading">Reset without a default</h3>
    <!-- Outside the form, so a native reset does not uncheck it. -->
    <label>
      <input
        v-model="keepRegion"
        type="checkbox"
        data-testid="select-reset-keep"
      />
      Keep region on reset
    </label>
    <form data-testid="select-reset-form" @submit.prevent>
      <GhostSelect
        :model-value="region"
        name="region"
        required
        placeholder="Choose a region"
        @update:model-value="updateRegion"
      >
        <GhostSelectTrigger
          data-testid="select-reset-trigger"
          aria-labelledby="select-reset-heading"
        >
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent data-testid="select-reset-content" :offset="6">
          <GhostSelectOption value="us-east">us-east</GhostSelectOption>
          <GhostSelectOption value="eu-west">eu-west</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
      <button type="reset" data-testid="select-reset-button">Reset</button>
    </form>
    <output data-testid="select-reset-model">{{
      region ?? 'undefined'
    }}</output>

    <div data-testid="select-multi-section" class="select-multi-section">
      <h3 id="select-multi-heading">Multiple selection</h3>
      <form data-testid="select-multi-form" class="select-multi-form">
        <HeadlessSelect
          multiple
          name="labels"
          :default-value="multiDefault"
          placeholder="Add labels"
        >
          <GhostSelectTrigger
            data-testid="select-multi-trigger"
            aria-labelledby="select-multi-heading"
          >
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent data-testid="select-multi-content" :offset="6">
            <GhostSelectOption value="bug">Bug</GhostSelectOption>
            <GhostSelectOption value="docs">Docs</GhostSelectOption>
            <GhostSelectOption value="triage">Needs triage</GhostSelectOption>
            <GhostSelectOption value="locked" disabled>
              Locked
            </GhostSelectOption>
          </GhostSelectContent>
        </HeadlessSelect>
      </form>

      <h4 id="select-multi-ext-heading">External form multiple selection</h4>
      <form
        id="select-multi-external-form"
        data-testid="select-multi-external-form"
      />
      <GhostSelect
        multiple
        name="tags"
        form="select-multi-external-form"
        :default-value="extMultiDefault"
        placeholder="Add tags"
      >
        <GhostSelectTrigger
          data-testid="select-multi-ext-trigger"
          aria-labelledby="select-multi-ext-heading"
        >
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent data-testid="select-multi-ext-content" :offset="6">
          <GhostSelectOption value="bug">Bug</GhostSelectOption>
          <GhostSelectOption value="docs">Docs</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
    </div>
  </section>
</template>

<style scoped>
.select-order-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 0.75rem;
}

.select-multi-section {
  display: grid;
  gap: 0.75rem;
  margin-block-start: 1.5rem;
}
</style>
