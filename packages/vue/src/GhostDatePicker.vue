<script
  setup
  lang="ts"
  generic="Mode extends GhostDatePickerSelectionMode = 'single'"
>
import type { CalendarDate } from '@internationalized/date'
import { computed, nextTick, provide, shallowRef, watch } from 'vue'

import type {
  GhostControlError,
  GhostControlErrorSource,
  GhostFieldErrorBridge,
} from './control-error-bridge'
import { isPickerDate, isPickerRange, toIsoDate } from './date-picker-value'
import { useNativeFormReset } from './form-reset'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import {
  ghostDatePickerContextKey,
  type GhostDatePickerContext,
  type GhostDatePickerError,
  type GhostDatePickerErrorCode,
  type GhostDatePickerFormat,
  type GhostDatePickerMessages,
  type GhostDatePickerModelValue,
  type GhostDatePickerParse,
  type GhostDatePickerPart,
  type GhostDatePickerSelectionMode,
  type GhostDatePickerValidateRange,
  type GhostDatePickerValue,
  type GhostDatePickerWeekday,
} from './ghost-date-picker'
import { createGhostDatePickerState } from './use-ghost-date-picker'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'

// GhostDatePicker renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostDatePicker',
    'GhostDatePickerInput or GhostDatePickerContent',
  )
}

// Explicit `undefined` defaults keep omitted `modelValue` / `open` uncontrolled
// instead of letting Vue coerce booleans to `false`.
const props = withDefaults(
  defineProps<{
    /**
     * `'single'` or `'range'`; fixed for the instance (remount with a new
     * `key`). Sets the `update:modelValue` payload: a `CalendarDate`, or
     * `{ start, end }` in range mode, and `null` when cleared.
     */
    // The SFC compiler reads the runtime type from the union, not from `Mode`.
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    selectionMode?: Mode & GhostDatePickerSelectionMode
    /** Controlled committed value; `undefined` is uncontrolled, `null` is controlled empty. */
    modelValue?: GhostDatePickerValue | undefined
    /** Initial uncontrolled value and uncontrolled form-reset target. */
    defaultValue?: GhostDatePickerValue
    /** Controlled requested open state. */
    open?: boolean | undefined
    /** Initial uncontrolled open state. */
    defaultOpen?: boolean
    /** Inclusive lower bound. */
    minValue?: CalendarDate | undefined
    /** Inclusive upper bound. */
    maxValue?: CalendarDate | undefined
    /** Unavailable endpoint dates (focusable, not selectable). */
    isDateDisabled?: ((date: CalendarDate) => boolean) | undefined
    /** Whole-range business validation returning an error message or `null`. */
    validateRange?: GhostDatePickerValidateRange | undefined
    /**
     * Locale for dates. When not set, the nearest `GhostConfigProvider` decides,
     * then `'en-US'`.
     */
    locale?: string | undefined
    /** Week start override (Sunday = `0`). */
    weekStartsOn?: GhostDatePickerWeekday | undefined
    /** Explicit current date for SSR-safe "today" styling and focus fallback. */
    today?: CalendarDate | undefined
    /** Month shown when the picker opens empty. */
    defaultVisibleMonth?: CalendarDate | undefined
    /** Synchronous parser; defaults to strict ISO `YYYY-MM-DD`. */
    parse?: GhostDatePickerParse | undefined
    /** Synchronous display formatter; defaults to ISO `YYYY-MM-DD`. */
    format?: GhostDatePickerFormat | undefined
    /** Blocks all interaction and closes the calendar. */
    disabled?: boolean
    /** Keeps text focusable and selectable but prevents editing, clearing, and opening. */
    readonly?: boolean
    /** Native required constraint on an empty committed value. */
    required?: boolean
    /** Consumer-supplied invalid state (`external-invalid`). */
    invalid?: boolean
    /** Form name: `name` (single) or `name[start]` / `name[end]` (range). */
    name?: string | undefined
    /** Range start submission name override. */
    startName?: string | undefined
    /** Range end submission name override. */
    endName?: string | undefined
    /** External `<form>` id for submission, validation, and reset. */
    form?: string | undefined
    /** Built-in text of the picker and its parts. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. */
    messages?: Partial<GhostDatePickerMessages> | undefined
    /** Format description linked to every input. Wins over `messages.formatHint`. */
    formatHint?: string | undefined
    /** Replaces error messages by code. `error.message` holds the text from `messages`. */
    validationMessage?: ((error: GhostDatePickerError) => string) | undefined
  }>(),
  {
    // The generic default is `'single'` too; only the type needs help.
    selectionMode: 'single' as never,
    modelValue: undefined,
    defaultValue: null,
    open: undefined,
    defaultOpen: false,
    minValue: undefined,
    maxValue: undefined,
    isDateDisabled: undefined,
    validateRange: undefined,
    locale: undefined,
    weekStartsOn: undefined,
    today: undefined,
    defaultVisibleMonth: undefined,
    parse: undefined,
    format: undefined,
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    name: undefined,
    startName: undefined,
    endName: undefined,
    form: undefined,
    messages: undefined,
    formatHint: undefined,
    validationMessage: undefined,
  },
)

const emit = defineEmits<{
  /** Valid committed value proposal. Equal values are not re-emitted. */
  'update:modelValue': [value: GhostDatePickerModelValue<Mode>]
  /** Open-state proposal. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  default?(props: {
    value: GhostDatePickerValue
    open: boolean
    pending: boolean
    errors: GhostDatePickerError[]
    commit(value: GhostDatePickerModelValue<Mode>): boolean
    clear: () => void
    openCalendar: () => void
    close: () => void
  }): unknown
}>()

const resolvedLocale = useConfigLocale(props)
const messages = useConfigMessages('datePicker', () => props.messages)
const formatHint = computed(
  () => props.formatHint ?? messages.value?.formatHint ?? 'YYYY-MM-DD',
)

const { state: picker, clearValidationAttempted } = createGhostDatePickerState({
  selectionMode: () => props.selectionMode,
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  isDateDisabled: () => props.isDateDisabled,
  validateRange: () => props.validateRange,
  locale: resolvedLocale,
  weekStartsOn: () => props.weekStartsOn,
  today: () => props.today,
  defaultVisibleMonth: () => props.defaultVisibleMonth,
  parse: () => props.parse,
  format: () => props.format,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  invalid: () => props.invalid,
  messages,
  formatHint,
  validationMessage: () => props.validationMessage,
  onValueChange: (next) => {
    // Sound: every commit is checked against the mode's shape, and a reset to
    // a default of the other shape commits `null`.
    emit('update:modelValue', next as GhostDatePickerModelValue<Mode>)
  },
  onOpenChange: (next) => {
    emit('update:open', next)
  },
})

const contentId = useGhostId('ghost-date-picker-content')
const hintId = useGhostId('ghost-date-picker-hint')
const summaryId = useGhostId('ghost-date-picker-summary')
const errorIds = {
  single: useGhostId('ghost-date-picker-error'),
  start: useGhostId('ghost-date-picker-start-error'),
  end: useGhostId('ghost-date-picker-end-error'),
}

const inputs = shallowRef<
  Partial<Record<GhostDatePickerPart, HTMLInputElement>>
>({})
const triggerElement = shallowRef<HTMLElement | null>(null)
const summaryElement = shallowRef<HTMLElement | null>(null)
const startHidden = shallowRef<HTMLInputElement | null>(null)
const calendarFocus: GhostDatePickerContext['calendarFocus'] = shallowRef(null)
const resetVersion = shallowRef(0)

// The open dialog's error summary appears only after a native `invalid`
// event while the modal is open, and disappears with the dialog.
const summaryRequested = shallowRef(false)
watch(picker.isOpen, (open) => {
  if (!open) {
    summaryRequested.value = false
  }
})
const summaryErrors = computed(() =>
  summaryRequested.value && picker.isOpen.value ? picker.errors.value : [],
)

/**
 * While the modal is open the inputs sit in the inert background, so the
 * browser cannot focus them to show its validation bubble. Cancel that default
 * and move focus to the in-dialog error summary instead. Submission stays
 * blocked because the inputs remain invalid.
 */
function onInputInvalid(event: Event): void {
  picker.markValidationAttempted()
  if (!picker.isOpen.value) {
    return
  }
  event.preventDefault()
  summaryRequested.value = true
  void nextTick(() => {
    summaryElement.value?.focus({ preventScroll: true })
  })
}

useNativeFormReset(
  () =>
    startHidden.value ??
    inputs.value.single ??
    inputs.value.start ??
    inputs.value.end ??
    null,
  () => {
    picker.applyFormReset()
    resetVersion.value += 1
  },
)

function isoOf(date: CalendarDate | undefined): string {
  return date ? toIsoDate(date) : ''
}

/** Hidden inputs serialize only the committed value, never drafts. */
const hiddenInputs = computed(() => {
  const current = picker.value.value
  const disabled = props.disabled || undefined
  if (props.selectionMode === 'single') {
    return [
      {
        key: 'single',
        name: props.name,
        value: isPickerDate(current) ? toIsoDate(current) : '',
      },
    ].map((entry) => ({ ...entry, form: props.form, disabled }))
  }
  const range = isPickerRange(current) ? current : undefined
  return [
    {
      key: 'start',
      name:
        props.startName ?? (props.name ? `${props.name}[start]` : undefined),
      value: isoOf(range?.start),
    },
    {
      key: 'end',
      name: props.endName ?? (props.name ? `${props.name}[end]` : undefined),
      value: isoOf(range?.end),
    },
  ].map((entry) => ({ ...entry, form: props.form, disabled }))
})

const descriptionParts = computed<GhostDatePickerPart[]>(() =>
  props.selectionMode === 'single' ? ['single'] : ['start', 'end'],
)

// ---------------------------------------------------------------------------
// Field and form error flow (spec amendment FE1–FE4)

/**
 * Codes describing the text or value on screen, which a form schema cannot
 * see. They take precedence over form messages in the host field (FE2); the
 * remaining codes (`required`, `external-invalid`) describe the value the form
 * also checks, so form messages win over them.
 */
const DRAFT_CODES: ReadonlySet<GhostDatePickerErrorCode> = new Set([
  'parse',
  'incomplete',
  'min',
  'max',
  'unavailable',
  'range-order',
  'range-validation',
  'uncommitted',
  'configuration',
])

/** Host field of each part's input, set by the inputs. */
const hostFields = shallowRef<
  Partial<Record<GhostDatePickerPart, GhostFieldErrorBridge>>
>({})

function setHostField(
  part: GhostDatePickerPart,
  bridge: GhostFieldErrorBridge | null,
): void {
  if ((hostFields.value[part] ?? null) === bridge) {
    return
  }
  const next: Partial<Record<GhostDatePickerPart, GhostFieldErrorBridge>> = {}
  for (const key of ['single', 'start', 'end'] as const) {
    const current = key === part ? bridge : hostFields.value[key]
    if (current) {
      next[key] = current
    }
  }
  hostFields.value = next
}

/**
 * The part whose host field receives `error`, or `null` when it does not flow.
 * A range-scoped error goes to the start field only (or the end field when the
 * start input is not bridged): the start input comes first in DOM order, so
 * focus after a failed submit lands on the field that holds the reason, and
 * only one field announces it.
 */
function routeOf(error: GhostDatePickerError): GhostDatePickerPart | null {
  // Disabled and readonly pickers are exempt, matching native constraint
  // validation. Calendar-only errors describe calendar progress, not the form
  // value, and stay announced inside the dialog.
  if (
    picker.isDisabled.value ||
    picker.isReadonly.value ||
    error === picker.calendarError.value
  ) {
    return null
  }
  const fields = hostFields.value
  if (error.part !== 'range') {
    return fields[error.part] ? error.part : null
  }
  if (fields.start) {
    return 'start'
  }
  return fields.end ? 'end' : null
}

function fieldOf(error: GhostDatePickerError): GhostFieldErrorBridge | null {
  const part = routeOf(error)
  return part ? (hostFields.value[part] ?? null) : null
}

/** Flowing errors for one host field, in slot order, once per code and part. */
function flowingErrorsFor(
  bridge: GhostFieldErrorBridge,
): readonly GhostControlError[] {
  const seen = new Set<string>()
  const result: GhostControlError[] = []
  for (const error of picker.errors.value) {
    if (fieldOf(error) !== bridge) {
      continue
    }
    const key = `${error.code}:${error.part}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    result.push({
      message: error.message,
      kind: DRAFT_CODES.has(error.code) ? 'draft' : 'value',
    })
  }
  return result
}

function createFieldSource(
  bridge: GhostFieldErrorBridge,
): GhostControlErrorSource {
  return {
    errors: () => flowingErrorsFor(bridge),
    markAttempted() {
      // Matches the native `invalid` event, which never fires for disabled
      // or readonly inputs.
      if (!picker.isDisabled.value && !picker.isReadonly.value) {
        picker.markValidationAttempted()
      }
    },
    clearAttempted: clearValidationAttempted,
  }
}

// One source per distinct host field. Sync flush: errors leave the field in
// the same tick an input, field, or picker unmounts.
watch(
  () => [...new Set(Object.values(hostFields.value))],
  (bridges, _previous, onCleanup) => {
    const unregisters = bridges.map((bridge) =>
      bridge.register(createFieldSource(bridge)),
    )
    onCleanup(() => {
      for (const unregister of unregisters) {
        unregister()
      }
    })
  },
  { immediate: true, flush: 'sync' },
)

function describedErrorsFor(part: GhostDatePickerPart): GhostDatePickerError[] {
  const own = hostFields.value[part]
  const errors = picker.errorsFor(part)
  if (!own?.showsErrors.value) {
    return errors
  }
  // Errors this input's field already shows are described by the field's
  // error id (via GhostFieldControl); repeating them here would read twice.
  return errors.filter((error) => fieldOf(error) !== own)
}

function errorText(part: GhostDatePickerPart): string {
  return describedErrorsFor(part)
    .map((error) => error.message)
    .join('. ')
}

function setHiddenRef(key: string, element: unknown): void {
  if (key === 'single' || key === 'start') {
    startHidden.value = element instanceof HTMLInputElement ? element : null
  }
}

const context: GhostDatePickerContext = {
  ...picker,
  contentId,
  hintId,
  summaryId,
  errorId: (part) => errorIds[part].value,
  form: computed(() => props.form),
  minValue: computed(() => props.minValue),
  maxValue: computed(() => props.maxValue),
  isDateDisabled: computed(() => props.isDateDisabled),
  weekStartsOn: computed(() => props.weekStartsOn),
  today: computed(() => props.today),
  messages,
  formatHint,
  summaryErrors,
  resetVersion,
  registerInput(part, element) {
    const next: Partial<Record<GhostDatePickerPart, HTMLInputElement>> = {}
    for (const [key, value] of Object.entries(inputs.value)) {
      if (key !== part) {
        next[key as GhostDatePickerPart] = value
      }
    }
    if (element) {
      next[part] = element
    }
    inputs.value = next
  },
  inputElement: (part) => inputs.value[part] ?? null,
  openFromTrigger() {
    // Open even if the commit fails, so the calendar can correct invalid text.
    // Cancelling keeps the invalid draft.
    picker.commitText()
    picker.openCalendar()
  },
  handleFocusOut() {
    picker.commitText()
  },
  setTriggerElement(element) {
    triggerElement.value = element
  },
  triggerElement,
  setSummaryElement(element) {
    summaryElement.value = element
  },
  onInputInvalid,
  setHostField,
  describedErrorsFor,
  calendarFocus,
}

provide(ghostDatePickerContextKey, context)
</script>

<template>
  <slot
    :value="picker.value.value"
    :open="picker.isOpen.value"
    :pending="picker.pending.value"
    :errors="picker.errors.value"
    :commit="picker.commit"
    :clear="picker.clear"
    :open-calendar="picker.openCalendar"
    :close="picker.close"
  />
  <input
    v-for="hidden in hiddenInputs"
    :key="hidden.key"
    :ref="(el) => setHiddenRef(hidden.key, el)"
    type="hidden"
    :name="hidden.name"
    :value="hidden.value"
    :form="hidden.form"
    :disabled="hidden.disabled"
    data-ghost-date-picker-value=""
  />
  <span :id="hintId" :style="visuallyHiddenStyle" data-part="format-hint">{{
    formatHint
  }}</span>
  <span
    v-for="part in descriptionParts"
    :id="errorIds[part].value"
    :key="part"
    :style="visuallyHiddenStyle"
    data-part="error-description"
    >{{ errorText(part) }}</span
  >
</template>
