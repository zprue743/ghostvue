<script setup lang="ts">
import { mergeProps, useAttrs, useTemplateRef } from 'vue'

import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  defaultPasswordInputMessages,
  type GhostPasswordInputExposed,
  type GhostPasswordInputMessages,
} from './ghost-password-input'
import { useGhostPasswordInput } from './use-ghost-password-input'

defineOptions({
  inheritAttrs: false,
})

// `modelValue: undefined` and `revealed: undefined` keep an omitted prop
// uncontrolled; Vue would turn an omitted boolean into `false`.
const props = withDefaults(
  defineProps<
    {
      /** Controlled value. Omit for uncontrolled mode. */
      modelValue?: string | undefined
      defaultValue?: string
      /** Controlled visibility of the text. Omit for uncontrolled mode. */
      revealed?: boolean | undefined
      defaultRevealed?: boolean
      disabled?: boolean
      readonly?: boolean
      invalid?: boolean
      required?: boolean
      messages?: Partial<GhostPasswordInputMessages> | undefined
    } & /* @vue-ignore */ GhostHostAttributes<
      'input',
      'disabled' | 'readonly' | 'required' | 'type'
    >
  >(),
  {
    modelValue: undefined,
    defaultValue: '',
    revealed: undefined,
    defaultRevealed: false,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    messages: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:revealed': [revealed: boolean]
}>()

defineSlots<{
  toggle?(props: { revealed: boolean }): unknown
}>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLInputElement>('element')

const configMessages = useConfigMessages('passwordInput', () => props.messages)

const { inputProps, toggleProps, revealed } = useGhostPasswordInput({
  id: () => {
    const id = attrs['id']
    return typeof id === 'string' ? id : undefined
  },
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  revealed: () => props.revealed,
  defaultRevealed: () => props.defaultRevealed,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  invalid: () => props.invalid,
  required: () => props.required,
  messages: configMessages,
  element,
  onChange: (value) => {
    emit('update:modelValue', value)
  },
  onRevealedChange: (next) => {
    emit('update:revealed', next)
  },
})

/**
 * Attributes of the root. The visual ones and the consumer's `<style scoped>`
 * id come from the themed wrapper and belong beside `class`.
 */
const ROOT_ATTRIBUTE = /^(?:class|style|data-size|data-block|data-v-.+)$/

// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function pickAttrs(forRoot: boolean): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([key]) => key !== 'type' && ROOT_ATTRIBUTE.test(key) === forRoot,
    ),
  )
}

defineExpose<GhostPasswordInputExposed>({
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
  <span
    class="ghost-password-input"
    data-part="root"
    :data-state="
      invalid
        ? 'invalid'
        : disabled
          ? 'disabled'
          : readonly
            ? 'readonly'
            : undefined
    "
    :data-revealed="revealed ? '' : undefined"
    v-bind="pickAttrs(true)"
  >
    <input
      ref="element"
      v-bind="mergeProps({ ...inputProps }, pickAttrs(false))"
    />
    <button v-bind="toggleProps">
      <slot name="toggle" :revealed="revealed">{{
        configMessages?.toggleText ?? defaultPasswordInputMessages.toggleText
      }}</slot>
    </button>
  </span>
</template>
