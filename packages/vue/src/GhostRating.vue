<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import { useNativeFormReset } from './form-reset'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  defaultGhostRatingMessages,
  type GhostRatingExposed,
  type GhostRatingItemSlotProps,
  type GhostRatingOwnProps,
} from './ghost-rating'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostRatingOwnProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    modelValue: undefined,
    defaultValue: null,
    max: 5,
    clearable: false,
    readonly: false,
    disabled: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    messages: undefined,
  },
)
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()
defineSlots<{ item?(props: GhostRatingItemSlotProps): unknown }>()

const root = useTemplateRef<HTMLElement>('root')
const ratingId = useGhostId('ghost-rating')
const groupName = computed(() => props.name ?? `${ratingId.value}-name`)

// Captured once, so a later defaultValue does not move the reset baseline.
const resetValue = props.defaultValue
const score = useControllableState<number | null>({
  prop: () => props.modelValue,
  defaultValue: resetValue,
  onChange: (value) => {
    emit('update:modelValue', value)
  },
})

const isValidMax = (max: number) =>
  Number.isInteger(max) && max >= 1 && max <= 10
const steps = computed(() => (isValidMax(props.max) ? props.max : 5))

/** The score that is shown. The supplied one is never rewritten. */
const shown = computed(() => {
  const value = score.value
  if (value === null || !Number.isFinite(value)) return null
  if (props.readonly) return Math.min(Math.max(value, 0), steps.value)
  // A form submits only whole steps, so nothing else may look like a score.
  return Number.isInteger(value) && value >= 1 && value <= steps.value
    ? value
    : null
})

const configMessages = useConfigMessages('rating', () => props.messages)
const text = computed(() => ({
  ...defaultGhostRatingMessages,
  ...configMessages.value,
}))
const valueText = computed(() =>
  shown.value === null
    ? text.value.empty
    : text.value.valueLabel(shown.value, steps.value),
)

const hovered = shallowRef<number | null>(null)
const preview = computed(() =>
  props.disabled || props.readonly || hovered.value === null
    ? null
    : Math.min(hovered.value, steps.value),
)
const marks = computed(() =>
  Array.from({ length: steps.value }, (_, index): GhostRatingItemSlotProps => {
    const fill = (preview.value ?? shown.value ?? 0) - index
    return {
      value: index + 1,
      // Rounded, because 3.7 - 3 is not 0.7 in floating point.
      fill: Math.round(Math.min(Math.max(fill, 0), 1) * 1000) / 1000,
      preview: preview.value !== null,
    }
  }),
)

const radios = () =>
  Array.from(
    root.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [],
  )

/** Matches the radios to the score after a refused change, a clear or a reset. */
function syncRadios(): void {
  for (const radio of radios()) {
    const checked = Number(radio.value) === shown.value
    if (radio.checked !== checked) radio.checked = checked
  }
}

function setScore(value: number | null): void {
  score.value = value
  void nextTick(syncRadios)
}

function clear(): void {
  // The pointer is still over the mark, and a preview would hide the change.
  hovered.value = null
  setScore(null)
}

function onChoose(event: Event, value: number): void {
  // Chromium also reports a change when a clear unchecked the clicked radio.
  if ((event.target as HTMLInputElement).checked) setScore(value)
}

function onRadioClick(value: number): void {
  // The click comes before the change, so the score is still the previous one.
  if (props.clearable && shown.value === value) clear()
}

function onPointerEnter(event: PointerEvent, value: number): void {
  if (event.pointerType !== 'touch') hovered.value = value
}

// Only Firefox clicks a checked radio on Space, so the key clears by itself.
let isSpaceClearing = false

function onRadioKeydown(event: KeyboardEvent, value: number): void {
  if (
    !props.clearable ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  if (event.key === ' ') {
    if (!event.repeat) isSpaceClearing = shown.value === value
    if (isSpaceClearing) event.preventDefault()
  } else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    clear()
  } else if (steps.value === 1 && event.key.startsWith('Arrow')) {
    // Firefox clicks the only radio again, which would clear it.
    event.preventDefault()
  }
}

function onRadioKeyup(event: KeyboardEvent): void {
  if (event.key !== ' ' || !isSpaceClearing) return
  isSpaceClearing = false
  event.preventDefault()
  clear()
}

watch([shown, steps], syncRadios, { flush: 'post' })

watch(
  () => props.readonly,
  (readonly) => {
    // Before the render that removes the radios, one of which can have focus.
    const element = root.value
    if (readonly && element?.contains(element.ownerDocument.activeElement))
      void nextTick(() => {
        element.focus({ preventScroll: true })
      })
  },
)

useNativeFormReset(
  () => root.value?.querySelector('input') ?? null,
  () => {
    setScore(resetValue)
  },
)

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.max,
    (max) => {
      if (!isValidMax(max)) logGhostCode('GHOST192', { max: String(max) })
    },
    { immediate: true },
  )
  watch(
    [score, steps, () => props.readonly],
    ([value, max, readonly]) => {
      if (
        value === null ||
        (readonly ? Number.isFinite(value) : shown.value !== null)
      )
        return
      logGhostCode('GHOST193', { value: String(value), max: String(max) })
    },
    { immediate: true },
  )
}

const state = computed(() => {
  if (props.disabled) return 'disabled'
  if (props.readonly) return 'readonly'
  return props.invalid ? 'invalid' : undefined
})

defineExpose<GhostRatingExposed>({
  get element() {
    return root.value
  },
  focus(options) {
    const inputs = radios()
    ;(inputs.find((radio) => radio.checked) ?? inputs[0])?.focus(options)
  },
  blur() {
    radios()
      .find((radio) => radio === radio.ownerDocument.activeElement)
      ?.blur()
  },
})
</script>

<template>
  <div
    ref="root"
    v-bind="{
      ...$attrs,
      ...(readonly
        ? {
            role: 'img',
            tabindex: -1,
            ...($attrs['aria-labelledby']
              ? {
                  'aria-labelledby': `${$attrs['aria-labelledby']} ${ratingId}-value`,
                }
              : {
                  'aria-label': [$attrs['aria-label'], valueText]
                    .filter(Boolean)
                    .join(', '),
                }),
          }
        : {
            role: 'radiogroup',
            ...(required && { 'aria-required': 'true' }),
            ...(invalid && { 'aria-invalid': 'true' }),
            ...(disabled && { 'aria-disabled': 'true' }),
          }),
    }"
    class="ghost-rating"
    data-part="root"
    :data-state="state"
    :data-preview="preview === null ? undefined : ''"
    @pointerleave="hovered = null"
  >
    <template v-if="readonly">
      <span
        v-for="mark in marks"
        :key="mark.value"
        data-part="item"
        aria-hidden="true"
        :style="{ '--ghost-rating-fill': mark.fill }"
      >
        <span data-part="indicator"><slot name="item" v-bind="mark" /></span>
      </span>
      <span :id="`${ratingId}-value`" hidden>{{ valueText }}</span>
      <input
        type="hidden"
        :name="name"
        :form="form"
        :value="score ?? ''"
        :disabled="disabled || shown === null"
      />
    </template>
    <template v-else>
      <label
        v-for="mark in marks"
        :key="mark.value"
        data-part="item"
        :style="{ '--ghost-rating-fill': mark.fill }"
        @pointerenter="onPointerEnter($event, mark.value)"
      >
        <input
          type="radio"
          data-part="control"
          :name="groupName"
          :form="form"
          :value="mark.value"
          :checked="mark.value === shown"
          :disabled="disabled"
          :required="required"
          :aria-label="text.valueLabel(mark.value, steps)"
          @change="onChoose($event, mark.value)"
          @click="onRadioClick(mark.value)"
          @keydown="onRadioKeydown($event, mark.value)"
          @keyup="onRadioKeyup"
          @blur="isSpaceClearing = false"
        />
        <span data-part="indicator" aria-hidden="true"
          ><slot name="item" v-bind="mark"
        /></span>
      </label>
    </template>
  </div>
</template>
