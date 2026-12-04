<script setup lang="ts">
import { computed, mergeProps, useAttrs, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostTextareaExposed } from './ghost-textarea'
import { useNativeFormReset } from './form-reset'
import { invokeAttrHandler } from './invoke-attr-handler'
import { useGhostTextarea } from './use-ghost-textarea'

// Attributes are bound by hand so a consumer `@keydown` runs before the
// submitOnEnter handler (SE5). Vue's own fallthrough would call it after.
defineOptions({
  inheritAttrs: false,
})

// Declared props only; native HTML/ARIA stay fallthrough so Field can wire id.
// Explicit `modelValue: undefined` preserves uncontrolled mode in useControllableState.
const props = withDefaults(
  defineProps<
    {
      modelValue?: string | undefined
      defaultValue?: string
      disabled?: boolean
      readonly?: boolean
      invalid?: boolean
      required?: boolean
      rows?: number
      maxRows?: number | undefined
      autoResize?: boolean
      submitOnEnter?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<
      'textarea',
      'disabled' | 'readonly' | 'required' | 'rows'
    >
  >(),
  {
    modelValue: undefined,
    defaultValue: '',
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    rows: 2,
    maxRows: undefined,
    autoResize: false,
    submitOnEnter: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const element = useTemplateRef<HTMLTextAreaElement>('element')

const { rootProps, applyFormReset } = useGhostTextarea({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  invalid: () => props.invalid,
  required: () => props.required,
  rows: () => props.rows,
  maxRows: () => props.maxRows,
  autoResize: () => props.autoResize,
  submitOnEnter: () => props.submitOnEnter,
  element,
  onValueChange: (value) => {
    emit('update:modelValue', value)
  },
})

const attrs = useAttrs()

const hostAttrs = computed(() => {
  const { onKeydown: submitKeydown, ...ownProps } = rootProps.value
  if (!submitKeydown) {
    // Same merge order Vue's fallthrough used: component listeners first.
    return mergeProps(ownProps, attrs)
  }
  const { onKeydown: consumerKeydown, ...rest } = attrs
  return {
    ...mergeProps(ownProps, rest),
    onKeydown: (event: KeyboardEvent) => {
      invokeAttrHandler(consumerKeydown, event)
      submitKeydown(event)
    },
  }
})

useNativeFormReset(() => element.value, applyFormReset)

defineExpose<GhostTextareaExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <textarea ref="element" v-bind="hostAttrs" />
</template>
