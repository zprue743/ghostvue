<script setup lang="ts" generic="Value extends string">
import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

/* A small select with its options. Attributes go to the field. */
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  options: readonly { label: string; value: Value }[]
}>()
const value = defineModel<Value>({ required: true })

function onChange(next: unknown): void {
  const option = props.options.find((candidate) => candidate.value === next)
  if (option) value.value = option.value
}
</script>

<template>
  <GhostSelect :model-value="value" @update:model-value="onChange">
    <GhostSelectTrigger size="sm" block v-bind="$attrs">
      <GhostSelectValue />
    </GhostSelectTrigger>
    <GhostSelectContent>
      <GhostSelectOption
        v-for="option in options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>
</template>
