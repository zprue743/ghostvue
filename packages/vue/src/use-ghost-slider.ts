import {
  computed,
  nextTick,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type CSSProperties,
  type WritableComputedRef,
} from 'vue'

import { isInDisabledFieldset } from './disabled-fieldset'
import { useControllableState } from './use-controllable-state'
import type {
  GhostSliderOrientation,
  GhostSliderValue,
  UseGhostSliderOptions,
} from './ghost-slider'
import { useTextDirection } from './text-direction'

export interface GhostSliderRootProps {
  class: 'ghost-slider'
  'data-part': 'root'
  'data-orientation': GhostSliderOrientation
}

export interface GhostSliderTrackProps {
  'data-part': 'track'
  'aria-hidden': 'true'
  onPointerdown: (event: PointerEvent) => void
}

export interface GhostSliderRangeProps {
  'data-part': 'range'
  'aria-hidden': 'true'
  style: CSSProperties
}

export interface GhostSliderThumbProps {
  'data-part': 'thumb'
  'data-thumb-index': '0' | '1'
  role: 'slider'
  tabindex: number | undefined
  'aria-valuemin': string
  'aria-valuemax': string
  'aria-valuenow': string
  'aria-valuetext': string | undefined
  'aria-label': string | undefined
  'aria-labelledby': string | undefined
  'aria-disabled': 'true' | undefined
  'aria-orientation': 'vertical' | undefined
  style: CSSProperties
  onKeydown: (event: KeyboardEvent) => void
  onKeyup: (event: KeyboardEvent) => void
  onBlur: () => void
  onPointerdown: (event: PointerEvent) => void
}

export interface GhostSliderInputProps {
  type: 'hidden'
  name: string | undefined
  value: string
  form: string | undefined
  disabled: boolean | undefined
}

function resolveBounds(
  min: number | undefined,
  max: number | undefined,
): {
  min: number
  max: number
} {
  const lo = min != null && Number.isFinite(min) ? min : 0
  const hi = max != null && Number.isFinite(max) ? max : 100
  if (lo <= hi) return { min: lo, max: hi }
  return { min: hi, max: lo }
}

function resolveStep(step: number | undefined): number {
  if (step == null || !Number.isFinite(step) || step <= 0) return 1
  return step
}

/** Decimal places in the shortest decimal form of `value`. */
function decimalPlaces(value: number): number {
  const [mantissa = '', exponent = '0'] = String(value).split('e')
  const fraction = mantissa.split('.')[1] ?? ''
  return Math.max(0, fraction.length - Number(exponent))
}

/**
 * Removes floating-point noise such as `0.30000000000000004` from a point on
 * the step grid. A sum of `min` and whole steps has no more decimals than those
 * two, so rounding to that many keeps every digit before the decimal point: a
 * fixed count of significant digits would drop single units from integers as
 * large as millisecond timestamps. An operand with more than 12 decimals is
 * itself a computed value (`1 / 3`, `0.1 + 0.2`) whose decimals are noise, so
 * it falls back to 12 significant digits.
 */
function roundToGrid(value: number, min: number, step: number): number {
  const places = Math.max(decimalPlaces(min), decimalPlaces(step))
  return Number(places > 12 ? value.toPrecision(12) : value.toFixed(places))
}

function snapValue(
  value: number,
  min: number,
  max: number,
  step: number,
): number {
  const clamped = Math.min(max, Math.max(min, value))
  const steps = Math.round((clamped - min) / step)
  const snapped = min + steps * step
  // Floating-point guard: clamp again after arithmetic.
  return Math.min(max, Math.max(min, roundToGrid(snapped, min, step)))
}

function valuesEqual(a: GhostSliderValue, b: GhostSliderValue): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Object.is(a, b)
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length &&
      a.every((entry, index) => Object.is(entry, b[index]))
    )
  }
  return false
}

function defaultForRange(
  min: number,
  max: number,
  range: boolean,
): GhostSliderValue {
  return range ? ([min, max] as const) : min
}

function normalizeSeed(
  seed: GhostSliderValue | undefined,
  range: boolean,
  min: number,
  max: number,
  step: number,
): GhostSliderValue {
  if (seed == null) return defaultForRange(min, max, range)
  if (range) {
    const lowRaw = Array.isArray(seed) ? Number(seed[0]) : min
    const highRaw = Array.isArray(seed)
      ? Number(seed[1])
      : typeof seed === 'number'
        ? seed
        : max
    const low = snapValue(lowRaw, min, max, step)
    const high = snapValue(highRaw, min, max, step)
    return [Math.min(low, high), Math.max(low, high)] as const
  }
  const single = Array.isArray(seed) ? Number(seed[0]) : Number(seed)
  return snapValue(single, min, max, step)
}

/**
 * APG slider semantics, stepping, range invariants, and form hidden inputs.
 */
export function useGhostSlider(options: UseGhostSliderOptions = {}): {
  value: WritableComputedRef<GhostSliderValue>
  /** Whether it has two thumbs. */
  isRange: ComputedRef<boolean>
  /** Whether it is disabled. */
  isDisabled: ComputedRef<boolean>
  orientation: ComputedRef<GhostSliderOrientation>
  /** Text direction in use. */
  dir: ComputedRef<'ltr' | 'rtl'>
  /** Lowest and highest value. */
  bounds: ComputedRef<{ min: number; max: number }>
  step: ComputedRef<number>
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostSliderRootProps>
  /** Attributes and listeners for the track. */
  trackProps: ComputedRef<GhostSliderTrackProps>
  /** Attributes for the filled part of the track. */
  rangeProps: ComputedRef<GhostSliderRangeProps>
  /** Attributes and listeners for each thumb. */
  thumbProps: ComputedRef<GhostSliderThumbProps[]>
  /** Attributes for the hidden input of each thumb. */
  inputProps: ComputedRef<GhostSliderInputProps[]>
  /** Sets the value of one thumb. */
  setThumbValue: (index: 0 | 1, next: number) => void
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
  /** Moves focus to a thumb. */
  focusThumb: (index?: 0 | 1) => void
  /** Removes focus from the focused thumb. */
  blurActiveThumb: () => void
} {
  const isRange = computed(() => Boolean(toValue(options.range)))
  const bounds = computed(() =>
    resolveBounds(toValue(options.min), toValue(options.max)),
  )
  const step = computed(() => resolveStep(toValue(options.step)))
  const isDisabled = computed(() => Boolean(toValue(options.disabled)))
  const orientation = computed(
    (): GhostSliderOrientation => toValue(options.orientation) ?? 'horizontal',
  )
  const formId = computed((): string | undefined => {
    const form = toValue(options.form)
    return form ?? undefined
  })

  const resetBaseline = normalizeSeed(
    toValue(options.defaultValue),
    isRange.value,
    bounds.value.min,
    bounds.value.max,
    step.value,
  )

  const rawModel = useControllableState<GhostSliderValue>({
    prop: () => toValue(options.modelValue),
    defaultValue: resetBaseline,
    onChange: (next) => {
      options.onChange?.(next)
    },
  })

  const value = computed({
    get(): GhostSliderValue {
      const current = rawModel.value
      return normalizeModel(current, isRange.value, bounds.value, step.value)
    },
    set(next: GhostSliderValue) {
      const normalized = normalizeModel(
        next,
        isRange.value,
        bounds.value,
        step.value,
      )
      if (valuesEqual(value.value, normalized)) return
      rawModel.value = normalized
    },
  })

  watch([isRange, bounds, step], () => {
    const normalized = normalizeModel(
      value.value,
      isRange.value,
      bounds.value,
      step.value,
    )
    if (!valuesEqual(value.value, normalized)) {
      value.value = normalized
    }
  })

  /** The whole model after moving one thumb, snapped and kept in order. */
  function valueWithThumb(index: 0 | 1, rawNext: number): GhostSliderValue {
    const { min, max } = bounds.value
    const snapped = snapValue(rawNext, min, max, step.value)
    if (!isRange.value) return snapped
    const [low, high] = value.value as readonly [number, number]
    return index === 0
      ? [Math.min(snapped, high), high]
      : [low, Math.max(snapped, low)]
  }

  // False until mount, so server markup in a disabled fieldset hydrates.
  const inDisabledFieldset = shallowRef(false)

  /**
   * The thumbs are not form controls, so a disabled fieldset does not disable
   * them, and the slot may hold other form controls, so no input speaks for the
   * slider. Reads the fieldsets again: a slider can move into one unobserved.
   */
  function ignoresInput(): boolean {
    inDisabledFieldset.value = isInDisabledFieldset(toValue(options.root))
    return isDisabled.value || inDisabledFieldset.value
  }

  function setThumbValue(index: 0 | 1, rawNext: number): void {
    if (isDisabled.value) return
    value.value = valueWithThumb(index, rawNext)
  }

  /**
   * The change a person is making. `heldBy` has the key or the pointers that
   * keep it going, `asked` tells whether it requested an update. `from` is
   * unknown after a form reset, until the next request.
   */
  let change:
    | {
        from: GhostSliderValue | undefined
        heldBy: Set<string | number>
        asked: boolean
      }
    | undefined

  function holdChange(holder: string | number): void {
    change ??= { from: value.value, heldBy: new Set(), asked: false }
    change.heldBy.add(holder)
  }

  function requestValue(next: GhostSliderValue): void {
    if (valuesEqual(value.value, next)) return
    if (change) {
      change.from ??= value.value
      change.asked = true
    }
    value.value = next
  }

  function releaseChange(holder: string | number): void {
    if (change?.heldBy.delete(holder) && change.heldBy.size === 0) endChange()
  }

  function endChange(): void {
    const from = change?.asked ? change.from : undefined
    change = undefined
    if (from === undefined) return
    // A controlled value is only known once the parent has rendered.
    void nextTick(() => {
      if (disposed || valuesEqual(from, value.value)) return
      options.onCommit?.(value.value)
    })
  }

  watch(
    () => isDisabled.value || inDisabledFieldset.value,
    (disabled) => {
      if (disabled) endChange()
    },
  )
  let disposed = false
  onScopeDispose(() => {
    disposed = true
  })

  function largeStep(): number {
    const { min, max } = bounds.value
    const span = max - min
    if (span <= 0) return step.value
    return Math.max(step.value * 10, span / 10)
  }

  // The root has no `dir` prop: a `dir` attribute falls through to the element.
  const { dir, read: readDirection } = useTextDirection(
    options.root,
    undefined,
    { attribute: 'disabled', read: ignoresInput },
  )

  function movementForKey(key: string): number | 'min' | 'max' | undefined {
    switch (key) {
      case 'Home':
        return 'min'
      case 'End':
        return 'max'
      case 'PageUp':
        return largeStep()
      case 'PageDown':
        return -largeStep()
      case 'ArrowUp':
        return step.value
      case 'ArrowDown':
        return -step.value
      case 'ArrowRight':
      case 'ArrowLeft':
        return (key === 'ArrowRight') === (readDirection() !== 'rtl')
          ? step.value
          : -step.value
      default:
        return undefined
    }
  }

  function onThumbKeydown(index: 0 | 1, event: KeyboardEvent): void {
    // Alt, Control and Meta combinations are browser and system shortcuts.
    if (
      ignoresInput() ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return
    }
    const move = movementForKey(event.key)
    if (move === undefined) return
    event.preventDefault()
    const next = valueWithThumb(
      index,
      typeof move === 'string'
        ? bounds.value[move]
        : thumbValueAt(index) + move,
    )
    // Only the first key holds a change: it ends when that key comes up.
    if (!change && !valuesEqual(value.value, next)) holdChange(event.key)
    requestValue(next)
  }

  function onThumbBlur(): void {
    for (const holder of change?.heldBy ?? []) {
      if (typeof holder === 'string') releaseChange(holder)
    }
  }

  function thumbValueAt(index: 0 | 1): number {
    if (!isRange.value) return value.value as number
    const tuple = value.value as readonly [number, number]
    return index === 0 ? tuple[0] : tuple[1]
  }

  function thumbAriaBounds(index: 0 | 1): { min: number; max: number } {
    const { min, max } = bounds.value
    if (!isRange.value) return { min, max }
    const tuple = value.value as readonly [number, number]
    if (index === 0) return { min, max: tuple[1] }
    return { min: tuple[0], max }
  }

  function percentForThumb(index: 0 | 1): number {
    const { min, max } = bounds.value
    const span = max - min
    if (span <= 0) return 0
    return ((thumbValueAt(index) - min) / span) * 100
  }

  function thumbStyle(index: 0 | 1): CSSProperties {
    const percent = percentForThumb(index)
    const translateX = dir.value === 'rtl' ? '50%' : '-50%'
    if (orientation.value === 'vertical') {
      return {
        position: 'absolute',
        insetBlockEnd: `${String(percent)}%`,
        insetInlineStart: '50%',
        transform: `translate(${translateX}, 50%)`,
      }
    }
    return {
      position: 'absolute',
      insetInlineStart: `${String(percent)}%`,
      insetBlockStart: '50%',
      transform: `translate(${translateX}, -50%)`,
    }
  }

  function rangeFillStyle(): CSSProperties {
    const { min, max } = bounds.value
    const span = max - min
    if (span <= 0) {
      return { display: 'none' }
    }
    if (!isRange.value) {
      const end = percentForThumb(0)
      if (orientation.value === 'vertical') {
        return {
          position: 'absolute',
          insetInline: '0',
          insetBlockEnd: '0',
          blockSize: `${String(end)}%`,
        }
      }
      return {
        position: 'absolute',
        insetBlock: '0',
        insetInlineStart: '0',
        inlineSize: `${String(end)}%`,
      }
    }
    const [low, high] = value.value as readonly [number, number]
    const start = ((low - min) / span) * 100
    const end = ((high - min) / span) * 100
    const size = end - start
    if (orientation.value === 'vertical') {
      return {
        position: 'absolute',
        insetInline: '0',
        insetBlockEnd: `${String(start)}%`,
        blockSize: `${String(size)}%`,
      }
    }
    return {
      position: 'absolute',
      insetBlock: '0',
      insetInlineStart: `${String(start)}%`,
      inlineSize: `${String(size)}%`,
    }
  }

  function positionFromPointer(clientX: number, clientY: number): number {
    const root = toValue(options.root)
    if (!root) return bounds.value.min
    const track = root.querySelector('[data-part="track"]')
    if (!(track instanceof HTMLElement)) return bounds.value.min
    const rect = track.getBoundingClientRect()
    const { min, max } = bounds.value
    const span = max - min
    if (span <= 0) return min

    let ratio: number
    if (orientation.value === 'vertical') {
      const usable = Math.max(rect.height, 1)
      ratio = 1 - (clientY - rect.top) / usable
    } else {
      const dir = readDirection()
      const usable = Math.max(rect.width, 1)
      const fromStart = (clientX - rect.left) / usable
      ratio = dir === 'rtl' ? 1 - fromStart : fromStart
    }
    return snapValue(min + ratio * span, min, max, step.value)
  }

  function thumbElement(index: 0 | 1): HTMLElement | null {
    const root = toValue(options.root)
    if (!root) return null
    return root.querySelector<HTMLElement>(
      `[data-part="thumb"][data-thumb-index="${String(index)}"]`,
    )
  }

  function startPointerDrag(
    index: 0 | 1,
    event: PointerEvent,
    captureTarget?: HTMLElement,
  ): void {
    if (ignoresInput() || event.button !== 0) return
    const fromEvent = event.currentTarget
    const target =
      captureTarget ??
      (fromEvent instanceof HTMLElement ? fromEvent : undefined)
    if (!target) return
    // Blocks the implicit focus too, so focus moves by hand below.
    event.preventDefault()
    if (typeof target.setPointerCapture === 'function') {
      target.setPointerCapture(event.pointerId)
    }

    focusThumb(index)
    // Thumbs that share a value: the first other value the pointer reaches picks
    // the one that can go there. Until then nothing moves.
    let stacked =
      isRange.value && thumbValueAt(0) === thumbValueAt(1)
        ? thumbValueAt(0)
        : undefined

    // A controlled value stays the same until the parent's update renders, and
    // for good when the parent declines it. Comparing with the last request
    // keeps pointer jitter within one step from repeating it.
    let requested: GhostSliderValue | undefined
    const moveTo = ({ clientX, clientY }: PointerEvent): void => {
      if (ignoresInput()) return
      holdChange(event.pointerId)
      const position = positionFromPointer(clientX, clientY)
      if (stacked !== undefined) {
        if (position === stacked) return
        index = position > stacked ? 1 : 0
        stacked = undefined
        focusThumb(index)
      }
      const next = valueWithThumb(index, position)
      if (requested !== undefined && valuesEqual(requested, next)) return
      requested = next
      requestValue(next)
    }
    const onUp = (): void => {
      target.removeEventListener('pointermove', moveTo)
      target.removeEventListener('pointerup', onUp)
      target.removeEventListener('pointercancel', onUp)
      releaseChange(event.pointerId)
      if (typeof target.releasePointerCapture === 'function') {
        try {
          target.releasePointerCapture(event.pointerId)
        } catch {
          // Already released.
        }
      }
    }
    target.addEventListener('pointermove', moveTo)
    target.addEventListener('pointerup', onUp)
    target.addEventListener('pointercancel', onUp)
    moveTo(event)
  }

  function onTrackPointerDown(event: PointerEvent): void {
    if (ignoresInput() || event.button !== 0) return
    const next = positionFromPointer(event.clientX, event.clientY)
    const index: 0 | 1 = (() => {
      if (!isRange.value) return 0
      const [low, high] = value.value as readonly [number, number]
      return Math.abs(next - low) <= Math.abs(next - high) ? 0 : 1
    })()
    const thumb = thumbElement(index)
    if (thumb) {
      // Starting the drag also applies the pressed position. Setting it here
      // too would emit the same update twice.
      startPointerDrag(index, event, thumb)
    } else {
      holdChange(event.pointerId)
      requestValue(valueWithThumb(index, next))
      releaseChange(event.pointerId)
    }
  }

  const rootProps = computed((): GhostSliderRootProps => ({
    class: 'ghost-slider',
    'data-part': 'root',
    'data-orientation': orientation.value,
  }))

  const trackProps = computed((): GhostSliderTrackProps => ({
    'data-part': 'track',
    'aria-hidden': 'true',
    onPointerdown: onTrackPointerDown,
  }))

  const rangeProps = computed((): GhostSliderRangeProps => ({
    'data-part': 'range',
    'aria-hidden': 'true',
    // The fill is a sibling painted over the track. Presses must fall through
    // to the track, with or without a theme.
    style: { ...rangeFillStyle(), pointerEvents: 'none' },
  }))

  const thumbProps = computed((): GhostSliderThumbProps[] => {
    const count = isRange.value ? 2 : 1
    const thumbsDisabled = isDisabled.value || inDisabledFieldset.value
    const items: GhostSliderThumbProps[] = []
    for (let index = 0; index < count; index += 1) {
      const thumbIndex = index as 0 | 1
      const aria = thumbAriaBounds(thumbIndex)
      const customText = toValue(options.valueText)
      const thumbLabel = toValue(options.label)
      const labelledBy = toValue(options.ariaLabelledby)
      const endLabelIds = toValue(options.rangeEndLabelIds)
      const resolvedMessages = toValue(options.messages)
      const minimumText = resolvedMessages?.minimum ?? 'minimum'
      const maximumText = resolvedMessages?.maximum ?? 'maximum'
      const thumbAccessibleName =
        thumbLabel && isRange.value
          ? thumbIndex === 0
            ? resolvedMessages?.formatMinimumLabel
              ? resolvedMessages.formatMinimumLabel(thumbLabel)
              : `${thumbLabel} ${minimumText}`
            : resolvedMessages?.formatMaximumLabel
              ? resolvedMessages.formatMaximumLabel(thumbLabel)
              : `${thumbLabel} ${maximumText}`
          : thumbLabel
      const thumbLabelledBy =
        labelledBy && isRange.value && endLabelIds
          ? thumbIndex === 0
            ? `${labelledBy} ${endLabelIds.minimum}`
            : `${labelledBy} ${endLabelIds.maximum}`
          : labelledBy
      const formatted = options.formatValue?.(thumbValueAt(thumbIndex))
      items.push({
        'data-part': 'thumb',
        'data-thumb-index': thumbIndex === 0 ? '0' : '1',
        role: 'slider',
        tabindex: thumbsDisabled ? -1 : 0,
        'aria-valuemin': String(aria.min),
        'aria-valuemax': String(aria.max),
        'aria-valuenow': String(thumbValueAt(thumbIndex)),
        'aria-valuetext':
          (isRange.value ? undefined : customText) ??
          (formatted === '' ? undefined : formatted),
        // Name and value text are separate: valuetext never substitutes for a name.
        'aria-labelledby': thumbLabelledBy,
        'aria-label': thumbLabelledBy == null ? thumbAccessibleName : undefined,
        'aria-disabled': thumbsDisabled ? 'true' : undefined,
        'aria-orientation':
          orientation.value === 'vertical' ? 'vertical' : undefined,
        style: thumbStyle(thumbIndex),
        onKeydown: (event) => {
          onThumbKeydown(thumbIndex, event)
        },
        onKeyup: (event) => {
          releaseChange(event.key)
        },
        onBlur: onThumbBlur,
        onPointerdown: (event) => {
          startPointerDrag(thumbIndex, event)
        },
      })
    }
    return items
  })

  const inputProps = computed((): GhostSliderInputProps[] => {
    const name = toValue(options.name)
    const nameMax = toValue(options.nameMax)
    const disabled = isDisabled.value || undefined
    if (!isRange.value) {
      return [
        {
          type: 'hidden',
          name: name ?? undefined,
          value: String(value.value),
          form: formId.value,
          disabled,
        },
      ]
    }
    const [low, high] = value.value as readonly [number, number]
    return [
      {
        type: 'hidden',
        name: name ?? undefined,
        value: String(low),
        form: formId.value,
        disabled,
      },
      {
        type: 'hidden',
        name: nameMax ?? undefined,
        value: String(high),
        form: formId.value,
        disabled,
      },
    ]
  })

  function applyFormReset(): void {
    // A reset undoes a change in progress. Moving on starts from the value the
    // parent has accepted by then, which need not be the baseline.
    if (change) {
      change.asked = false
      change.from = undefined
    }
    value.value = resetBaseline
  }

  function focusThumb(index: 0 | 1 = 0): void {
    const root = toValue(options.root)
    if (!root) return
    const target = root.querySelector<HTMLElement>(
      `[data-part="thumb"][data-thumb-index="${String(index)}"]`,
    )
    target?.focus()
  }

  function blurActiveThumb(): void {
    const root = toValue(options.root)
    const active = document.activeElement
    if (root && active instanceof HTMLElement && root.contains(active)) {
      active.blur()
    }
  }

  return {
    value,
    isRange,
    isDisabled,
    orientation,
    dir,
    bounds,
    step,
    rootProps,
    trackProps,
    rangeProps,
    thumbProps,
    inputProps,
    setThumbValue,
    applyFormReset,
    focusThumb,
    blurActiveThumb,
  }
}

function normalizeModel(
  current: GhostSliderValue,
  range: boolean,
  bounds: { min: number; max: number },
  step: number,
): GhostSliderValue {
  const { min, max } = bounds
  if (!range) {
    const single = Array.isArray(current) ? Number(current[0]) : Number(current)
    return snapValue(single, min, max, step)
  }
  const lowRaw = Array.isArray(current) ? Number(current[0]) : Number(current)
  const highRaw = Array.isArray(current) ? Number(current[1]) : max
  const low = snapValue(lowRaw, min, max, step)
  const high = snapValue(highRaw, min, max, step)
  return [Math.min(low, high), Math.max(low, high)] as const
}
