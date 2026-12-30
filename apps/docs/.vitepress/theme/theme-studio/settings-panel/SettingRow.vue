<script setup lang="ts">
import {
  GhostButton,
  GhostField,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostSlider,
} from '@ghostvue/themes'

import type { StudioControl } from '../controls'
import type { ThemeColors } from '../generate-theme'
import type { SettingValue } from '../settings'
import ChoiceField from './ChoiceField.vue'
import ExactColorSetting from './ExactColorSetting.vue'
import FontSetting from './FontSetting.vue'
import SeedSetting from './SeedSetting.vue'

/* One setting: its label, control and reset, and what is wrong with it. */
defineProps<{
  control: StudioControl
  value: SettingValue
  /** Whether it differs from the starting point. */
  changed: boolean
  /** Why it makes no theme. */
  problem: string | undefined
  /** The colors of the theme in the preview. */
  colors: ThemeColors
  /** The value that this theme is made from. */
  shownValue: SettingValue
  /** Whether there is no room for options side by side. */
  narrow: boolean
}>()
const emit = defineEmits<{
  change: [value: SettingValue]
  reset: []
  /** An exact color changes for one mode. */
  exactColor: [mode: 'light' | 'dark', color: string]
}>()

function percent(amount: number): string {
  return `${String(Math.round(amount * 100))}%`
}
</script>

<template>
  <GhostField
    v-slot="{ control: field, labelId }"
    class="theme-setting"
    :invalid="problem !== undefined"
    :data-setting="control.id"
    :data-changed="changed || undefined"
  >
    <!-- A label can name one input. The others point to its text. -->
    <GhostFieldLabel
      :as="control.kind === 'text' ? 'label' : 'span'"
      class="theme-setting__label"
      >{{ control.label }}</GhostFieldLabel
    >
    <GhostButton
      v-if="changed"
      class="theme-setting__reset"
      variant="ghost"
      tone="neutral"
      size="sm"
      :aria-label="`Reset ${control.label}`"
      @click="emit('reset')"
      >Reset</GhostButton
    >

    <div class="theme-setting__control">
      <GhostInput
        v-if="control.kind === 'text'"
        v-bind="field"
        size="sm"
        block
        autocapitalize="off"
        autocomplete="off"
        spellcheck="false"
        :model-value="typeof value === 'string' ? value : ''"
        @update:model-value="(text) => emit('change', String(text))"
      />
      <FontSetting
        v-else-if="control.kind === 'font'"
        :control="control"
        :value="value"
        :field="field"
        :label-id="labelId"
        @change="(font) => emit('change', font)"
      />
      <SeedSetting
        v-else-if="control.kind === 'seed'"
        :control="control"
        :value="value"
        :field="field"
        :label-id="labelId"
        :colors="colors"
        :shown-value="shownValue"
        :narrow="narrow"
        @change="(seed) => emit('change', seed)"
      />
      <ExactColorSetting
        v-else-if="control.kind === 'exact'"
        :control="control"
        :value="value"
        :field="field"
        :label-id="labelId"
        :colors="colors"
        @change="(mode, color) => emit('exactColor', mode, color)"
      />
      <template v-else-if="control.kind === 'amount'">
        <GhostSlider
          :min="0"
          :max="1"
          :step="0.05"
          :aria-labelledby="labelId"
          :aria-describedby="field['aria-describedby']"
          :format-value="percent"
          :model-value="Number(value)"
          @update:model-value="(amount) => emit('change', Number(amount))"
        />
        <span class="theme-setting__ends" aria-hidden="true">
          <span>{{ control.ends[0] }}</span>
          <span>{{ percent(Number(value)) }}</span>
          <span>{{ control.ends[1] }}</span>
        </span>
      </template>
      <ChoiceField
        v-else
        :options="control.options"
        :field="field"
        :label-id="labelId"
        :narrow="narrow"
        :model-value="String(value)"
        @update:model-value="(option) => emit('change', option)"
      />
    </div>

    <GhostFieldDescription v-if="control.help">{{
      control.help
    }}</GhostFieldDescription>
    <GhostFieldError v-if="problem">{{ problem }}</GhostFieldError>
  </GhostField>
</template>
