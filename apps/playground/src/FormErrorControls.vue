<script setup lang="ts">
/**
 * Test-only fixture for `/form-error-controls.html`: every form control in a
 * named field with an error, so a browser spec can check where each entry of
 * a `GhostFormErrorSummary` leads.
 */
import { CalendarDate } from '@internationalized/date'
import { reactive, shallowRef } from 'vue'

import { GhostForm, type StandardSchemaV1 } from '@ghostvue/vue'
import {
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFileUpload,
  GhostFileUploadDropzone,
  GhostFileUploadTrigger,
  GhostFormErrorSummary,
  GhostInput,
  GhostInputGroup,
  GhostNumberInput,
  GhostPasswordInput,
  GhostPinInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSlider,
  GhostSwitch,
  GhostTagsInput,
  GhostTextarea,
  type GhostFormErrorSummarySelectPayload,
} from '@ghostvue/themes'

const names = [
  'input',
  'input-group',
  'textarea',
  'password',
  'pin',
  'number',
  'tags',
  'checkbox',
  'switch',
  'checkbox-group',
  'radio',
  'select',
  'combobox',
  'slider',
  'files',
  'date',
  'step',
] as const

const schema: StandardSchemaV1 = {
  '~standard': {
    version: 1,
    vendor: 'fixture',
    validate: () => ({
      issues: names.map((name) => ({ message: `Fix ${name}`, path: [name] })),
    }),
  },
}
const values = reactive({})
const range = shallowRef({
  start: new CalendarDate(2027, 1, 10),
  end: new CalendarDate(2027, 1, 12),
})
const step = shallowRef(1)

function openStep({ item }: GhostFormErrorSummarySelectPayload): void {
  if (item.path === 'step') step.value = 2
}
</script>

<template>
  <h1>Form error controls fixture</h1>
  <GhostForm :schema :values>
    <GhostFormErrorSummary @select="openStep" />
    <template v-for="name in names" :key="name">
      <GhostField v-if="name !== 'step' || step === 2" :name :data-field="name">
        <GhostFieldLabel :id="`${name}-label`">{{ name }}</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostTextarea v-if="name === 'textarea'" v-bind="field" />
          <GhostInputGroup
            v-else-if="name === 'input-group'"
            v-slot="control"
            v-bind="field"
          >
            <GhostInput v-bind="control" />
          </GhostInputGroup>
          <GhostPasswordInput v-else-if="name === 'password'" v-bind="field" />
          <GhostPinInput v-else-if="name === 'pin'" v-bind="field" />
          <GhostNumberInput v-else-if="name === 'number'" v-bind="field" />
          <GhostTagsInput
            v-else-if="name === 'tags'"
            v-bind="field"
            :default-value="['a']"
          />
          <GhostCheckbox v-else-if="name === 'checkbox'" v-bind="field" />
          <GhostSwitch v-else-if="name === 'switch'" v-bind="field" />
          <GhostCheckboxGroup
            v-else-if="name === 'checkbox-group'"
            v-bind="field"
            :aria-labelledby="`${name}-label`"
          >
            <GhostCheckbox value="a" aria-label="Off" disabled />
            <GhostCheckbox value="b" aria-label="First on" />
          </GhostCheckboxGroup>
          <GhostRadioGroup
            v-else-if="name === 'radio'"
            v-bind="field"
            :aria-labelledby="`${name}-label`"
          >
            <GhostRadioGroupItem value="a" aria-label="First" />
            <GhostRadioGroupItem value="b" aria-label="Second" />
          </GhostRadioGroup>
          <GhostSelect v-else-if="name === 'select'">
            <GhostSelectTrigger v-bind="field"
              ><GhostSelectValue placeholder="Pick one"
            /></GhostSelectTrigger>
            <GhostSelectContent>
              <GhostSelectOption value="a">A</GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
          <GhostCombobox v-else-if="name === 'combobox'">
            <GhostComboboxInput v-bind="field" />
            <GhostComboboxContent>
              <GhostComboboxOption value="a">A</GhostComboboxOption>
            </GhostComboboxContent>
          </GhostCombobox>
          <GhostSlider
            v-else-if="name === 'slider'"
            v-bind="field"
            :aria-labelledby="`${name}-label`"
          />
          <GhostFileUpload v-else-if="name === 'files'">
            <GhostFileUploadDropzone>
              <GhostFileUploadTrigger>Choose files</GhostFileUploadTrigger>
            </GhostFileUploadDropzone>
          </GhostFileUpload>
          <GhostDatePicker
            v-else-if="name === 'date'"
            v-model="range"
            selection-mode="range"
          >
            <GhostDatePickerInput part="start" aria-label="Start" />
            <GhostDatePickerInput part="end" aria-label="End" />
            <GhostDatePickerTrigger />
          </GhostDatePicker>
          <GhostInput v-else v-bind="field" />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
    </template>
    <button type="submit">Save</button>
  </GhostForm>
</template>
