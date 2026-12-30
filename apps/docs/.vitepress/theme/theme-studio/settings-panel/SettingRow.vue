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

import { amountOf, type StudioControl } from '../controls'
import type { ThemeColors } from '../generate-theme'
import type { SettingValue } from '../settings'
import ChoiceField from './ChoiceField.vue'
import CurveSetting from './CurveSetting.vue'
import ExactColorSetting from './ExactColorSetting.vue'
import FeaturesSetting from './FeaturesSetting.vue'
import FontSetting from './FontSetting.vue'
import NumberField from './NumberField.vue'
import SeedSetting from './SeedSetting.vue'
import SpringSetting from './SpringSetting.vue'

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
  /** What it uses in the place of a color that is hard to read. */
  moved: ThemeColors[string]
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

function withUnit(
  control: StudioControl,
  amount: number | undefined,
): SettingValue {
  const unit = 'unit' in control ? control.unit : ''
  return amount === undefined || unit === ''
    ? amount
    : `${String(amount)}${unit}`
}

function describe(control: StudioControl): string | undefined {
  if (control.kind !== 'measure') return control.help
  const { help, min, max, unit } = control
  const range = `${String(min)} to ${String(max)}${unit && ` ${unit}`}`
  return help ? `${help} ${range}.` : `${range}.`
}

/** Kinds with one input, which a label can name. */
const ONE_INPUT = new Set(['text', 'measure', 'features'])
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
      :as="ONE_INPUT.has(control.kind) ? 'label' : 'span'"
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
        :moved="moved"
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
      <NumberField
        v-else-if="control.kind === 'measure'"
        v-bind="field"
        :label="control.label"
        :min="control.min"
        :max="control.max"
        :step="control.step"
        :value="amountOf(value)"
        @change="(amount) => emit('change', withUnit(control, amount))"
      />
      <CurveSetting
        v-else-if="control.kind === 'curve'"
        :control="control"
        :value="value"
        :field="field"
        :label-id="labelId"
        @change="(curve) => emit('change', curve)"
      />
      <SpringSetting
        v-else-if="control.kind === 'spring'"
        :control="control"
        :value="value"
        :field="field"
        :label-id="labelId"
        @change="(spring) => emit('change', spring)"
      />
      <FeaturesSetting
        v-else-if="control.kind === 'features'"
        :value="value"
        :field="field"
        @change="(features) => emit('change', features)"
      />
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

    <GhostFieldDescription v-if="describe(control)">{{
      describe(control)
    }}</GhostFieldDescription>
    <GhostFieldError v-if="problem">{{ problem }}</GhostFieldError>
  </GhostField>
</template>
