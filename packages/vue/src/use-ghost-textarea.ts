import {
  computed,
  nextTick,
  onMounted,
  toValue,
  watch,
  type ComputedRef,
  type WritableComputedRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { UseGhostTextareaOptions } from './ghost-textarea'
import { isImeComposing } from './is-ime-composing'
import { useControllableState } from './use-controllable-state'

export type GhostTextareaDataState = 'disabled' | 'readonly' | 'invalid'

export interface GhostTextareaRootProps {
  class: 'ghost-textarea'
  rows: number
  disabled: boolean | undefined
  readonly: boolean | undefined
  required: boolean | undefined
  'aria-invalid': 'true' | undefined
  'data-part': 'root'
  'data-state': GhostTextareaDataState | undefined
  'data-auto-resize': '' | undefined
  value: string
  defaultValue: string
  onInput: (event: Event) => void
  /** Present only while `submitOnEnter` is set (SE1–SE7). */
  onKeydown?: (event: KeyboardEvent) => void
  /**
   * Unitless row count for themed `block-size: N * 1lh`. Native `rows` uses
   * font metrics and rounds 1px differently across fontconfigs.
   */
  style: { '--_ghost-textarea-rows': string }
}

const DEFAULT_ROWS = 2
const NORMAL_LINE_HEIGHT = 1.5

function numeric(value: string, fallback = 0): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function resolveLineHeight(computed: CSSStyleDeclaration): number {
  const lineHeight = computed.lineHeight
  if (lineHeight && lineHeight !== 'normal') {
    const parsed = Number.parseFloat(lineHeight)
    if (Number.isFinite(parsed)) return parsed
  }

  // UA `normal` is font-relative; 1.5 matches `--ghost-type-line-normal`.
  return numeric(computed.fontSize) * NORMAL_LINE_HEIGHT
}

function rowBoxHeight(computed: CSSStyleDeclaration, rows: number): number {
  const lineHeight = resolveLineHeight(computed)
  const paddingY =
    numeric(computed.paddingTop) + numeric(computed.paddingBottom)
  const borderY =
    numeric(computed.borderTopWidth) + numeric(computed.borderBottomWidth)
  const content = lineHeight * rows
  return computed.boxSizing === 'border-box'
    ? content + paddingY + borderY
    : content
}

function dataState(options: {
  disabled: boolean
  readonly: boolean
  invalid: boolean
}): GhostTextareaDataState | undefined {
  // Single hook like GhostButton. Native attrs remain the a11y source of truth.
  if (options.disabled) return 'disabled'
  if (options.readonly) return 'readonly'
  if (options.invalid) return 'invalid'
  return undefined
}

/**
 * Native textarea model, state hooks, and SSR-safe auto-resize.
 *
 * Measurement runs after mount only. Writing `height` during render would
 * hydrate-mismatch because `scrollHeight` is not available on the server.
 */
export function useGhostTextarea(options: UseGhostTextareaOptions = {}): {
  /** The current value. Set it to change the value. */
  value: WritableComputedRef<string>
  /** Whether it is disabled. */
  isDisabled: ComputedRef<boolean>
  /** Whether it is read-only. */
  isReadonly: ComputedRef<boolean>
  /** Whether it is marked as invalid. */
  isInvalid: ComputedRef<boolean>
  /** Whether a value is required. */
  isRequired: ComputedRef<boolean>
  autoResize: ComputedRef<boolean>
  rows: ComputedRef<number>
  maxRows: ComputedRef<number | undefined>
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostTextareaRootProps>
  /** Handles the `input` event: updates the value and the height. */
  onInput: (event: Event) => void
  /** Submits the form on Enter when `submitOnEnter` is set. */
  onSubmitKeydown: (event: KeyboardEvent) => void
  /** Fits the height to the content when `autoResize` is set. */
  resize: (element?: HTMLTextAreaElement | null) => void
  /** Restores the default value, as a native form reset does. */
  applyFormReset: () => void
} {
  const isDisabled = computed(() => Boolean(toValue(options.disabled)))
  const isReadonly = computed(() => Boolean(toValue(options.readonly)))
  const isInvalid = computed(() => Boolean(toValue(options.invalid)))
  const isRequired = computed(() => Boolean(toValue(options.required)))
  const autoResize = computed(() => Boolean(toValue(options.autoResize)))
  const rows = computed(() => toValue(options.rows) ?? DEFAULT_ROWS)
  const maxRows = computed(() => toValue(options.maxRows))
  const submitOnEnter = computed(() => Boolean(toValue(options.submitOnEnter)))
  let warnedMissingForm = false

  // Captured once so later defaultValue writes cannot retarget form reset.
  const seed = toValue(options.defaultValue) ?? ''

  const value = useControllableState<string>({
    prop: () => toValue(options.modelValue),
    defaultValue: seed,
    onChange: (next) => {
      options.onValueChange?.(next)
    },
  })

  function applyFormReset(): void {
    value.value = seed
    const el = toValue(options.element) ?? null
    if (!el) return

    const controlled = toValue(options.modelValue) !== undefined
    if (!controlled) {
      if (el.value !== value.value) {
        el.value = value.value
      }
      resize(el)
      return
    }

    void nextTick(() => {
      restoreDomIfRejected(el)
    })
  }

  function currentElement(
    override?: HTMLTextAreaElement | null,
  ): HTMLTextAreaElement | null {
    if (override) return override
    return toValue(options.element) ?? null
  }

  function resize(element?: HTMLTextAreaElement | null): void {
    const el = currentElement(element)
    if (!el || typeof document === 'undefined') return

    if (!autoResize.value) {
      el.style.height = ''
      el.style.overflowY = ''
      return
    }

    const computed = getComputedStyle(el)
    const minHeight = rowBoxHeight(computed, rows.value)
    const maxRowCount = maxRows.value
    const maxHeight =
      maxRowCount == null
        ? Number.POSITIVE_INFINITY
        : rowBoxHeight(computed, Math.max(rows.value, maxRowCount))

    el.style.height = 'auto'
    const borderY =
      numeric(computed.borderTopWidth) + numeric(computed.borderBottomWidth)
    const contentHeight =
      el.scrollHeight + (computed.boxSizing === 'border-box' ? borderY : 0)
    // Integer px so auto-resize height does not drift 1px across Chromium fontconfigs.
    const next = Math.round(
      Math.min(Math.max(contentHeight, minHeight), maxHeight),
    )

    el.style.height = `${String(next)}px`
    el.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden'
  }

  function restoreDomIfRejected(target: HTMLTextAreaElement): void {
    if (target.value === value.value) return

    const start = target.selectionStart
    const end = target.selectionEnd
    target.value = value.value
    const length = target.value.length
    target.setSelectionRange(Math.min(start, length), Math.min(end, length))
    resize(target)
  }

  function onInput(event: Event): void {
    const target = event.target
    if (!(target instanceof HTMLTextAreaElement)) return
    value.value = target.value
    resize(target)

    // Controlled mode does not write local state. The getter still returns the
    // pre-emit prop until the parent re-renders, so a synchronous restore would
    // treat a normal v-model write as a rejection and move the caret to the end.
    // Wait a tick for the parent to accept or ignore, then restore only if needed.
    void nextTick(() => {
      restoreDomIfRejected(target)
    })
  }

  /**
   * `submitOnEnter` keydown handler. Checks run in the specified order and
   * stop at the first match; only a keydown that passes all of them submits.
   */
  function onSubmitKeydown(event: KeyboardEvent): void {
    // SE5: a consumer handler that ran first and prevented the default wins,
    // for example a mention popup that owns Enter while it is open.
    if (event.defaultPrevented) return
    // SE3: Enter that confirms an IME candidate belongs to the input method.
    if (isImeComposing(event)) return
    // SE2: Shift/Alt/Control/Meta+Enter keep the browser's default.
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return
    }
    // SE6: read-only while a send is in flight; a second Enter must not
    // resend or insert a newline.
    if (isReadonly.value) {
      event.preventDefault()
      return
    }
    // SE4: holding Enter sends once.
    if (event.repeat) {
      event.preventDefault()
      return
    }
    const target = event.currentTarget
    const el =
      target instanceof HTMLTextAreaElement
        ? target
        : (toValue(options.element) ?? null)
    const form = el?.form ?? null
    // SE7: no form owner keeps the native newline.
    if (!form) {
      if (process.env.NODE_ENV !== 'production' && !warnedMissingForm) {
        warnedMissingForm = true
        logGhostCode('GHOST029')
      }
      return
    }
    // SE1: requestSubmit runs constraint validation and fires `submit`, like
    // a submit button. Focus stays in the textarea.
    event.preventDefault()
    form.requestSubmit()
  }

  const rootProps = computed((): GhostTextareaRootProps => ({
    class: 'ghost-textarea',
    rows: rows.value,
    disabled: isDisabled.value || undefined,
    readonly: isReadonly.value || undefined,
    required: isRequired.value || undefined,
    'aria-invalid': isInvalid.value ? 'true' : undefined,
    'data-part': 'root',
    'data-state': dataState({
      disabled: isDisabled.value,
      readonly: isReadonly.value,
      invalid: isInvalid.value,
    }),
    'data-auto-resize': autoResize.value ? '' : undefined,
    value: value.value,
    defaultValue: seed,
    onInput,
    // No key listener at all unless submitOnEnter is set.
    ...(submitOnEnter.value ? { onKeydown: onSubmitKeydown } : {}),
    style: {
      '--_ghost-textarea-rows': String(rows.value),
    },
  }))

  onMounted(() => {
    watch(
      () =>
        [
          toValue(options.element) ?? null,
          autoResize.value,
          rows.value,
          maxRows.value,
          value.value,
        ] as const,
      ([element, enabled]) => {
        if (!element) return
        if (!enabled) {
          element.style.height = ''
          element.style.overflowY = ''
          return
        }
        resize(element)
      },
      { immediate: true },
    )

    watch(
      () => [toValue(options.element) ?? null, autoResize.value] as const,
      ([element, enabled], _previous, onCleanup) => {
        if (!element || !enabled || typeof ResizeObserver !== 'function') {
          return
        }

        // Height writes would loop the observer; only remeasure when width changes.
        let lastWidth = element.getBoundingClientRect().width
        const observer = new ResizeObserver((entries) => {
          const width = entries[0]?.contentRect.width
          if (width == null || width === lastWidth) return
          lastWidth = width
          resize(element)
        })
        observer.observe(element)
        onCleanup(() => {
          observer.disconnect()
        })
      },
      { immediate: true },
    )
  })

  return {
    value,
    isDisabled,
    isReadonly,
    isInvalid,
    isRequired,
    autoResize,
    rows,
    maxRows,
    rootProps,
    onInput,
    onSubmitKeydown,
    resize,
    applyFormReset,
  }
}
