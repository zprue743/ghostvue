<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostInput, type GhostFieldControlSlotProps } from '@ghostvue/themes'

import type { FontControl } from '../controls'
import type { SettingValue } from '../settings'
import StudioSelect from './StudioSelect.vue'

/* A prepared font, or a text field for the names of one's own. */
const props = defineProps<{
  control: FontControl
  value: SettingValue
  field: GhostFieldControlSlotProps
  labelId: string
}>()
const emit = defineEmits<{ change: [font: string | undefined] }>()

const OWN = 'own'

const options = computed(() => [
  ...props.control.options.map(({ label }, index) => ({
    label,
    value: String(index),
  })),
  { label: 'Own font', value: OWN },
])

const font = computed(() =>
  typeof props.value === 'string' ? props.value : undefined,
)

/** Keeps the text field while its text is that of a prepared font. */
const own = ref(false)

const option = computed({
  get() {
    const index = props.control.options.findIndex(
      ({ value }) => value === font.value,
    )
    return own.value || index === -1 ? OWN : String(index)
  },
  set(next: string) {
    own.value = next === OWN
    emit(
      'change',
      own.value
        ? (font.value ?? 'system-ui, sans-serif')
        : props.control.options[Number(next)]?.value,
    )
  },
})
</script>

<template>
  <StudioSelect
    v-bind="field"
    v-model="option"
    :aria-labelledby="labelId"
    :options="options"
  />
  <GhostInput
    v-if="option === OWN"
    size="sm"
    block
    autocapitalize="off"
    autocomplete="off"
    spellcheck="false"
    :aria-label="`Font names for ${control.label}`"
    :aria-describedby="field['aria-describedby']"
    :aria-invalid="field['aria-invalid']"
    :model-value="font ?? ''"
    @update:model-value="(names) => emit('change', String(names))"
  />
</template>
