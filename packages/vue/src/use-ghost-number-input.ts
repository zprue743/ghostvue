import {
  computed,
  nextTick,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type WritableComputedRef,
} from 'vue'

import type { UseGhostNumberInputOptions } from './ghost-number-input'
import { isImeComposing } from './is-ime-composing'
import { useControllableState } from './use-controllable-state'
import { useHoldToRepeat, type HoldToRepeatProps } from './use-hold-to-repeat'

export interface GhostNumberInputRootProps {
  class: 'ghost-number-input'
  'data-part': 'root'
  'data-state'?: 'invalid' | 'disabled' | 'readonly'
}

export interface GhostNumberInputInputProps {
  class: 'ghost-number-input__input'
  type: 'text'
  role: 'spinbutton'
  inputMode: 'decimal'
  form: string | undefined
  value: string
  defaultValue: string | undefined
  disabled: boolean | undefined
  readonly: boolean | undefined
  required: boolean | undefined
  'aria-invalid': 'true' | undefined
  'aria-valuemin'?: number
  'aria-valuemax'?: number
  'aria-valuenow'?: number
  'aria-valuetext'?: string
  'data-part': 'input'
  onInput: (event: Event) => void
  onBlur: (event: FocusEvent) => void
  onKeydown: (event: KeyboardEvent) => void
  onFocus: (event: FocusEvent) => void
}

export interface GhostNumberInputHiddenInputProps {
  type: 'hidden'
  name: string | undefined
  value: string
  form: string | undefined
  disabled: boolean | undefined
}

export interface GhostNumberInputButtonProps extends HoldToRepeatProps {
  type: 'button'
  class: 'ghost-number-input__button'
  tabindex: -1
  disabled: boolean | undefined
  'aria-label': string
  'data-part': 'decrement' | 'increment'
  onClick: (event: MouseEvent) => void
}

type DraftParseResult =
  { kind: 'empty' } | { kind: 'invalid' } | { kind: 'valid'; value: number }

interface FormatSpec {
  supported: boolean
  decimal: string
  group: string | undefined
  primaryGroupSize: number
  secondaryGroupSize: number
  isPercent: boolean
  hasAccountingParens: boolean
  digitMap: Map<string, string>
  minusSigns: string[]
  plusSigns: string[]
  affixes: string[]
}

const BIDI_CHARS_RE = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g
const WHITESPACE_RE = /\s/
// `＋ ， － ．` and `０`–`９`, which East Asian input methods enter by default.
const FULL_WIDTH_RE = /[\uFF0B-\uFF0E\uFF10-\uFF19]/g
const SAMPLE_VALUES = [-123456789.12, 123456789.12, -1, 1, 0, 2] as const

const STEP_KEYS: Record<string, number | undefined> = {
  ArrowUp: 1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
}

const formatterCache = new Map<string, Intl.NumberFormat>()
const specCache = new Map<string, FormatSpec>()

function formatterKey(
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
): string {
  return `${locale ?? ''}::${JSON.stringify(options)}`
}

function getFormatter(
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const key = formatterKey(locale, options)
  let formatter = formatterCache.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options)
    formatterCache.set(key, formatter)
  }
  return formatter
}

function stripBidiAndTrim(text: string): string {
  return text.replace(BIDI_CHARS_RE, '').trim()
}

function buildDigitMap(
  resolvedLocale: string,
  numberingSystem: string | undefined,
): Map<string, string> {
  const map = new Map<string, string>()
  for (let i = 0; i <= 9; i += 1) {
    map.set(String(i), String(i))
  }
  const digitFormatter = getFormatter(resolvedLocale, {
    ...(numberingSystem ? { numberingSystem } : {}),
    useGrouping: false,
    maximumFractionDigits: 0,
  })
  const digits = digitFormatter
    .formatToParts(1234567890)
    .filter((part) => part.type === 'integer')
    .map((part) => part.value)
    .join('')
  const chars = Array.from(digits)
  if (chars.length === 10) {
    for (let i = 0; i < 10; i += 1) {
      const ch = chars[i]
      if (ch) map.set(ch, String((i + 1) % 10))
    }
  }
  return map
}

function getFormatSpec(
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
): FormatSpec {
  const key = formatterKey(locale, options)
  const cached = specCache.get(key)
  if (cached) return cached

  const formatter = getFormatter(locale, options)
  const resolved = formatter.resolvedOptions()
  const supported = resolved.notation === 'standard'

  const digitMap = buildDigitMap(resolved.locale, resolved.numberingSystem)

  const decimalProbe = getFormatter(resolved.locale, {
    ...(resolved.numberingSystem
      ? { numberingSystem: resolved.numberingSystem }
      : {}),
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const probeParts = decimalProbe.formatToParts(123456789.1)
  const decimal =
    probeParts.find((part) => part.type === 'decimal')?.value ?? '.'

  const samplePartsList = SAMPLE_VALUES.map((sample) =>
    formatter.formatToParts(sample),
  )

  let group: string | undefined
  const groupSizes: number[] = []
  for (const part of samplePartsList[1] ?? []) {
    if (part.type === 'group') {
      group = part.value
    } else if (part.type === 'integer') {
      groupSizes.push(Array.from(part.value).length)
    }
  }
  if (!group) {
    for (const parts of samplePartsList) {
      const found = parts.find((part) => part.type === 'group')?.value
      if (found) {
        group = found
        break
      }
    }
  }

  const primaryGroupSize =
    groupSizes.length >= 2 ? (groupSizes[groupSizes.length - 1] ?? 3) : 3
  const secondaryGroupSize =
    groupSizes.length >= 3
      ? (groupSizes[groupSizes.length - 2] ?? primaryGroupSize)
      : primaryGroupSize

  const minusSet = new Set<string>(['-'])
  const plusSet = new Set<string>(['+'])
  const affixSet = new Set<string>()
  let hasOpenParen = false
  let hasCloseParen = false
  let sawMinusOnNegative = false

  for (let i = 0; i < SAMPLE_VALUES.length; i += 1) {
    const parts = samplePartsList[i] ?? []
    const isNegativeSample = (SAMPLE_VALUES[i] ?? 0) < 0
    for (const part of parts) {
      if (part.type === 'minusSign') {
        minusSet.add(part.value)
        if (isNegativeSample) sawMinusOnNegative = true
      } else if (part.type === 'plusSign') {
        plusSet.add(part.value)
      } else if (
        part.type === 'currency' ||
        part.type === 'unit' ||
        part.type === 'percentSign' ||
        part.type === 'literal'
      ) {
        const cleaned = stripBidiAndTrim(part.value)
        if (!cleaned) continue
        if (isNegativeSample && cleaned === '(') {
          hasOpenParen = true
          continue
        }
        if (isNegativeSample && cleaned === ')') {
          hasCloseParen = true
          continue
        }
        affixSet.add(cleaned)
      }
    }
  }

  const byLengthDesc = (a: string, b: string) => b.length - a.length
  const spec: FormatSpec = {
    supported,
    decimal,
    group,
    primaryGroupSize,
    secondaryGroupSize,
    isPercent: resolved.style === 'percent',
    hasAccountingParens:
      resolved.currencySign === 'accounting' ||
      (hasOpenParen && hasCloseParen && !sawMinusOnNegative),
    digitMap,
    minusSigns: [...minusSet].sort(byLengthDesc),
    plusSigns: [...plusSet].sort(byLengthDesc),
    affixes: [...affixSet].sort(byLengthDesc),
  }

  specCache.set(key, spec)
  return spec
}

function peelAffixesAndSign(
  trimmedInput: string,
  spec: FormatSpec,
): { sign: 1 | -1; core: string } {
  let s = trimmedInput
  let sign: 1 | -1 = 1
  let seenSign = false

  if (spec.hasAccountingParens && s.startsWith('(') && s.endsWith(')')) {
    s = stripBidiAndTrim(s.slice(1, -1))
    sign = -1
    seenSign = true
  }

  const usedAffixes = new Set<string>()
  while (s.length > 0) {
    let changed = false

    if (!seenSign) {
      for (const minus of spec.minusSigns) {
        if (s.startsWith(minus)) {
          s = stripBidiAndTrim(s.slice(minus.length))
          sign = -1
          seenSign = true
          changed = true
          break
        }
        if (s.endsWith(minus)) {
          s = stripBidiAndTrim(s.slice(0, s.length - minus.length))
          sign = -1
          seenSign = true
          changed = true
          break
        }
      }
      if (changed) continue

      for (const plus of spec.plusSigns) {
        if (s.startsWith(plus)) {
          s = stripBidiAndTrim(s.slice(plus.length))
          sign = 1
          seenSign = true
          changed = true
          break
        }
        if (s.endsWith(plus)) {
          s = stripBidiAndTrim(s.slice(0, s.length - plus.length))
          sign = 1
          seenSign = true
          changed = true
          break
        }
      }
      if (changed) continue
    }

    for (const affix of spec.affixes) {
      if (usedAffixes.has(affix)) continue
      if (s.startsWith(affix)) {
        s = stripBidiAndTrim(s.slice(affix.length))
        usedAffixes.add(affix)
        changed = true
        break
      }
      if (s.endsWith(affix)) {
        s = stripBidiAndTrim(s.slice(0, s.length - affix.length))
        usedAffixes.add(affix)
        changed = true
        break
      }
    }

    if (!changed) break
  }

  return { sign, core: s }
}

function isGroupChar(ch: string, group: string | undefined): boolean {
  if (!group) return false
  if (ch === group) return true
  return WHITESPACE_RE.test(group) && WHITESPACE_RE.test(ch)
}

function parseNumericCore(core: string, spec: FormatSpec): string | null {
  if (!core) return null

  const chars = Array.from(core)
  let decimalIndex = -1
  for (let i = 0; i < chars.length; i += 1) {
    if (chars[i] === spec.decimal) {
      if (decimalIndex !== -1) return null
      decimalIndex = i
    }
  }

  const intChars = decimalIndex === -1 ? chars : chars.slice(0, decimalIndex)
  const fracChars = decimalIndex === -1 ? [] : chars.slice(decimalIndex + 1)

  const fracDigits: string[] = []
  for (const ch of fracChars) {
    const mapped = spec.digitMap.get(ch)
    if (mapped === undefined) return null
    fracDigits.push(mapped)
  }

  const intGroups: string[] = []
  let currentGroup = ''
  let sawGroupSeparator = false

  for (const ch of intChars) {
    if (isGroupChar(ch, spec.group)) {
      sawGroupSeparator = true
      if (!currentGroup) return null
      intGroups.push(currentGroup)
      currentGroup = ''
      continue
    }
    const mapped = spec.digitMap.get(ch)
    if (mapped === undefined) return null
    currentGroup += mapped
  }

  if (sawGroupSeparator) {
    if (!currentGroup) return null
    intGroups.push(currentGroup)
    if (intGroups.length < 2) return null

    const lastGroup = intGroups[intGroups.length - 1]
    if (lastGroup?.length !== spec.primaryGroupSize) return null

    for (let i = 1; i < intGroups.length - 1; i += 1) {
      if (intGroups[i]?.length !== spec.secondaryGroupSize) return null
    }

    const firstGroup = intGroups[0]
    if (
      !firstGroup ||
      firstGroup.length < 1 ||
      firstGroup.length > spec.secondaryGroupSize
    ) {
      return null
    }
  }

  const intDigits = sawGroupSeparator ? intGroups.join('') : currentGroup
  if (intDigits.length === 0 && fracDigits.length === 0) return null

  return decimalIndex === -1 ? intDigits : `${intDigits}.${fracDigits.join('')}`
}

function shiftDecimalLeft2(ascii: string): string {
  const [intPart = '', fracPart = ''] = ascii.split('.')
  const allDigits = `${intPart}${fracPart}`
  const newPos = intPart.length - 2
  if (newPos <= 0) {
    return `0.${'0'.repeat(-newPos)}${allDigits}`
  }
  return `${allDigits.slice(0, newPos)}.${allDigits.slice(newPos)}`
}

function countDecimals(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 0
  const text = value.toString().toLowerCase()
  const [mantissa = '', exponentPart] = text.split('e')
  const dot = mantissa.indexOf('.')
  const mantissaDecimals = dot === -1 ? 0 : mantissa.length - dot - 1
  const exponent = exponentPart ? Number(exponentPart) : 0
  return Math.max(0, mantissaDecimals - exponent)
}

function clampNumber(value: number, min?: number, max?: number): number {
  let next = value
  if (min !== undefined && next < min) next = min
  if (max !== undefined && next > max) next = max
  return next
}

function formatNumber(
  value: number | null,
  locale: string | undefined,
  options: Intl.NumberFormatOptions,
): string {
  if (value === null) return ''
  return getFormatter(locale, options).format(value)
}

/** Canonical string for native form submission, not the localized display. */
function formSubmitValue(value: number | null): string {
  return value === null ? '' : String(value)
}

function parseDraft(
  input: string,
  locale: string | undefined,
  formatOptions: Intl.NumberFormatOptions,
): DraftParseResult {
  const trimmed = stripBidiAndTrim(input).replace(FULL_WIDTH_RE, (char) =>
    char.normalize('NFKC'),
  )
  if (!trimmed) return { kind: 'empty' }

  const spec = getFormatSpec(locale, formatOptions)
  if (!spec.supported) return { kind: 'invalid' }

  const { sign, core } = peelAffixesAndSign(trimmed, spec)
  const ascii = parseNumericCore(core, spec)
  if (ascii === null) return { kind: 'invalid' }

  const scaled = spec.isPercent ? shiftDecimalLeft2(ascii) : ascii
  const parsed = Number(scaled)
  if (!Number.isFinite(parsed)) return { kind: 'invalid' }
  return { kind: 'valid', value: parsed === 0 ? 0 : sign * parsed }
}

/** The value one or more steps on, or `current` when the bound is behind it. */
function stepFrom(
  current: number | null,
  deltaSteps: number,
  step: number,
  min?: number,
  max?: number,
): number | null {
  const seed = current ?? min ?? 0
  const decimals = Math.min(
    100,
    Math.max(
      countDecimals(seed),
      countDecimals(step),
      countDecimals(min),
      countDecimals(max),
    ),
  )
  const next = seed + deltaSteps * step
  const clamped = clampNumber(next, min, max)
  // A supplied value may be outside the range. Clamping it on a step away from
  // the range would move it the other way.
  if (current !== null && (clamped - current) * deltaSteps <= 0) return current
  return Number(clamped.toFixed(decimals))
}

function canStep(
  current: number | null,
  direction: 1 | -1,
  step: number,
  min?: number,
  max?: number,
): boolean {
  return (
    current === null || stepFrom(current, direction, step, min, max) !== current
  )
}

/**
 * Locale-aware spinbutton bindings: numeric model, bounds, stepping, and APG
 * keyboard support on a text field with `role="spinbutton"`.
 */
export function useGhostNumberInput(options: UseGhostNumberInputOptions = {}): {
  /** The current number, or null when empty. Set it to change the value. */
  value: WritableComputedRef<number | null>
  /** Whether it is disabled. */
  isDisabled: ComputedRef<boolean>
  /** Whether it is read-only. */
  isReadonly: ComputedRef<boolean>
  /** Whether it is marked as invalid. */
  isInvalid: ComputedRef<boolean>
  /** Whether a value is required. */
  isRequired: ComputedRef<boolean>
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostNumberInputRootProps>
  /** Attributes and listeners for the input element. */
  inputProps: ComputedRef<GhostNumberInputInputProps>
  /** Attributes for the hidden input that submits the value. */
  hiddenInputProps: ComputedRef<GhostNumberInputHiddenInputProps>
  /** Attributes and listeners for the decrease button. */
  decrementProps: ComputedRef<GhostNumberInputButtonProps>
  /** Attributes and listeners for the increase button. */
  incrementProps: ComputedRef<GhostNumberInputButtonProps>
  increment: () => void
  decrement: () => void
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
} {
  const seed = toValue(options.defaultValue) ?? null

  const value = useControllableState<number | null>({
    prop: () => toValue(options.modelValue),
    defaultValue: seed,
    onChange: (next) => {
      options.onChange?.(next)
    },
  })

  // Text the user has typed since the last commit, or null when there is none.
  // Focus alone never creates a draft: the display is rounded, so parsing it
  // back would lose precision or overwrite a newer value from the parent.
  const draft = shallowRef<string | null>(null)

  // A write the parent has not rendered yet. Until then `value` still reads the
  // old prop, so a second step in the same tick has to continue from here.
  let proposal: { value: number | null } | undefined

  const isDisabled = computed(() => Boolean(toValue(options.disabled)))
  const isReadonly = computed(() => Boolean(toValue(options.readonly)))
  const isInvalid = computed(() => Boolean(toValue(options.invalid)))
  const isRequired = computed(() => Boolean(toValue(options.required)))

  const min = computed(() => toValue(options.min))
  const max = computed(() => toValue(options.max))
  const step = computed(() => {
    const raw = toValue(options.step)
    return raw === undefined || raw <= 0 ? 1 : raw
  })
  const locale = computed(() => toValue(options.locale))
  const formatOptions = computed(() => toValue(options.formatOptions) ?? {})

  function syncHiddenInput(nextValue: number | null): void {
    const hidden = toValue(options.formInput)
    if (!hidden) return
    const next = formSubmitValue(nextValue)
    if (hidden.value !== next) hidden.value = next
  }

  function syncSpinbuttonDisplay(
    nextValue: number | null,
    target?: HTMLInputElement,
  ): void {
    const el = target ?? toValue(options.element)
    if (!el || draft.value !== null) return
    const display = formatNumber(nextValue, locale.value, formatOptions.value)
    if (el.value !== display) el.value = display
  }

  /**
   * Requests `next` and shows it in both native inputs immediately, so commits
   * and steps feel instant. A controlled parent may reject or transform it, and
   * Vue only re-patches `value` when the bound prop changes, so both inputs are
   * reconciled with the authoritative model after the parent's v-model flush.
   * A draft typed in the meantime stays visible.
   */
  function proposeValue(next: number | null, target?: HTMLInputElement): void {
    const current = { value: next }
    proposal = current
    value.value = next
    draft.value = null
    syncSpinbuttonDisplay(next, target)
    syncHiddenInput(next)

    void nextTick(() => {
      // A newer proposal reconciles in its own callback.
      if (proposal !== current) return
      proposal = undefined
      syncSpinbuttonDisplay(value.value, target)
      syncHiddenInput(value.value)
    })
  }

  /** Commits typed text, if any, and returns the value to continue from. */
  function commitDraft(target?: HTMLInputElement): number | null {
    const current = proposal ? proposal.value : value.value
    if (draft.value === null) return current

    const parsed = parseDraft(draft.value, locale.value, formatOptions.value)
    if (parsed.kind === 'invalid') {
      draft.value = null
      syncSpinbuttonDisplay(current, target)
      return current
    }

    let committed = parsed.kind === 'empty' ? null : parsed.value
    if (committed !== null && toValue(options.outOfRange) !== 'keep') {
      committed = clampNumber(committed, min.value, max.value)
    }
    proposeValue(committed, target)
    return committed
  }

  function applyFormReset(): void {
    proposeValue(seed)
  }

  /** Commits a pending draft first, so the step applies to what was typed. */
  function stepBy(deltaSteps: number, target?: HTMLInputElement): void {
    const current = commitDraft(target)
    const next = stepFrom(current, deltaSteps, step.value, min.value, max.value)
    if (next !== current) proposeValue(next)
  }

  function increment(): void {
    if (!isDisabled.value && !isReadonly.value) stepBy(1)
  }

  function decrement(): void {
    if (!isDisabled.value && !isReadonly.value) stepBy(-1)
  }

  const { getHoldProps, isEndOfHold, stopHold } = useHoldToRepeat()
  watch([isDisabled, isReadonly], stopHold)

  function getButtonHandlers(
    direction: 1 | -1,
  ): Pick<GhostNumberInputButtonProps, 'onClick'> & HoldToRepeatProps {
    const stepOnce = direction === 1 ? increment : decrement
    return {
      ...getHoldProps(() => {
        const before = commitDraft()
        stepOnce()
        return () => value.value !== before
      }),
      onClick: (event) => {
        if (!isEndOfHold(event) && !event.defaultPrevented) stepOnce()
      },
    }
  }
  const decrementHandlers = getButtonHandlers(-1)
  const incrementHandlers = getButtonHandlers(1)

  function onFocus(): void {
    // Disabling a focused field can skip its blur event and strand a draft.
    draft.value = null
  }

  function onInput(event: Event): void {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return
    if (isDisabled.value || isReadonly.value) return
    draft.value = target.value
  }

  function onBlur(event: FocusEvent): void {
    const target = event.target
    if (!(target instanceof HTMLInputElement)) return
    if (isDisabled.value || isReadonly.value) draft.value = null
    syncSpinbuttonDisplay(commitDraft(target), target)
  }

  function onKeydown(event: KeyboardEvent): void {
    if (isDisabled.value || isReadonly.value || isImeComposing(event)) return

    const input =
      event.target instanceof HTMLInputElement ? event.target : undefined
    if (event.key === 'Enter') {
      commitDraft(input)
      return
    }

    // Alt, Control and Meta combinations are text editing, browser and system
    // shortcuts. Shift+Home and Shift+End select text.
    const deltaSteps = STEP_KEYS[event.key]
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.shiftKey && deltaSteps === undefined)
    ) {
      return
    }

    // Without min/max, Home/End behave like ordinary text fields (caret only).
    const bound =
      event.key === 'Home'
        ? min.value
        : event.key === 'End'
          ? max.value
          : undefined
    if (deltaSteps !== undefined) {
      event.preventDefault()
      stepBy(deltaSteps, input)
    } else if (bound !== undefined) {
      event.preventDefault()
      commitDraft(input)
      proposeValue(bound)
    }
  }

  watch(
    () => value.value,
    (next) => {
      syncHiddenInput(next)
      syncSpinbuttonDisplay(next)
    },
  )

  watch([locale, formatOptions], () => {
    syncSpinbuttonDisplay(value.value)
  })

  const displayValue = computed(
    () =>
      draft.value ??
      formatNumber(value.value, locale.value, formatOptions.value),
  )

  const rootProps = computed((): GhostNumberInputRootProps => {
    const state = isInvalid.value
      ? 'invalid'
      : isDisabled.value
        ? 'disabled'
        : isReadonly.value
          ? 'readonly'
          : undefined
    return {
      class: 'ghost-number-input',
      'data-part': 'root',
      ...(state ? { 'data-state': state } : {}),
    }
  })

  const inputProps = computed((): GhostNumberInputInputProps => {
    const formatted =
      value.value === null
        ? undefined
        : formatNumber(value.value, locale.value, formatOptions.value)
    return {
      class: 'ghost-number-input__input',
      type: 'text',
      role: 'spinbutton',
      inputMode: 'decimal',
      // Same owner as the hidden input, so `required`, Enter and native reset
      // act on the form that receives the value.
      form: toValue(options.form),
      value: displayValue.value,
      defaultValue:
        seed === null
          ? undefined
          : formatNumber(seed, locale.value, formatOptions.value),
      disabled: isDisabled.value || undefined,
      readonly: isReadonly.value || undefined,
      required: isRequired.value || undefined,
      'aria-invalid': isInvalid.value ? 'true' : undefined,
      ...(min.value === undefined ? {} : { 'aria-valuemin': min.value }),
      ...(max.value === undefined ? {} : { 'aria-valuemax': max.value }),
      ...(value.value === null ? {} : { 'aria-valuenow': value.value }),
      ...(formatted === undefined ? {} : { 'aria-valuetext': formatted }),
      'data-part': 'input',
      onInput,
      onBlur,
      onKeydown,
      onFocus,
    }
  })

  const hiddenInputProps = computed((): GhostNumberInputHiddenInputProps => {
    const name = toValue(options.name)
    return {
      type: 'hidden',
      name: name ?? undefined,
      value: formSubmitValue(value.value),
      form: toValue(options.form),
      disabled: isDisabled.value || undefined,
    }
  })

  const decrementProps = computed((): GhostNumberInputButtonProps => ({
    type: 'button',
    class: 'ghost-number-input__button',
    tabindex: -1,
    disabled:
      isDisabled.value ||
      isReadonly.value ||
      !canStep(value.value, -1, step.value, min.value, max.value) ||
      undefined,
    'aria-label': toValue(options.decrementLabel) ?? 'Decrease',
    'data-part': 'decrement',
    ...decrementHandlers,
  }))

  const incrementProps = computed((): GhostNumberInputButtonProps => ({
    type: 'button',
    class: 'ghost-number-input__button',
    tabindex: -1,
    disabled:
      isDisabled.value ||
      isReadonly.value ||
      !canStep(value.value, 1, step.value, min.value, max.value) ||
      undefined,
    'aria-label': toValue(options.incrementLabel) ?? 'Increase',
    'data-part': 'increment',
    ...incrementHandlers,
  }))

  return {
    value,
    isDisabled,
    isReadonly,
    isInvalid,
    isRequired,
    rootProps,
    inputProps,
    hiddenInputProps,
    decrementProps,
    incrementProps,
    increment,
    decrement,
    applyFormReset,
  }
}
