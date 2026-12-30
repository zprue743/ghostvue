<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostInput, type GhostFieldControlSlotProps } from '@ghostvue/themes'

import { sameValue, type SettingValue } from '../settings'

type Features = Readonly<Record<string, number>>

/* OpenType features as text: `kern 1, ss01 1`. A tag alone is turned on. */
const props = defineProps<{
  value: SettingValue
  field: GhostFieldControlSlotProps
}>()
const emit = defineEmits<{ change: [features: Features] }>()

/** The last text of the field, which keeps what it says in other words. */
const typed = ref<string>()

const text = computed(() =>
  typed.value !== undefined && sameValue(readFeatures(typed.value), props.value)
    ? typed.value
    : Object.entries(props.value as Features)
        .map(([tag, number]) => `${tag} ${String(number)}`)
        .join(', '),
)

/** What is no feature stays in the result, so that `defineTheme` refuses it. */
function readFeatures(value: string): Features {
  return Object.fromEntries(
    value
      .split(',')
      .map((part) => part.replaceAll(/["']/g, '').trim())
      .filter(Boolean)
      .map((part) => {
        const [, tag = part, number = '1'] = /^(\S+)\s+(\d+)$/.exec(part) ?? []
        return [tag, Number(number)]
      }),
  )
}

function type(next: string): void {
  typed.value = next
  emit('change', readFeatures(next))
}
</script>

<template>
  <GhostInput
    v-bind="field"
    size="sm"
    block
    autocapitalize="off"
    autocomplete="off"
    spellcheck="false"
    :model-value="text"
    @update:model-value="(next) => type(String(next))"
  />
</template>
