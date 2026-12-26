<script setup lang="ts">
/**
 * Test-only fixture for `/manifest-forms.html?case=<component>`: one submitting
 * component in each situation its manifest `form` record describes, so the e2e
 * spec can compare the record with a real browser.
 */
import { ref, shallowRef } from 'vue'

import { manifestFormCases } from './manifest-form-cases'

const id = new URLSearchParams(location.search).get('case') ?? ''
const entry = manifestFormCases[id]
if (!entry) throw new Error(`No form case named "${id}"`)
const { children, component, initial, other, props } = entry

const model = shallowRef(other)
const updates = ref<string[]>([])
const text = (value: unknown): string =>
  JSON.stringify(value, (_, item: unknown) =>
    item instanceof File ? item.name : item,
  )

function update(value: unknown): void {
  model.value = value
  updates.value.push(text(value))
}
</script>

<template>
  <h1>{{ id }}</h1>
  <form aria-label="Empty">
    <component :is="component" v-bind="props" name="field">
      <component :is="children" v-if="children" />
    </component>
  </form>

  <form id="owner" aria-label="Outside"></form>
  <component
    :is="component"
    v-bind="props"
    name="field"
    form="owner"
    :default-value="initial"
  >
    <component :is="children" v-if="children" form="owner" />
  </component>

  <form aria-label="Uncontrolled">
    <component
      :is="component"
      v-bind="props"
      name="field"
      :default-value="initial"
    >
      <component :is="children" v-if="children" />
    </component>
    <button type="reset">Reset uncontrolled</button>
  </form>

  <form aria-label="Controlled">
    <component
      :is="component"
      v-bind="props"
      name="field"
      :default-value="initial"
      :model-value="model"
      @update:model-value="update"
    >
      <component :is="children" v-if="children" />
    </component>
    <button type="reset">Reset controlled</button>
  </form>
  <output data-testid="default">{{ text(initial) }}</output>
  <output data-testid="updates">{{ updates.join('\n') }}</output>
</template>
