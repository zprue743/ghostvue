<script setup>
/*
 * 0.2.0 form additions, consumed from the packed `@ghostvue/themes` tarball
 * the way their merged specs choose: GhostCheckboxGroup (#467) and
 * multiple GhostSelect (#421) are components, while GhostFieldset (#468) and
 * GhostInputGroup (#469) are themed documentation recipes built from native
 * markup and shipped Field, Input, and Button parts. `mount.mjs` reads each
 * form's FormData, so these checks cover the native submission and reset
 * behavior a consumer relies on, not just that the components render.
 */
import { ref, useId } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const defaultColumns = ['id', 'total']
const columns = ref([...defaultColumns])

const defaultChannels = ['email', 'slack']

// Input group recipe: the unit is the input's first description.
const unitId = `${useId()}-unit`
const timeout = ref('30')
const describedBy = (fieldIds) => [unitId, fieldIds].filter(Boolean).join(' ')

const query = ref('forecast')
const searchInput = ref(null)
const searchSubmits = ref(0)
function clearSearch() {
  query.value = ''
  searchInput.value?.focus()
}
</script>

<template>
  <form data-smoke="checkbox-form" @submit.prevent>
    <GhostCheckboxGroup
      v-model="columns"
      :default-value="defaultColumns"
      name="columns"
      data-smoke="checkbox-group"
    >
      <legend>Export columns</legend>
      <label><GhostCheckbox value="id" /> Invoice ID</label>
      <label
        ><GhostCheckbox value="customer" data-smoke="checkbox-customer" />
        Customer name</label
      >
      <label><GhostCheckbox value="total" /> Total amount</label>
    </GhostCheckboxGroup>
  </form>

  <form data-smoke="select-multiple-form" @submit.prevent>
    <!-- Bare `multiple`: the packed build must cast it to true. -->
    <GhostSelect
      multiple
      name="channels"
      :default-value="defaultChannels"
      placeholder="Choose channels"
    >
      <GhostSelectTrigger
        aria-label="Delivery channels"
        data-smoke="select-multiple-trigger"
      >
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent data-smoke="select-multiple-content">
        <GhostSelectOption value="email">Email digest</GhostSelectOption>
        <GhostSelectOption value="slack">Slack channel</GhostSelectOption>
        <GhostSelectOption value="pager" data-smoke="select-multiple-pager"
          >Pager alert</GhostSelectOption
        >
      </GhostSelectContent>
    </GhostSelect>
  </form>

  <form data-smoke="fieldset-form" @submit.prevent>
    <fieldset data-smoke="fieldset" aria-describedby="billing-hint">
      <legend>Billing address</legend>
      <p id="billing-hint">Use the address on your invoice.</p>
      <GhostField>
        <GhostFieldLabel>Street address</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            name="street"
            default-value="14 Oak St"
            data-smoke="fieldset-street"
          />
        </GhostFieldControl>
      </GhostField>
      <GhostField>
        <GhostFieldLabel>City</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput v-bind="field" name="city" default-value="Madison" />
        </GhostFieldControl>
      </GhostField>
    </fieldset>
  </form>

  <form data-smoke="unit-form" novalidate @submit.prevent>
    <GhostField>
      <GhostFieldLabel>Request timeout</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <span>
          <GhostInput
            v-bind="field"
            v-model="timeout"
            :aria-describedby="describedBy(field['aria-describedby'])"
            name="timeoutSeconds"
            inputmode="numeric"
            data-smoke="unit-input"
          />
          <span :id="unitId">seconds</span>
        </span>
      </GhostFieldControl>
    </GhostField>
  </form>

  <form
    role="search"
    aria-label="Reports"
    data-smoke="search-form"
    @submit.prevent="searchSubmits += 1"
  >
    <GhostField>
      <GhostFieldLabel>Search reports</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <span>
          <GhostInput
            ref="searchInput"
            v-bind="field"
            v-model="query"
            type="search"
            name="q"
            data-smoke="search-input"
          />
          <GhostButton
            v-if="query !== ''"
            variant="ghost"
            tone="neutral"
            icon-only
            aria-label="Clear search"
            data-smoke="search-clear"
            @click="clearSearch"
            >×</GhostButton
          >
        </span>
      </GhostFieldControl>
    </GhostField>
    <output data-smoke="search-submits">{{ searchSubmits }}</output>
  </form>
</template>
