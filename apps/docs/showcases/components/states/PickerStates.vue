<script setup lang="ts">
import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostIcon,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectItem,
} from '@ghostvue/themes'

import { controlStates } from './control-states'

const regions = ['us-east', 'eu-west', 'ap-south']
const projects: GhostTreeSelectItem[] = [
  {
    value: 'services',
    label: 'Services',
    children: [
      { value: 'checkout-api', label: 'checkout-api' },
      { value: 'edge-gateway', label: 'edge-gateway' },
    ],
  },
  { value: 'website', label: 'Website' },
]
const chevron = 'm6 9 6 6 6-6'
</script>

<template>
  <div class="pickers">
    <template
      v-for="{ label, invalid, disabled } in controlStates"
      :key="label"
    >
      <GhostField :invalid="invalid" :disabled="disabled">
        <GhostFieldLabel>{{ label }} select</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostSelect
            default-value="us-east"
            :invalid="invalid"
            :disabled="disabled"
          >
            <GhostSelectTrigger v-bind="field"
              ><GhostSelectValue
            /></GhostSelectTrigger>
            <GhostSelectContent :offset="6">
              <GhostSelectOption
                v-for="region in regions"
                :key="region"
                :value="region"
                >{{ region }}</GhostSelectOption
              >
            </GhostSelectContent>
          </GhostSelect>
        </GhostFieldControl>
        <GhostFieldError v-if="invalid">Choose another region.</GhostFieldError>
      </GhostField>

      <GhostField :invalid="invalid" :disabled="disabled">
        <GhostFieldLabel>{{ label }} combobox</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostCombobox
            default-value="eu-west"
            :invalid="invalid"
            :disabled="disabled"
          >
            <div class="pickers__combobox">
              <GhostComboboxInput v-bind="field" />
              <GhostComboboxTrigger :aria-label="`Show ${label} regions`">
                <GhostIcon :path="chevron" />
              </GhostComboboxTrigger>
            </div>
            <GhostComboboxContent :offset="6">
              <GhostComboboxOption
                v-for="region in regions"
                :key="region"
                :value="region"
                >{{ region }}</GhostComboboxOption
              >
            </GhostComboboxContent>
          </GhostCombobox>
        </GhostFieldControl>
      </GhostField>

      <GhostField :invalid="invalid" :disabled="disabled">
        <GhostFieldLabel>{{ label }} tree select</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostTreeSelect
            default-value="website"
            :items="projects"
            :invalid="invalid"
            :disabled="disabled"
          >
            <GhostTreeSelectTrigger v-bind="field"
              ><GhostTreeSelectValue
            /></GhostTreeSelectTrigger>
            <GhostTreeSelectContent />
          </GhostTreeSelect>
        </GhostFieldControl>
      </GhostField>
    </template>
  </div>
</template>

<style scoped>
.pickers {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.pickers__combobox {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
}
</style>
