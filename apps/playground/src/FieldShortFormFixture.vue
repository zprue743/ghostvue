<script setup lang="ts">
/**
 * Test-only fixture for `/field-short-form.html`: each kind of form control in a
 * `GhostField` that takes its label from a prop, so browser specs can check the
 * accessible name and a click on the label.
 */
import {
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostField,
  GhostInput,
  GhostNumberInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSlider,
  GhostSwitch,
  GhostTextarea,
} from '@ghostvue/vue'
</script>

<template>
  <h1>Field short form fixture</h1>
  <form aria-label="Controls">
    <GhostField v-slot="{ control }" label="Name" description="As on your ID.">
      <GhostInput v-bind="control" />
    </GhostField>
    <GhostField v-slot="{ control }" label="Notes" error="Add a note.">
      <GhostTextarea v-bind="control" />
    </GhostField>
    <GhostField v-slot="{ control }" label="Seats">
      <GhostNumberInput v-bind="control" />
    </GhostField>
    <GhostField v-slot="{ control }" label="Region">
      <GhostSelect default-value="eu">
        <GhostSelectTrigger v-bind="control">
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption value="eu">Europe</GhostSelectOption>
          <GhostSelectOption value="us">United States</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
    </GhostField>
    <GhostField v-slot="{ control }" label="Terms">
      <GhostCheckbox v-bind="control" />
    </GhostField>
    <GhostField v-slot="{ control }" label="Alerts">
      <GhostSwitch v-bind="control" />
    </GhostField>
    <GhostField v-slot="{ control, labelId }" label="Channel">
      <GhostRadioGroup v-bind="control" :aria-labelledby="labelId">
        <label><GhostRadioGroupItem value="email" /> Email</label>
        <label><GhostRadioGroupItem value="sms" /> SMS</label>
      </GhostRadioGroup>
    </GhostField>
    <GhostField v-slot="{ control, labelId }" label="Days">
      <GhostCheckboxGroup v-bind="control" :aria-labelledby="labelId">
        <label><GhostCheckbox value="sat" /> Saturday</label>
        <label><GhostCheckbox value="sun" /> Sunday</label>
      </GhostCheckboxGroup>
    </GhostField>
    <GhostField v-slot="{ control, labelId }" label="Volume">
      <GhostSlider v-bind="control" :aria-labelledby="labelId" />
    </GhostField>
  </form>
</template>
