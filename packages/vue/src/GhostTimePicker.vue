<script setup lang="ts">
import type { Time } from '@internationalized/date'
import { computed, provide, shallowRef, watch } from 'vue'

import type {
  GhostControlError,
  GhostFieldErrorBridge,
} from './control-error-bridge'
import { useNativeFormReset } from './form-reset'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import {
  ghostTimePickerContextKey,
  type GhostTimePickerErrorCode,
  type GhostTimePickerHourCycle,
  type GhostTimePickerMessages,
  type GhostTimePickerSlotProps,
  type GhostTimePickerValue,
} from './ghost-time-picker'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'
import { isPickerTime, toIsoTime } from './time-picker-value'
import { useGhostId } from './use-ghost-id'
import { useGhostTimePicker } from './use-ghost-time-picker'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostTimePicker',
    'GhostTimePickerInput or GhostTimePickerContent',
  )
}

// Explicit `undefined` keeps an omitted `modelValue` or `open` uncontrolled.
const props = withDefaults(
  defineProps<{
    /** Controlled value. `undefined` is uncontrolled, `null` is empty. */
    modelValue?: GhostTimePickerValue | undefined
    /** Initial uncontrolled value and form-reset target. */
    defaultValue?: GhostTimePickerValue
    /** Controlled list visibility. */
    open?: boolean | undefined
    /** Initial uncontrolled list visibility. */
    defaultOpen?: boolean
    /** Earliest time, inclusive. */
    minValue?: Time | undefined
    /** Latest time, inclusive. Before `minValue`, the range runs through midnight. */
    maxValue?: Time | undefined
    /** Allowed minutes between values, from 1 to 720. */
    step?: number
    /** Minutes between times in the list. */
    listStep?: number
    /** Marks single times unavailable. Synchronous and pure. */
    isTimeDisabled?: ((time: Time) => boolean) | undefined
    /**
     * Text format and accepted AM/PM words. When not set, the nearest
     * `GhostConfigProvider` decides, then `'en-US'`.
     */
    locale?: string | undefined
    /** 12-hour or 24-hour text. Omitted, the locale decides. */
    hourCycle?: GhostTimePickerHourCycle | undefined
    /** Blocks all interaction and closes the list. */
    disabled?: boolean
    /** Keeps the text focusable, but prevents editing and opening. */
    readonly?: boolean
    /** Native required constraint. */
    required?: boolean
    /** Consumer-owned validity. */
    invalid?: boolean
    /** Name of the hidden input that submits `HH:mm`. */
    name?: string | undefined
    /** ID of the owner form when it is not an ancestor. */
    form?: string | undefined
    /** Reactive overrides. Omitted entries use the English defaults. */
    messages?: Partial<GhostTimePickerMessages> | undefined
  }>(),
  {
    modelValue: undefined,
    defaultValue: null,
    open: undefined,
    defaultOpen: false,
    minValue: undefined,
    maxValue: undefined,
    step: 1,
    listStep: 30,
    isTimeDisabled: undefined,
    locale: undefined,
    hourCycle: undefined,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    name: undefined,
    form: undefined,
    messages: undefined,
  },
)

const emit = defineEmits<{
  /** A different time was committed, or the picker was emptied. */
  'update:modelValue': [value: GhostTimePickerValue]
  /** The list asks to open or close. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  default(props: GhostTimePickerSlotProps): unknown
}>()

const resolvedLocale = useConfigLocale(props)
const configMessages = useConfigMessages('timePicker', () => props.messages)

const picker = useGhostTimePicker({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  step: () => props.step,
  listStep: () => props.listStep,
  isTimeDisabled: () => props.isTimeDisabled,
  locale: resolvedLocale,
  hourCycle: () => props.hourCycle,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  invalid: () => props.invalid,
  messages: configMessages,
  onValueChange: (value) => {
    emit('update:modelValue', value)
  },
  onOpenChange: (open) => {
    emit('update:open', open)
  },
})

const contentId = useGhostId('ghost-time-picker-content')
const errorId = useGhostId('ghost-time-picker-error')
const hiddenInput = shallowRef<HTMLInputElement | null>(null)
const inputElement = shallowRef<HTMLInputElement | null>(null)
const triggerElement = shallowRef<HTMLElement | null>(null)
const contentElement = shallowRef<HTMLElement | null>(null)
const contentCount = shallowRef(0)
const resetVersion = shallowRef(0)

/** Only the committed value is submitted, never the draft. */
const submittedValue = computed(() =>
  isPickerTime(picker.value.value) ? toIsoTime(picker.value.value) : '',
)

useNativeFormReset(
  () => hiddenInput.value,
  () => {
    picker.applyFormReset()
    resetVersion.value += 1
  },
)

function handleFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget
  const parts = [inputElement, triggerElement, contentElement]
  if (
    next instanceof Node &&
    parts.some((part) => part.value?.contains(next))
  ) {
    return
  }
  picker.commitText()
  picker.close()
}

// ---------------------------------------------------------------------------
// Errors in the surrounding field and form, by the date picker's rules (its
// spec, "Field and form error flow amendment")

/** The form also checks these, so its own messages win over them. */
const VALUE_CODES: ReadonlySet<GhostTimePickerErrorCode> = new Set([
  'required',
  'external-invalid',
])

const hostField = shallowRef<GhostFieldErrorBridge | null>(null)
const isExempt = computed(
  () => picker.isDisabled.value || picker.isReadonly.value,
)
const fieldErrors = computed<GhostControlError[]>(() =>
  isExempt.value
    ? []
    : picker.errors.value.map((error) => ({
        message: error.message,
        kind: VALUE_CODES.has(error.code) ? 'value' : 'draft',
      })),
)

watch(
  hostField,
  (field, _previous, onCleanup) => {
    if (!field) return
    onCleanup(
      field.register({
        errors: () => fieldErrors.value,
        markAttempted() {
          if (!isExempt.value) picker.markValidationAttempted()
        },
        clearAttempted: picker.clearValidationAttempted,
      }),
    )
  },
  // Sync, so errors leave the field in the tick that the picker unmounts.
  { immediate: true, flush: 'sync' },
)

/** Errors that the field does not show, so the input describes them itself. */
const ownErrors = computed(() =>
  hostField.value?.showsErrors.value && !isExempt.value
    ? []
    : picker.errors.value,
)

provide(ghostTimePickerContextKey, {
  ...picker,
  canRevert: picker.pending,
  contentId,
  errorId,
  form: computed(() => props.form),
  hasContent: computed(() => contentCount.value > 0),
  registerContent() {
    contentCount.value += 1
    return () => {
      contentCount.value -= 1
    }
  },
  inputElement,
  triggerElement,
  contentElement,
  resetVersion,
  handleFocusOut,
  setHostField(field) {
    hostField.value = field
  },
  describesErrors: computed(() => ownErrors.value.length > 0),
})
</script>

<template>
  <slot
    :value="picker.value.value"
    :open="picker.isOpen.value"
    :pending="picker.pending.value"
    :errors="picker.errors.value"
    :clear="picker.clear"
    :open-list="picker.openList"
    :close="picker.close"
  />
  <input
    ref="hiddenInput"
    type="hidden"
    :name="name"
    :value="submittedValue"
    :form="form"
    :disabled="disabled || undefined"
    data-ghost-time-picker-value=""
  />
  <span
    :id="errorId"
    :style="visuallyHiddenStyle"
    data-part="error-description"
    >{{ ownErrors.map((error) => error.message).join(' ') }}</span
  >
</template>
