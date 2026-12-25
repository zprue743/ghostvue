import type { ComputedRef } from 'vue'

import type {
  GhostFormFieldEntry,
  GhostFormFieldHandle,
} from './form-field-target'

/**
 * Internal bridge that lets a control route its own validation errors into the
 * surrounding `GhostField` and `GhostForm` (date picker spec, "Field and form
 * error flow amendment", FE1–FE4).
 *
 * The bridge is deliberately not part of the public field or form contexts:
 * `GhostFieldContext`, `GhostFormContext`, and `ghostFormContextKey` are
 * exported types, and the amendment adds no public API. Bridges are therefore
 * looked up by the context object a provider created, through module-private
 * WeakMaps. A consumer-provided form context has no bridge, so fields under it
 * fall back to merging control errors locally.
 */

/**
 * `draft` errors describe the text or value on screen, which a schema cannot
 * see. `value` errors describe the value the form also checks (for example
 * `required`), so form messages win over them (FE2).
 */
export type GhostControlErrorKind = 'draft' | 'value'

/** One flowing control error, already localized. */
export interface GhostControlError {
  readonly message: string
  readonly kind: GhostControlErrorKind
}

/** A registered producer of flowing errors. */
export interface GhostControlErrorSource {
  /** Current flowing errors, read reactively. */
  readonly errors: () => readonly GhostControlError[]
  /**
   * Marks validation as attempted, revealing errors that wait for one (such as
   * `uncommitted` and `required`), as a native `invalid` event would.
   */
  readonly markAttempted: () => void
  /** Clears the validation-attempted state (form reset). */
  readonly clearAttempted: () => void
}

/** Bridge owned by one `GhostField`. */
export interface GhostFieldErrorBridge {
  /** Adds a source; the returned function removes it. */
  readonly register: (source: GhostControlErrorSource) => () => void
  /**
   * `true` while the field's `GhostFieldError` renders content and the field
   * is not explicitly `:invalid="false"`. Controls then stop linking their own
   * error descriptions for routed errors, relying on the field's error id.
   */
  readonly showsErrors: ComputedRef<boolean>
}

/** What the form knows about one mounted `GhostFormErrorSummary`. */
export interface GhostFormSummaryHandle {
  /** Root of the summary; null while it has no entry. */
  readonly element: () => HTMLElement | null
  readonly focusOnSubmit: () => boolean
  /** A summary takes focus, which reads its list, so nothing is announced. */
  readonly silence: () => void
}

/** Bridge owned by one `useGhostForm` instance. */
export interface GhostFormErrorBridge {
  /** Adds a source under a canonical dot-path; the returned function removes it. */
  readonly register: (
    path: string,
    source: GhostControlErrorSource,
  ) => () => void
  /** Adds a mounted field; the returned function removes it. */
  readonly registerField: (
    path: string,
    handle: GhostFormFieldHandle,
  ) => () => void
  /** Adds a mounted summary; the returned function removes it. */
  readonly registerSummary: (handle: GhostFormSummaryHandle) => () => void
  // The rest reads the form reactively.
  readonly fields: () => readonly GhostFormFieldEntry[]
  readonly summaries: () => readonly GhostFormSummaryHandle[]
  readonly fieldErrors: () => Readonly<Record<string, readonly string[]>>
  readonly formErrors: () => readonly string[]
  readonly hasSubmitted: () => boolean
  /** From the start of a submit until it has decided where focus goes. */
  readonly isAttempting: () => boolean
}

const fieldBridges = new WeakMap<object, GhostFieldErrorBridge>()
const formBridges = new WeakMap<object, GhostFormErrorBridge>()

export function attachFieldErrorBridge(
  context: object,
  bridge: GhostFieldErrorBridge,
): void {
  fieldBridges.set(context, bridge)
}

export function getFieldErrorBridge(
  context: object | null | undefined,
): GhostFieldErrorBridge | undefined {
  return context ? fieldBridges.get(context) : undefined
}

export function attachFormErrorBridge(
  context: object,
  bridge: GhostFormErrorBridge,
): void {
  formBridges.set(context, bridge)
}

export function getFormErrorBridge(
  context: object | null | undefined,
): GhostFormErrorBridge | undefined {
  return context ? formBridges.get(context) : undefined
}

/**
 * The field message list under FE2, first matching rule wins:
 * 1. draft control errors (form messages are withheld, not deleted);
 * 2. form messages (value control errors are withheld);
 * 3. value control errors.
 */
export function resolveFieldMessages(
  formMessages: readonly string[],
  controlErrors: readonly GhostControlError[],
): readonly string[] {
  if (controlErrors.length === 0) {
    return formMessages
  }
  const draft = controlErrors.filter((error) => error.kind === 'draft')
  if (draft.length > 0) {
    return draft.map((error) => error.message)
  }
  if (formMessages.length > 0) {
    return formMessages
  }
  return controlErrors.map((error) => error.message)
}

/** Concatenates the errors of several sources in registration order. */
export function collectControlErrors(
  sources: readonly GhostControlErrorSource[],
): readonly GhostControlError[] {
  if (sources.length === 1) {
    return sources[0]?.errors() ?? []
  }
  const result: GhostControlError[] = []
  for (const source of sources) {
    result.push(...source.errors())
  }
  return result
}

/**
 * Content equality for control error lists. Producers rebuild their lists
 * whenever an input changes (for example a new controlled `modelValue` object
 * on every parent render); computeds keep the previous list when nothing
 * changed, so a parent whose render reads form state does not re-render in a
 * loop.
 */
export function sameControlErrors(
  previous: readonly GhostControlError[] | undefined,
  next: readonly GhostControlError[],
): boolean {
  if (previous?.length !== next.length) {
    return false
  }
  return previous.every(
    (error, index) =>
      error.message === next[index]?.message && error.kind === next[index].kind,
  )
}
