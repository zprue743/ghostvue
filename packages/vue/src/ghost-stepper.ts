import type { ComputedRef, MaybeRefOrGetter } from 'vue'

/**
 * One step of a {@link GhostStepper}. Extra fields on the consumer's step type
 * are passed through to slots untouched.
 */
export interface GhostStepperStep {
  /** Stable, unique, non-empty id. Used for `v-model` and identity. */
  readonly value: string
  /** Visible step name. Part of the trigger's accessible name. */
  readonly label: string
  /** Optional supporting text, linked to the trigger by `aria-describedby`. */
  readonly description?: string
  /** The app considers this step done. @default false */
  readonly completed?: boolean
  /** This step holds errors. Independent of `completed`. @default false */
  readonly invalid?: boolean
  /** The stepper never lets the user move to this step. @default false */
  readonly disabled?: boolean
}

/** Position of a step relative to the current one and its completion. */
export type GhostStepperStepState = 'complete' | 'current' | 'incomplete'

/** Which steps the stepper's own triggers can move to. */
export type GhostStepperNavigation = 'linear' | 'free' | 'none'

/** Layout direction. Does not change keyboard behavior. */
export type GhostStepperOrientation = 'horizontal' | 'vertical'

/**
 * The value type `v-model` carries: the `value` field of the consumer's step
 * type, so steps declared `as const` bind a literal union without a cast.
 */
export type GhostStepperValue<TStep extends GhostStepperStep> = TStep['value']

/** Slot props and `useGhostStepper` entries for one step. */
export interface GhostStepperStepContext<TStep extends GhostStepperStep> {
  /** The app's step record, unchanged. */
  readonly step: TStep
  /** 0-based index in `steps`. */
  readonly index: number
  /** 1-based position, as announced ("Step {position} of {count}"). */
  readonly position: number
  /** Number of steps. */
  readonly count: number
  /** State of the step, as in its `data-state`. */
  readonly state: GhostStepperStepState
  /** The user is on this step. */
  readonly current: boolean
  /** The app marked this step complete. */
  readonly completed: boolean
  /** The app marked this step invalid. */
  readonly invalid: boolean
  /** `step.disabled` or the root `disabled` prop. */
  readonly disabled: boolean
  /** The step's trigger can move the user to this step right now. */
  readonly navigable: boolean
}

/** Built-in names and hidden text of a {@link GhostStepper}. */
export interface GhostStepperMessages {
  /**
   * Accessible name of the `nav` root, or of the list when `navigation` is
   * `none`.
   * @default 'Steps'
   */
  label: string
  /**
   * Visually hidden text that starts each trigger's accessible name. Return
   * text without trailing punctuation; the stepper adds the separator.
   * @default (position, count) => `Step ${position} of ${count}`
   */
  position: (position: number, count: number) => string
  /**
   * Visually hidden status text for a complete, valid step that is not current.
   * @default 'Completed'
   */
  complete: string
  /**
   * Visually hidden status text for any invalid step, including the current
   * one. Takes precedence over `complete`.
   * @default 'Has errors'
   */
  invalid: string
}

/** Props for {@link GhostStepper}. Native attributes fall through to the root. */
export interface GhostStepperProps<TStep extends GhostStepperStep> {
  /** Ordered steps. `value` must be unique and non-empty. Read, never mutated. */
  steps: readonly TStep[]
  /**
   * Controlled current step `value`. Omit for uncontrolled mode. With
   * `navigation="none"`, `null` means that no step is current.
   */
  modelValue?: GhostStepperValue<TStep> | null | undefined
  /**
   * Initial current step when `modelValue` is omitted. Read once at setup.
   * Omitted, the first step of the current `steps` is current until the user
   * moves.
   */
  defaultValue?: GhostStepperValue<TStep> | undefined
  /**
   * `linear`: back to any earlier step, to completed steps, and to the first
   * step that is neither completed nor disabled. `free`: every enabled step.
   * `none`: status only; nothing is interactive.
   * @default 'linear'
   */
  navigation?: GhostStepperNavigation
  /**
   * Layout only. Sets `data-orientation`.
   * @default 'horizontal'
   */
  orientation?: GhostStepperOrientation
  /**
   * No trigger is navigable; states and the current step stay announced. For a
   * stepper unavailable for the whole task, not for a pending move.
   * @default false
   */
  disabled?: boolean
  /**
   * Built-in names and hidden text. Members you leave out come from the nearest
   * `GhostConfigProvider`, then keep their defaults.
   */
  messages?: Partial<GhostStepperMessages> | undefined
  /** Accessible name of the stepper. Wins over `messages.label`. */
  ariaLabel?: string | undefined
  /**
   * Hidden text that starts each trigger's accessible name. Wins over
   * `messages.position`.
   */
  getPositionLabel?: ((position: number, count: number) => string) | undefined
  /** Hidden status text of a complete step. Wins over `messages.complete`. */
  completeLabel?: string | undefined
  /** Hidden status text of an invalid step. Wins over `messages.invalid`. */
  invalidLabel?: string | undefined
}

/** Events emitted by {@link GhostStepper}. */
export interface GhostStepperEmits<TStep extends GhostStepperStep> {
  /**
   * The current step's `value`. Emitted when the user activates a navigable
   * trigger whose step is not current; never on mount or for prop changes.
   * When controlled, the current step changes only once the parent applies
   * the value.
   */
  'update:modelValue': [value: GhostStepperValue<TStep>]
}

/** Slots of {@link GhostStepper}. Each receives the step's `GhostStepperStepContext`. */
export interface GhostStepperSlots<TStep extends GhostStepperStep> {
  /**
   * Decoration inside the trigger's `aria-hidden` indicator part. Defaults to
   * the position, `✓` for a complete valid step, and `!` for an invalid one.
   * Receives the step context (`step`, `position`, `state`, `navigable`, …).
   */
  indicator?: (context: GhostStepperStepContext<TStep>) => unknown
  /**
   * Visible label inside the trigger. Must render text: it is part of the
   * trigger's accessible name. Receives the step context.
   */
  label?: (context: GhostStepperStepContext<TStep>) => unknown
  /**
   * Supporting text outside the trigger, referenced by `aria-describedby`.
   * Defaults to `step.description`. When provided, it renders for every step.
   * Receives the step context.
   */
  description?: (context: GhostStepperStepContext<TStep>) => unknown
  /**
   * Decoration after every item except the last, `aria-hidden`. The theme
   * draws the connector line on this part. Receives the step context.
   */
  separator?: (context: GhostStepperStepContext<TStep>) => unknown
}

/** Methods and properties available from a template ref to {@link GhostStepper}. */
export interface GhostStepperExposed {
  /** Root element after mount; `null` before mount. */
  readonly element: HTMLElement | null
  /**
   * Focuses the current step's trigger when it is enabled, otherwise the first
   * enabled trigger. Does nothing when no trigger is enabled.
   */
  focus(options?: FocusOptions): void
  /** Blurs the focused trigger. */
  blur(): void
}

/** Options for {@link useGhostStepper}. */
export interface UseGhostStepperOptions<TStep extends GhostStepperStep> {
  readonly steps: MaybeRefOrGetter<readonly TStep[]>
  /** With `navigation: 'none'`, `null` means that no step is current. */
  readonly modelValue: MaybeRefOrGetter<
    GhostStepperValue<TStep> | null | undefined
  >
  /** Read once at setup. */
  readonly defaultValue?: GhostStepperValue<TStep> | undefined
  readonly navigation?: MaybeRefOrGetter<GhostStepperNavigation | undefined>
  readonly disabled?: MaybeRefOrGetter<boolean | undefined>
  /** Called synchronously when `select` moves to a step. */
  readonly onUpdateModelValue?: (value: GhostStepperValue<TStep>) => void
}

/** Resolved step model returned by {@link useGhostStepper}. */
export interface UseGhostStepperReturn<TStep extends GhostStepperStep> {
  /** Effective current value, or `undefined` when it matches no step. */
  readonly currentValue: ComputedRef<GhostStepperValue<TStep> | undefined>
  /** Index of the current step, or `-1`. */
  readonly currentIndex: ComputedRef<number>
  /** The steps with their state, in order. */
  readonly items: ComputedRef<readonly GhostStepperStepContext<TStep>[]>
  /**
   * Moves to `value` when its step is navigable and not current. Returns
   * whether it did. Programmatic moves that ignore reachability go through
   * `modelValue` instead.
   */
  readonly select: (value: GhostStepperValue<TStep>) => boolean
}
