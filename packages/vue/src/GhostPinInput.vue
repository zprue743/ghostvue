<script setup lang="ts">
import { mergeProps, useAttrs, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostPinInputCell,
  GhostPinInputCharacters,
  GhostPinInputExposed,
} from './ghost-pin-input'
import { useGhostPinInput } from './use-ghost-pin-input'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Controlled value. Omit for uncontrolled mode. */
      modelValue?: string | undefined
      defaultValue?: string
      length?: number
      characters?: GhostPinInputCharacters
      mask?: boolean
      disabled?: boolean
      readonly?: boolean
      invalid?: boolean
      required?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<
      'input',
      | 'disabled'
      | 'readonly'
      | 'required'
      | 'type'
      | 'pattern'
      | 'minlength'
      | 'maxlength'
    >
  >(),
  {
    modelValue: undefined,
    defaultValue: '',
    length: 6,
    characters: 'numeric',
    mask: false,
    disabled: false,
    readonly: false,
    invalid: false,
    required: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  complete: [value: string]
}>()

defineSlots<{
  cell?(props: GhostPinInputCell): unknown
}>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLInputElement>('element')

const { rootProps, inputProps, cells, clear } = useGhostPinInput({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  length: () => props.length,
  characters: () => props.characters,
  mask: () => props.mask,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  invalid: () => props.invalid,
  required: () => props.required,
  element,
  onChange: (value) => {
    emit('update:modelValue', value)
  },
  onComplete: (value) => {
    emit('complete', value)
  },
})

/**
 * Attributes of the root. The visual one and the consumer's `<style scoped>`
 * id come from the themed wrapper and belong beside `class`.
 */
const ROOT_ATTRIBUTE = /^(?:class|style|data-size|data-v-.+)$/
/**
 * Owned by the component. `maxlength` would cut `123-456` before its hyphen is
 * removed, and `minlength` is not checked after a script writes the value.
 */
const OWNED_ATTRIBUTE = /^(?:type|pattern|minlength|maxlength)$/i

/**
 * Cells come after the input and are positioned, so they cover the background
 * that the browser gives a filled input. A press goes through to the input.
 */
const CELL_STYLE = { pointerEvents: 'none', position: 'relative' } as const

// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function pickAttrs(forRoot: boolean): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(
      ([key]) =>
        !OWNED_ATTRIBUTE.test(key) && ROOT_ATTRIBUTE.test(key) === forRoot,
    ),
  )
}

defineExpose<GhostPinInputExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
  clear,
})
</script>

<template>
  <span v-bind="mergeProps({ ...rootProps }, pickAttrs(true))">
    <input
      ref="element"
      v-bind="mergeProps({ ...inputProps }, pickAttrs(false))"
    />
    <span
      v-for="cell in cells"
      :key="cell.index"
      data-part="cell"
      aria-hidden="true"
      :data-active="cell.active ? '' : undefined"
      :data-filled="cell.filled ? '' : undefined"
      :style="CELL_STYLE"
    >
      <slot name="cell" v-bind="cell">{{ cell.character }}</slot>
    </span>
  </span>
</template>
