<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'

import { useConfigField, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostNumberInputExposed,
  GhostNumberInputMessages,
  GhostNumberInputOutOfRange,
} from './ghost-number-input'
import { useNativeFormReset } from './form-reset'
import { useGhostNumberInput } from './use-ghost-number-input'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      modelValue?: number | null | undefined
      defaultValue?: number | null
      min?: number | undefined
      max?: number | undefined
      step?: number
      outOfRange?: GhostNumberInputOutOfRange
      /**
       * Locale for `Intl.NumberFormat`. When not set, the nearest
       * `GhostConfigProvider` decides, then the runtime default.
       */
      locale?: string | undefined
      formatOptions?: Intl.NumberFormatOptions | undefined
      disabled?: boolean
      readonly?: boolean
      invalid?: boolean
      required?: boolean
      /** Built-in names. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. */
      messages?: Partial<GhostNumberInputMessages> | undefined
      decrementLabel?: string | undefined
      incrementLabel?: string | undefined
    } & /* @vue-ignore */ GhostHostAttributes<
      'input',
      'disabled' | 'max' | 'min' | 'readonly' | 'required' | 'step'
    >
  >(),
  {
    modelValue: undefined,
    defaultValue: null,
    min: undefined,
    max: undefined,
    step: 1,
    outOfRange: 'clamp',
    locale: undefined,
    formatOptions: undefined,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
    messages: undefined,
    decrementLabel: undefined,
    incrementLabel: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: number | null]
}>()

defineSlots<{
  /** Icon in the decrement button, in place of `−`. */
  decrement?(): unknown
  /** Icon in the increment button, in place of `+`. */
  increment?(): unknown
}>()

const element = useTemplateRef<HTMLInputElement>('element')
const formInput = useTemplateRef<HTMLInputElement>('formInput')
const attrs = useAttrs()

const resolvedName = computed(() => {
  const name = attrs['name']
  return typeof name === 'string' ? name : undefined
})

const resolvedForm = computed(() => {
  const form = attrs['form']
  return typeof form === 'string' ? form : undefined
})

const messages = useConfigMessages('numberInput', () => props.messages)

const {
  rootProps,
  inputProps,
  hiddenInputProps,
  decrementProps,
  incrementProps,
  increment,
  decrement,
  applyFormReset,
} = useGhostNumberInput({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  min: () => props.min,
  max: () => props.max,
  step: () => props.step,
  outOfRange: () => props.outOfRange,
  locale: useConfigField('locale', () => props.locale),
  formatOptions: () => props.formatOptions,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  invalid: () => props.invalid,
  required: () => props.required,
  decrementLabel: () => props.decrementLabel ?? messages.value?.decrement,
  incrementLabel: () => props.incrementLabel ?? messages.value?.increment,
  name: () => resolvedName.value,
  form: () => resolvedForm.value,
  element,
  formInput,
  onChange: (value) => {
    emit('update:modelValue', value)
  },
})

useNativeFormReset(() => formInput.value ?? element.value, applyFormReset)

const rootBindings = computed(() => ({
  ...rootProps.value,
  'data-size': attrs['data-size'],
  'data-block': attrs['data-block'],
}))

const inputBindings = computed(() => {
  const base = inputProps.value
  const inputAttrs = { ...attrs }
  delete inputAttrs['data-size']
  delete inputAttrs['data-block']
  delete inputAttrs['name']
  delete inputAttrs['form']
  const extraClass = inputAttrs.class
  delete inputAttrs.class
  // `decimal` is only a default: some platforms' decimal keypad has no minus
  // key. Templates pass `inputmode` and render functions may pass `inputMode`.
  const inputMode =
    inputAttrs['inputmode'] ?? inputAttrs['inputMode'] ?? base.inputMode
  delete inputAttrs['inputmode']
  delete inputAttrs['inputMode']
  return {
    ...inputAttrs,
    ...base,
    inputMode,
    class: extraClass ? [base.class, extraClass] : base.class,
    onBlur: (event: FocusEvent) => {
      invokeFocusHandler(attrs['onBlur'], event)
      base.onBlur(event)
    },
    onFocus: (event: FocusEvent) => {
      invokeFocusHandler(attrs['onFocus'], event)
      base.onFocus(event)
    },
    onInput: (event: Event) => {
      invokeInputHandler(attrs['onInput'], event)
      base.onInput(event)
    },
    onKeydown: (event: KeyboardEvent) => {
      invokeKeydownHandler(attrs['onKeydown'], event)
      base.onKeydown(event)
    },
  }
})

function invokeFocusHandler(handler: unknown, event: FocusEvent): void {
  invokeEventHandler(handler, event)
}

function invokeInputHandler(handler: unknown, event: Event): void {
  invokeEventHandler(handler, event)
}

function invokeKeydownHandler(handler: unknown, event: KeyboardEvent): void {
  invokeEventHandler(handler, event)
}

function isEventHandler(value: unknown): value is (event: Event) => void {
  return typeof value === 'function'
}

function invokeEventHandler(handler: unknown, event: Event): void {
  if (isEventHandler(handler)) {
    handler(event)
    return
  }
  if (Array.isArray(handler)) {
    for (const entry of handler) {
      invokeEventHandler(entry, event)
    }
  }
}

defineExpose<GhostNumberInputExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
  increment,
  decrement,
})
</script>

<template>
  <span v-bind="rootBindings">
    <button v-bind="decrementProps"><slot name="decrement">−</slot></button>
    <input ref="element" v-bind="inputBindings" />
    <button v-bind="incrementProps"><slot name="increment">+</slot></button>
    <input ref="formInput" v-bind="hiddenInputProps" />
  </span>
</template>
