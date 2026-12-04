<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostSliderExposed,
  GhostSliderMessages,
  GhostSliderValue,
} from './ghost-slider'
import { useNativeFormReset } from './form-reset'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useGhostId } from './use-ghost-id'
import { useGhostSlider } from './use-ghost-slider'

defineOptions({ inheritAttrs: false })

// Omitted `modelValue` stays undefined (uncontrolled), never coerced.
const props = withDefaults(
  defineProps<
    {
      modelValue?: GhostSliderValue | undefined
      defaultValue?: GhostSliderValue | undefined
      min?: number
      max?: number
      step?: number
      range?: boolean
      orientation?: 'horizontal' | 'vertical'
      disabled?: boolean
      name?: string | undefined
      nameMax?: string | undefined
      form?: string | undefined
      valueText?: string | undefined
      messages?: GhostSliderMessages | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    min: 0,
    max: 100,
    step: 1,
    range: false,
    orientation: 'horizontal',
    disabled: false,
    name: undefined,
    nameMax: undefined,
    form: undefined,
    valueText: undefined,
    messages: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: GhostSliderValue]
}>()

const root = useTemplateRef<HTMLElement>('root')
const thumb0 = useTemplateRef<HTMLElement>('thumb0')
const formInput0 = useTemplateRef<HTMLInputElement>('formInput0')
const attrs = useAttrs()

const minimumEndLabelId = useGhostId('ghost-slider-minimum')
const maximumEndLabelId = useGhostId('ghost-slider-maximum')

const thumbNamingAttrs = computed(() => {
  const ariaLabel = attrs['aria-label']
  const ariaLabelledby = attrs['aria-labelledby']
  return {
    label:
      typeof ariaLabel === 'string' && ariaLabel.length > 0
        ? ariaLabel
        : undefined,
    ariaLabelledby:
      typeof ariaLabelledby === 'string' && ariaLabelledby.length > 0
        ? ariaLabelledby
        : undefined,
  }
})

const rangeEndLabelHints = computed(() =>
  props.range && thumbNamingAttrs.value.ariaLabelledby
    ? {
        minimum: minimumEndLabelId.value,
        maximum: maximumEndLabelId.value,
      }
    : undefined,
)

const {
  value,
  dir,
  rootProps,
  trackProps,
  rangeProps,
  thumbProps,
  inputProps,
  applyFormReset,
  focusThumb,
  blurActiveThumb,
} = useGhostSlider({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  min: () => props.min,
  max: () => props.max,
  step: () => props.step,
  range: () => props.range,
  orientation: () => props.orientation,
  disabled: () => props.disabled,
  name: () => props.name,
  nameMax: () => props.nameMax,
  form: () => props.form,
  valueText: () => props.valueText,
  label: () => thumbNamingAttrs.value.label,
  ariaLabelledby: () => thumbNamingAttrs.value.ariaLabelledby,
  rangeEndLabelIds: () => rangeEndLabelHints.value,
  messages: () => props.messages,
  root,
  onChange: (next) => {
    emit('update:modelValue', next)
  },
})

useNativeFormReset(
  () =>
    formInput0.value ??
    root.value?.querySelector<HTMLInputElement>('input[type="hidden"]') ??
    null,
  applyFormReset,
)

const railStyle = computed(() =>
  props.orientation === 'vertical'
    ? {
        position: 'absolute' as const,
        insetBlock: '0',
        insetInlineStart: '50%',
        transform: dir.value === 'rtl' ? 'translateX(50%)' : 'translateX(-50%)',
        inlineSize: '0.375rem',
        blockSize: '100%',
      }
    : {
        position: 'absolute' as const,
        insetInline: '0',
        insetBlockStart: '50%',
        transform: 'translateY(-50%)',
        blockSize: '0.375rem',
        inlineSize: '100%',
      },
)

const rootBindings = computed(() => {
  const base = rootProps.value
  const extraClass = attrs.class
  const passthrough = { ...attrs } as Record<string, unknown>
  delete passthrough['aria-label']
  delete passthrough['aria-labelledby']
  delete passthrough['class']
  delete passthrough['style']
  return {
    ...base,
    ...passthrough,
    class: extraClass ? [base.class, extraClass] : base.class,
    style: {
      position: 'relative' as const,
      display: 'inline-block',
      ...(props.orientation === 'vertical'
        ? { blockSize: '12rem', inlineSize: '2.5rem' }
        : { inlineSize: '12rem', blockSize: '2.5rem' }),
      ...(attrs.style &&
      typeof attrs.style === 'object' &&
      !Array.isArray(attrs.style)
        ? attrs.style
        : {}),
    },
  }
})

defineExpose<GhostSliderExposed>({
  get element() {
    return root.value
  },
  get value() {
    return value.value
  },
  focus(options?: FocusOptions) {
    focusThumb(0)
    if (options && thumb0.value) {
      // Honor preventScroll when callers pass it.
      thumb0.value.focus(options)
    }
  },
  blur() {
    blurActiveThumb()
  },
})
</script>

<template>
  <div ref="root" v-bind="rootBindings">
    <div data-part="rail" :style="railStyle">
      <div
        v-bind="trackProps"
        :style="{
          position: 'absolute',
          inset: '0',
          touchAction: 'none',
        }"
      />
      <div v-bind="rangeProps" />
      <div
        v-for="(thumb, index) in thumbProps"
        :key="index"
        :ref="index === 0 ? 'thumb0' : undefined"
        v-bind="thumb"
      />
    </div>
    <slot />
    <template v-if="rangeEndLabelHints">
      <GhostVisuallyHidden :id="minimumEndLabelId">{{
        props.messages?.minimum ?? 'minimum'
      }}</GhostVisuallyHidden>
      <GhostVisuallyHidden :id="maximumEndLabelId">{{
        props.messages?.maximum ?? 'maximum'
      }}</GhostVisuallyHidden>
    </template>
    <input v-if="inputProps[0]" ref="formInput0" v-bind="inputProps[0]" />
    <input v-if="inputProps[1]" v-bind="inputProps[1]" />
  </div>
</template>
