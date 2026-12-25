import { computed, shallowRef, toValue, watch, type ComputedRef } from 'vue'

import { logGhostCode } from './dev-codes'
import {
  defaultTimePickerMessages,
  type GhostTimePickerError,
  type GhostTimePickerErrorCode,
  type GhostTimePickerMessages,
  type GhostTimePickerOption,
  type GhostTimePickerValue,
  type UseGhostTimePickerOptions,
  type UseGhostTimePickerReturn,
} from './ghost-time-picker'
import { getTimeText, type Minutes } from './time-picker-text'
import {
  findConfigurationProblem,
  fromMinutes,
  isPickerTime,
  TimeRange,
  toMinutes,
} from './time-picker-value'
import { useControllableState } from './use-controllable-state'

const EXAMPLE_TIME: Minutes = 14 * 60 + 30

/** A checked text: its time, or the reason it cannot be committed. */
type CheckedText =
  | { minutes: Minutes; error?: undefined }
  | { minutes?: undefined; error: GhostTimePickerError }

/** Picker state plus what only a root that wraps it uses. */
export interface GhostTimePickerState {
  state: UseGhostTimePickerReturn
  /** The time in the input, or `null` while it is not an allowed one. */
  readMinutes: ComputedRef<Minutes | null>
  /** A time as the input shows it. */
  formatTime: (minutes: Minutes) => string
}

/** What a root that wraps this state can change. */
export interface GhostTimePickerStateOverrides {
  /** Replaces the committed value as the key whose change drops a draft. */
  draftKey?: () => unknown
  /** Disables a time in the list only. The root checks typed times itself. */
  isOptionDisabled?: (minutes: Minutes) => boolean
  /** Keeps the list closed. */
  isBlocked?: () => boolean
}

/**
 * Value, draft text, rules and list of a time picker. The draft and the value
 * are separate: text that is not an allowed time never replaces the value, and
 * is never cleared, clamped or rounded.
 */
export function useGhostTimePicker(
  options: UseGhostTimePickerOptions = {},
): UseGhostTimePickerReturn {
  return createGhostTimePickerState(options).state
}

/** Shared implementation behind {@link useGhostTimePicker}. */
export function createGhostTimePickerState(
  options: UseGhostTimePickerOptions = {},
  overrides: GhostTimePickerStateOverrides = {},
): GhostTimePickerState {
  // Captured once: a form reset restores the initial default.
  const resetValue = toValue(options.defaultValue) ?? null

  const value = useControllableState<GhostTimePickerValue>({
    prop: () => toValue(options.modelValue),
    defaultValue: resetValue,
    onChange: (next) => {
      options.onValueChange?.(next)
    },
  })
  const requestedOpen = useControllableState<boolean>({
    prop: () => toValue(options.open),
    defaultValue: toValue(options.defaultOpen) ?? false,
    onChange: (next) => {
      options.onOpenChange?.(next)
    },
  })

  const isDisabled = computed(() => Boolean(toValue(options.disabled)))
  const isReadonly = computed(() => Boolean(toValue(options.readonly)))
  const isRequired = computed(() => Boolean(toValue(options.required)))
  const isEditable = computed(() => !isDisabled.value && !isReadonly.value)
  const step = computed(() => toValue(options.step) ?? 1)

  const messages = computed<GhostTimePickerMessages>(() => ({
    ...defaultTimePickerMessages,
    ...toValue(options.messages),
  }))
  const timeText = computed(() =>
    getTimeText(toValue(options.locale) ?? 'en-US', toValue(options.hourCycle)),
  )
  const range = computed(
    () =>
      new TimeRange(
        toValue(options.minValue),
        toValue(options.maxValue),
        step.value,
      ),
  )

  const configurationProblem = computed(() =>
    findConfigurationProblem({
      step: step.value,
      minValue: toValue(options.minValue),
      maxValue: toValue(options.maxValue),
      value: value.value,
    }),
  )
  if (process.env.NODE_ENV !== 'production') {
    watch(
      configurationProblem,
      (problem) => {
        if (problem) logGhostCode('GHOST175', { problem })
      },
      { immediate: true },
    )
  }

  const canOpen = computed(
    () =>
      isEditable.value &&
      configurationProblem.value === null &&
      !overrides.isBlocked?.(),
  )
  const isOpen = computed(() => requestedOpen.value && canOpen.value)

  /** Text being edited; `undefined` shows the committed time. */
  const draft = shallowRef<string>()
  /** The text of the last failed commit. Its error stays while typing. */
  const rejectedText = shallowRef<string>()
  /** The time that the arrow keys moved to. */
  const movedTo = shallowRef<Minutes | null>(null)
  const isValidationAttempted = shallowRef(false)

  // ---------------------------------------------------------------------------
  // Rules

  function errorOf(
    code: GhostTimePickerErrorCode,
    message: string,
  ): GhostTimePickerError {
    return { code, message }
  }

  function configurationError(): GhostTimePickerError {
    return errorOf('configuration', 'This time picker is misconfigured.')
  }

  function outOfRangeError(): GhostTimePickerError {
    const { min, max } = range.value
    return errorOf(
      'out-of-range',
      messages.value.outOfRange(
        min && timeText.value.format(toMinutes(min)),
        max && timeText.value.format(toMinutes(max)),
      ),
    )
  }

  function stepError(minutes: Minutes): GhostTimePickerError {
    const example = timeText.value.format(range.value.nextOnStep(minutes))
    return errorOf('step', messages.value.step(step.value, example))
  }

  function isUnavailable(minutes: Minutes): boolean {
    return Boolean(toValue(options.isTimeDisabled)?.(fromMinutes(minutes)))
  }

  /** The step and availability of a time that is in range. */
  function findTimeError(minutes: Minutes): GhostTimePickerError | null {
    if (!range.value.isOnStep(minutes)) return stepError(minutes)
    return isUnavailable(minutes)
      ? errorOf('unavailable', messages.value.unavailable)
      : null
  }

  function readInRange(text: string): readonly Minutes[] {
    return timeText.value
      .read(text)
      .filter((minutes) => range.value.includes(fromMinutes(minutes)))
  }

  function checkText(text: string): CheckedText {
    if (configurationProblem.value) return { error: configurationError() }
    if (timeText.value.read(text).length === 0) {
      const example = timeText.value.format(EXAMPLE_TIME)
      return { error: errorOf('parse', messages.value.parse(example)) }
    }
    const [minutes, afternoon] = readInRange(text)
    if (minutes === undefined) return { error: outOfRangeError() }
    if (afternoon !== undefined) {
      // Only the range can decide which half of the day is meant. A time that
      // is off step or booked must not turn 2:30 into the other 2:30.
      const isOffStep =
        !range.value.isOnStep(minutes) && !range.value.isOnStep(afternoon)
      return {
        error: isOffStep
          ? stepError(minutes)
          : errorOf('day-period', messages.value.dayPeriod),
      }
    }
    const error = findTimeError(minutes)
    return error ? { error } : { minutes }
  }

  // ---------------------------------------------------------------------------
  // Text and errors

  const committedText = computed(() =>
    isPickerTime(value.value)
      ? timeText.value.format(toMinutes(value.value))
      : '',
  )
  const text = computed(() => draft.value ?? committedText.value)
  const pending = computed(() => text.value !== committedText.value)

  // Read again when a rule changes, not only when the commit fails.
  const draftError = computed(() =>
    rejectedText.value === undefined
      ? undefined
      : checkText(rejectedText.value).error,
  )

  const committedError = computed(() => {
    if (configurationProblem.value) return configurationError()
    const current = value.value
    if (!isPickerTime(current)) return null
    return range.value.includes(current)
      ? findTimeError(toMinutes(current))
      : outOfRangeError()
  })

  const uncommittedError = computed(() =>
    pending.value && !draftError.value
      ? errorOf('uncommitted', messages.value.uncommitted)
      : null,
  )
  const externalError = computed(() =>
    toValue(options.invalid)
      ? errorOf('external-invalid', messages.value.externalInvalid)
      : null,
  )

  const errors = computed<GhostTimePickerError[]>(() => {
    const isEmpty = value.value === null && text.value === ''
    return [
      draftError.value ?? committedError.value,
      isValidationAttempted.value ? uncommittedError.value : null,
      isValidationAttempted.value && isRequired.value && isEmpty
        ? errorOf('required', messages.value.required)
        : null,
      externalError.value,
    ].filter((error) => error !== null)
  })

  // Kept in sync while typing, so that text that is not committed blocks a
  // native submit before any error is visible.
  const validityMessage = computed(() => {
    if (isDisabled.value) return ''
    const error =
      draftError.value ??
      uncommittedError.value ??
      committedError.value ??
      externalError.value
    return error?.message ?? ''
  })

  function clearDraft(): void {
    draft.value = undefined
    rejectedText.value = undefined
    movedTo.value = null
  }

  function setDraft(next: string): void {
    if (!isEditable.value) return
    draft.value = next
    movedTo.value = null
  }

  /** Emits only a different time, so seconds survive an edit to the same one. */
  function commit(minutes: Minutes | null): void {
    const current = value.value
    const currentMinutes = isPickerTime(current) ? toMinutes(current) : null
    if (minutes !== currentMinutes || (minutes === null && current !== null)) {
      value.value = minutes === null ? null : fromMinutes(minutes)
    }
    clearDraft()
  }

  function commitText(): boolean {
    if (!isEditable.value) return false
    if (!pending.value) {
      clearDraft()
      return true
    }
    if (text.value.trim() === '') {
      commit(null)
      return true
    }
    const checked = checkText(text.value)
    if (checked.error) {
      rejectedText.value = text.value
      return false
    }
    commit(checked.minutes)
    return true
  }

  // ---------------------------------------------------------------------------
  // List

  const listTimes = computed<readonly Minutes[]>(() =>
    isOpen.value ? range.value.list(toValue(options.listStep) ?? 30) : [],
  )
  const availableOptions = computed(() =>
    listTimes.value.map((minutes) => ({
      time: fromMinutes(minutes),
      text: timeText.value.format(minutes),
      disabled:
        isUnavailable(minutes) ||
        Boolean(overrides.isOptionDisabled?.(minutes)),
    })),
  )
  const listOptions = computed<GhostTimePickerOption[]>(() => {
    const current = value.value
    const selected = isPickerTime(current) ? toMinutes(current) : null
    return availableOptions.value.map((option) => ({
      ...option,
      selected: toMinutes(option.time) === selected,
    }))
  })

  function findEnabledOption(
    minutes: Minutes | null | undefined,
  ): GhostTimePickerOption | undefined {
    return listOptions.value.find(
      (option) => !option.disabled && toMinutes(option.time) === minutes,
    )
  }

  const highlightedOption = computed(() => {
    if (!isOpen.value) return undefined
    return (
      findEnabledOption(movedTo.value) ??
      findEnabledOption(checkText(text.value).minutes)
    )
  })

  /** Where the list stands without a highlight: the text's time, or the value. */
  const listPosition = computed(() => {
    const [written] = [
      ...readInRange(text.value),
      ...timeText.value.read(text.value),
    ]
    const current = value.value
    const minutes =
      written ?? (isPickerTime(current) ? toMinutes(current) : undefined)
    return minutes === undefined ? undefined : range.value.position(minutes)
  })

  function positionOf(option: GhostTimePickerOption): number {
    return range.value.position(toMinutes(option.time))
  }

  const nearestOption = computed(() => {
    const position = listPosition.value
    if (highlightedOption.value) return highlightedOption.value
    if (position === undefined) return undefined
    let nearest: GhostTimePickerOption | undefined
    let distance = Infinity
    for (const option of listOptions.value) {
      const next = Math.abs(positionOf(option) - position)
      if (next < distance) {
        nearest = option
        distance = next
      }
    }
    return nearest
  })

  function moveHighlight(direction: 1 | -1): void {
    const enabled = listOptions.value.filter((option) => !option.disabled)
    if (direction === -1) enabled.reverse()
    const from = highlightedOption.value
      ? positionOf(highlightedOption.value)
      : listPosition.value
    const next =
      from === undefined
        ? enabled[0]
        : enabled.find((option) => (positionOf(option) - from) * direction > 0)
    // Nothing further in this direction: stay at that end.
    const target = next ?? enabled.at(-1)
    movedTo.value = target ? toMinutes(target.time) : null
  }

  function openList(): void {
    if (canOpen.value) requestedOpen.value = true
  }

  function close(): void {
    movedTo.value = null
    if (requestedOpen.value) requestedOpen.value = false
  }

  function selectOption(option: GhostTimePickerOption): void {
    if (!isEditable.value || option.disabled) return
    commit(toMinutes(option.time))
    close()
  }

  function clear(): void {
    if (!isEditable.value) return
    commit(null)
    close()
  }

  function applyFormReset(): void {
    // A controlled parent owns its value, so only the draft goes.
    const isControlled = toValue(options.modelValue) !== undefined
    if (!isControlled && value.value !== resetValue) value.value = resetValue
    clearDraft()
    close()
    isValidationAttempted.value = false
  }

  // A value from the app replaces the draft. The picker's own commits have
  // already cleared it.
  watch(
    overrides.draftKey ??
      (() =>
        isPickerTime(value.value) ? value.value.toString() : value.value),
    clearDraft,
  )

  watch(canOpen, (can) => {
    if (!can) close()
  })
  watch(isOpen, () => {
    movedTo.value = null
  })

  const readMinutes = computed(() => {
    if (pending.value) return checkText(text.value).minutes ?? null
    return isPickerTime(value.value) ? toMinutes(value.value) : null
  })

  const state: UseGhostTimePickerReturn = {
    value,
    text,
    hourCycle: computed(() => timeText.value.hourCycle),
    messages,
    requestedOpen,
    isOpen,
    isDisabled,
    isReadonly,
    isRequired,
    canOpen,
    pending,
    errors,
    validityMessage,
    options: listOptions,
    highlightedOption,
    nearestOption,
    moveHighlight,
    selectOption,
    setDraft,
    commitText,
    revertText: clearDraft,
    markValidationAttempted: () => {
      isValidationAttempted.value = true
    },
    clearValidationAttempted: () => {
      isValidationAttempted.value = false
    },
    clear,
    openList,
    close,
    applyFormReset,
  }

  return {
    state,
    readMinutes,
    formatTime: (minutes) => timeText.value.format(minutes),
  }
}
