<script setup lang="ts">
import { reactive, ref } from 'vue'

import {
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSwitch,
} from '@ghostvue/themes'

/*
 * Test-only fixture for `/choice-forms.html`: every choice control in a form of
 * its own, with a `v-model` and the matching `default-value`. The query string
 * sets the state, so the test can compare exact FormData entries per control:
 *
 *   ?value=b,a   initial value and reset value (single controls use the first)
 *   &disabled    disables every control
 *   &required    sets `required` where the control has it
 *   &external    renders the controls that take `form` outside their form
 */
const params = new URLSearchParams(window.location.search)
const seed = params.get('value')?.split(',').filter(Boolean) ?? []
const first = seed[0]
const disabled = params.has('disabled')
const required = params.has('required')
const external = params.has('external')

// Named type arguments, because the default may be missing here.
const SingleSelect = GhostSelect<false, string | undefined>

const values = ['a', 'b', 'c'] as const

const select = ref<string | undefined>(first)
const selectMultiple = ref<string[]>([...seed])
const combobox = ref<string | undefined>(first)
const comboboxMultiple = ref<string[]>([...seed])
const checkboxGroup = ref<string[]>([...seed])
const radioGroup = ref<string | undefined>(first)
const toggle = ref(seed.length > 0)

// `reactive` unwraps the refs for the template.
const models = reactive({
  select,
  'select-multiple': selectMultiple,
  combobox,
  'combobox-multiple': comboboxMultiple,
  'checkbox-group': checkboxGroup,
  'radio-group': radioGroup,
  switch: toggle,
})

function setMultipleCombobox(next: string | string[] | undefined): void {
  comboboxMultiple.value = Array.isArray(next) ? next : []
}

function setSelect(next: string | undefined): void {
  select.value = next
}

function setSingleCombobox(next: string | string[] | undefined): void {
  combobox.value = typeof next === 'string' ? next : undefined
}

/** `form` id for the controls that support an owner elsewhere in the page. */
function owner(id: string): string | undefined {
  return external ? `form-${id}` : undefined
}

/** Where a control goes: in its form, or in the block after all forms. */
function host(id: string): string {
  return external ? '#outside' : `#slot-${id}`
}
</script>

<template>
  <h1>Choice form entries</h1>
  <form
    v-for="(model, id) in models"
    :id="`form-${id}`"
    :key="id"
    :data-testid="`form-${id}`"
    :aria-label="id"
    @submit.prevent
  >
    <div :id="`slot-${id}`" />
    <GhostCheckboxGroup
      v-if="id === 'checkbox-group'"
      v-model="checkboxGroup"
      name="field"
      aria-label="Checkbox group"
      :default-value="seed"
      :disabled="disabled"
    >
      <label v-for="value in values" :key="value">
        <GhostCheckbox :value="value" /> {{ value }}
      </label>
    </GhostCheckboxGroup>
    <GhostRadioGroup
      v-if="id === 'radio-group'"
      v-model="radioGroup"
      name="field"
      aria-label="Radio group"
      :default-value="first"
      :disabled="disabled"
      :required="required"
    >
      <label v-for="value in values" :key="value">
        <GhostRadioGroupItem :value="value" /> {{ value }}
      </label>
    </GhostRadioGroup>
    <button type="reset">Reset {{ id }}</button>
    <output :data-testid="`model-${id}`">{{ JSON.stringify(model) }}</output>
  </form>
  <div id="outside" />

  <Teleport defer :to="host('select')">
    <SingleSelect
      :model-value="select"
      name="field"
      placeholder="None"
      :form="owner('select')"
      :default-value="first"
      :disabled="disabled"
      :required="required"
      @update:model-value="setSelect"
    >
      <GhostSelectTrigger aria-label="Select">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption v-for="value in values" :key="value" :value="value">
          {{ value }}
        </GhostSelectOption>
      </GhostSelectContent>
    </SingleSelect>
  </Teleport>

  <Teleport defer :to="host('select-multiple')">
    <GhostSelect
      v-model="selectMultiple"
      multiple
      name="field"
      placeholder="None"
      :form="owner('select-multiple')"
      :default-value="seed"
      :disabled="disabled"
      :required="required"
    >
      <GhostSelectTrigger aria-label="Select multiple">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption v-for="value in values" :key="value" :value="value">
          {{ value }}
        </GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
  </Teleport>

  <Teleport defer :to="host('combobox')">
    <GhostCombobox
      :model-value="combobox"
      name="field"
      :form="owner('combobox')"
      :default-value="first"
      :disabled="disabled"
      :required="required"
      @update:model-value="setSingleCombobox"
    >
      <GhostComboboxInput aria-label="Combobox" />
      <GhostComboboxContent>
        <GhostComboboxOption
          v-for="value in values"
          :key="value"
          :value="value"
        >
          {{ value }}
        </GhostComboboxOption>
      </GhostComboboxContent>
    </GhostCombobox>
  </Teleport>

  <Teleport defer :to="host('combobox-multiple')">
    <GhostCombobox
      :model-value="comboboxMultiple"
      multiple
      name="field"
      :form="owner('combobox-multiple')"
      :default-value="seed"
      :disabled="disabled"
      :required="required"
      @update:model-value="setMultipleCombobox"
    >
      <GhostComboboxInput aria-label="Combobox multiple" />
      <GhostComboboxContent>
        <GhostComboboxOption
          v-for="value in values"
          :key="value"
          :value="value"
        >
          {{ value }}
        </GhostComboboxOption>
      </GhostComboboxContent>
    </GhostCombobox>
  </Teleport>

  <Teleport defer :to="host('switch')">
    <GhostSwitch
      v-model="toggle"
      name="field"
      aria-label="Switch"
      :form="owner('switch')"
      :default-value="seed.length > 0"
      :disabled="disabled"
    />
  </Teleport>
</template>
