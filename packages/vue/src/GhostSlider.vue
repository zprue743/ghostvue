<script setup lang="ts" generic="Range extends boolean = false">
import { computed, normalizeStyle, useAttrs, useTemplateRef } from 'vue'

import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostSliderExposed,
  GhostSliderMessages,
  GhostSliderModelValue,
  GhostSliderValue,
} from './ghost-slider'
import { useNativeFormReset } from './form-reset'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useGhostId } from './use-ghost-id'
import { useGhostSlider } from './use-ghost-slider'

defineOptions({ inheritAttrs: false })

// Omitted `modelValue` stays undefined (uncontrolled), never coerced.
// `range` has no default entry: `false` is not assignable to `Range`. Vue still
// casts an absent Boolean prop to `false`, so the runtime default is unchanged.
const props = withDefaults(
  defineProps<
    {
      modelValue?: GhostSliderValue | undefined
      defaultValue?: GhostSliderValue | undefined
      min?: number
      max?: number
      step?: number
      // The SFC compiler needs the explicit boolean to cast a bare attribute
      // to true, as GhostSelect does for `multiple`.
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      range?: Range & boolean
      orientation?: 'horizontal' | 'vertical'
      disabled?: boolean
      name?: string | undefined
      nameMax?: string | undefined
      form?: string | undefined
      valueText?: string | undefined
      formatValue?: ((value: number) => string) | undefined
      messages?: GhostSliderMessages | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    min: 0,
    max: 100,
    step: 1,
    orientation: 'horizontal',
    disabled: false,
    name: undefined,
    nameMax: undefined,
    form: undefined,
    valueText: undefined,
    formatValue: undefined,
    messages: undefined,
  },
)

const configMessages = useConfigMessages('slider', () => props.messages)

const emit = defineEmits<{
  'update:modelValue': [value: GhostSliderModelValue<Range>]
  /**
   * Sent once when a person finishes a change, after the last
   * `update:modelValue`: on release of the pointer or key, or when the thumb
   * loses focus. Not sent when the value ends where it started.
   */
  commit: [value: GhostSliderModelValue<Range>]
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

/*
 * The root has no role, so a description or validity state there reaches no
 * one. These go to every thumb instead, as the naming attributes do.
 */
const THUMB_STATE_ATTRS = [
  'aria-describedby',
  'aria-invalid',
  'aria-required',
] as const

const thumbStateAttrs = computed(() => {
  const state: Record<string, unknown> = {}
  for (const key of THUMB_STATE_ATTRS) {
    if (attrs[key] != null) {
      state[key] = attrs[key]
    }
  }
  return state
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
  formatValue: (next) => props.formatValue?.(next) ?? '',
  label: () => thumbNamingAttrs.value.label,
  ariaLabelledby: () => thumbNamingAttrs.value.ariaLabelledby,
  rangeEndLabelIds: () => rangeEndLabelHints.value,
  messages: () => configMessages.value,
  root,
  onChange: (next) => {
    // Sound narrowing: every emitted value passes through `normalizeModel`,
    // which returns a number when `range` is false and an ordered tuple when
    // it is true (see the narrowed v-model typing amendment in
    // docs/components/slider-spec.md).
    // ESLint's parser does not apply the SFC `generic` attribute to `emit`, so
    // it reports this cast as unnecessary. vue-tsc needs it.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above
    emit('update:modelValue', next as GhostSliderModelValue<Range>)
  },
  onCommit: (next) => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above
    emit('commit', next as GhostSliderModelValue<Range>)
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
  for (const key of THUMB_STATE_ATTRS) {
    Reflect.deleteProperty(passthrough, key)
  }
  // GhostFieldControl slot props that are not HTML attributes of the root.
  delete passthrough['invalid']
  delete passthrough['required']
  delete passthrough['class']
  delete passthrough['style']
  return {
    ...base,
    ...passthrough,
    class: extraClass ? [base.class, extraClass] : base.class,
    // Display and size stay out of the inline style, which outranks every
    // stylesheet rule, so an author class or media query can resize or hide
    // the root (see the author CSS amendment in
    // docs/components/slider-spec.md). Only structure is inline: the rail's
    // positioning context, and layout containment, which makes the root its
    // own formatting context whatever `display` it gets. That keeps the
    // sizing float and clear below inside the slider, so an outside float
    // neither stretches the root nor moves its contents; a `block` root sits
    // beside such a float, as the inline-block root used to. Layout
    // containment changes no size and clips nothing. The array form also
    // parses a string consumer style, so it merges too.
    style: normalizeStyle([
      { position: 'relative', contain: 'layout' },
      attrs.style,
    ]),
  }
})

/*
 * The default size, given as content instead of a root size. Rail, track and
 * thumbs are absolutely positioned, so without content the root would collapse
 * to no height. Being content, the default yields to any `inline-size` or
 * `block-size` an author sets on the root, and the 100% caps keep it from
 * overflowing a root sized smaller than the default. In shrink-to-fit layouts
 * (a flex row, `inline-block`) it still gives the root the 12rem length.
 *
 * Two empty boxes split the axes so default-slot content (a visible label)
 * still starts at the top of the root and shares its box, as it did when the
 * size was inline:
 * - a zero-width float before the slot holds the block-axis default; text
 *   flows beside it, so it displaces nothing;
 * - a zero-height block after the slot holds the inline-axis default and
 *   clears the float, so an unstyled root still grows to the float's height.
 *   Layout containment on the root keeps both inside the slider: without it
 *   a `block` root would neither contain the float nor stop the clear from
 *   reaching floats outside it.
 * The themed recipe's content width (ghost-slider.css) uses the same length.
 */
const sizerBlockStyle = computed(() => ({
  float: 'left' as const,
  inlineSize: '0',
  blockSize: props.orientation === 'vertical' ? '12rem' : '2.5rem',
  maxBlockSize: '100%',
  pointerEvents: 'none' as const,
}))

const sizerInlineStyle = computed(() => ({
  display: 'block',
  clear: 'both' as const,
  inlineSize: props.orientation === 'vertical' ? '2.5rem' : '12rem',
  maxInlineSize: '100%',
  blockSize: '0',
  pointerEvents: 'none' as const,
}))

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
        v-bind="{ ...thumbStateAttrs, ...thumb }"
      />
    </div>
    <div aria-hidden="true" :style="sizerBlockStyle" />
    <slot />
    <div aria-hidden="true" :style="sizerInlineStyle" />
    <template v-if="rangeEndLabelHints">
      <GhostVisuallyHidden :id="minimumEndLabelId">{{
        configMessages?.minimum ?? 'minimum'
      }}</GhostVisuallyHidden>
      <GhostVisuallyHidden :id="maximumEndLabelId">{{
        configMessages?.maximum ?? 'maximum'
      }}</GhostVisuallyHidden>
    </template>
    <input v-if="inputProps[0]" ref="formInput0" v-bind="inputProps[0]" />
    <input v-if="inputProps[1]" v-bind="inputProps[1]" />
  </div>
</template>
