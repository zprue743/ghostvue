<script setup lang="ts">
/**
 * Test-only fixture for `/fieldset-controls.html`: every form control in a
 * `GhostFieldset`, so a browser spec can check that a disabled group reaches
 * them. The second group holds the controls that the fieldset guide lists as
 * needing their own `disabled`.
 */
import { shallowRef } from 'vue'

import {
  GhostCheckbox,
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostFieldset,
  GhostFileUpload,
  GhostFileUploadDropzone,
  GhostFileUploadTrigger,
  GhostInput,
  GhostInputGroup,
  GhostListbox,
  GhostListboxOption,
  GhostNumberInput,
  GhostPasswordInput,
  GhostPinInput,
  GhostRadioCard,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSlider,
  GhostSwitch,
  GhostTag,
  GhostTagsInput,
  GhostTextarea,
  GhostToggleGroup,
  GhostToggleGroupItem,
  GhostTree,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'

const disabled = shallowRef(false)
const entries = shallowRef('')

function submit(event: Event): void {
  if (!(event.target instanceof HTMLFormElement)) return
  entries.value = [...new Set(new FormData(event.target).keys())].join(' ')
}
</script>

<template>
  <h1>Fieldset controls fixture</h1>
  <form novalidate @submit.prevent="submit">
    <button type="button" @click="disabled = !disabled">Toggle</button>
    <GhostFieldset :disabled>
      <template #legend>Reached by the group</template>
      <GhostInput name="input" aria-label="Input" default-value="a" />
      <GhostInputGroup v-slot="control">
        <GhostInput
          v-bind="control"
          name="input-group"
          aria-label="Input group"
          default-value="a"
        />
      </GhostInputGroup>
      <GhostTextarea name="textarea" aria-label="Textarea" default-value="a" />
      <GhostPasswordInput
        name="password"
        aria-label="Password"
        default-value="a"
      />
      <GhostPinInput name="pin" aria-label="PIN" default-value="123456" />
      <GhostNumberInput name="number" aria-label="Number" :default-value="1" />
      <GhostTagsInput name="tags" aria-label="Tags" :default-value="['a']" />
      <GhostCheckbox name="checkbox" aria-label="Checkbox" default-value />
      <GhostSwitch name="switch" aria-label="Switch" default-value />
      <GhostCheckboxGroup
        name="checkbox-group"
        aria-label="Checkbox group"
        :default-value="['a', 'b']"
      >
        <GhostCheckbox value="a" aria-label="Check A" />
        <GhostCheckboxCard value="b">Card B</GhostCheckboxCard>
      </GhostCheckboxGroup>
      <GhostRadioGroup name="radio" aria-label="Radio" default-value="a">
        <GhostRadioGroupItem value="a" aria-label="Radio A" />
        <GhostRadioCard value="b">Radio card B</GhostRadioCard>
      </GhostRadioGroup>
      <GhostSelect name="select" default-value="a">
        <GhostSelectTrigger aria-label="Select">
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption value="a">A</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
      <GhostCombobox name="combobox" default-value="a">
        <GhostComboboxInput aria-label="Combobox" />
        <GhostComboboxContent>
          <GhostComboboxOption value="a">A</GhostComboboxOption>
        </GhostComboboxContent>
      </GhostCombobox>
      <GhostFileUpload name="files">
        <GhostFileUploadDropzone>
          <GhostFileUploadTrigger>Choose files</GhostFileUploadTrigger>
        </GhostFileUploadDropzone>
      </GhostFileUpload>
      <GhostTag removable>Open</GhostTag>
      <GhostToggleGroup aria-label="Density" default-value="a">
        <GhostToggleGroupItem value="a">Compact</GhostToggleGroupItem>
      </GhostToggleGroup>
      <GhostSegmentedControl aria-label="View" default-value="a">
        <GhostSegmentedControlItem value="a">List</GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </GhostFieldset>
    <GhostFieldset :disabled>
      <template #legend>Disabled one by one</template>
      <GhostSlider
        name="slider"
        aria-label="Slider"
        :default-value="1"
        :disabled
      />
      <GhostDatePicker name="date" required :disabled>
        <GhostDatePickerInput aria-label="Date" />
        <GhostDatePickerTrigger />
      </GhostDatePicker>
      <GhostListbox aria-label="Listbox" :disabled>
        <GhostListboxOption value="a">A</GhostListboxOption>
      </GhostListbox>
      <GhostTree aria-label="Tree" :disabled>
        <GhostTreeItem value="a">
          <GhostTreeTrigger>A</GhostTreeTrigger>
        </GhostTreeItem>
      </GhostTree>
    </GhostFieldset>
    <button type="submit">Save</button>
    <output aria-label="Entries">{{ entries }}</output>
  </form>
</template>
