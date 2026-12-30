import type { GhostHostAttributes } from './ghost-host-attributes'

/** Text that GhostRating exposes to assistive technology. */
export interface GhostRatingMessages {
  /** Name of one step, and of the read-only image. */
  valueLabel: (value: number, max: number) => string
  /** Name of the read-only image when the score is null. */
  empty: string
}

export interface GhostRatingOwnProps {
  /** Controlled score. `undefined` is uncontrolled; `null` is not rated. */
  modelValue?: number | null | undefined
  /** Initial uncontrolled score and form reset baseline. Captured at setup. */
  defaultValue?: number | null | undefined
  /** Number of steps, an integer from 1 to 10. */
  max?: number
  /** Lets the user return to `null` by choosing the checked step again. */
  clearable?: boolean
  /** Shows the score as one image, fractions included, and still submits it. */
  readonly?: boolean
  /** Disables every radio. The score is not submitted. */
  disabled?: boolean
  /** Requires a score before the form submits. */
  required?: boolean
  /** Marks the group as invalid for assistive technology and themes. */
  invalid?: boolean
  /** Form field name. */
  name?: string | undefined
  /** Id of an external form. */
  form?: string | undefined
  /** Text overrides. */
  messages?: Partial<GhostRatingMessages> | undefined
}

/** Props of GhostRating, including the native `div` attributes. */
export type GhostRatingProps = GhostRatingOwnProps & GhostHostAttributes<'div'>

/** State of one mark, passed to the `item` slot. */
export interface GhostRatingItemSlotProps {
  /** The step, from 1 to `max`. */
  value: number
  /** How much of the mark is filled, from 0 to 1. */
  fill: number
  /** Whether the marks show the hovered step instead of the score. */
  preview: boolean
}

/** Template ref contract for GhostRating. */
export interface GhostRatingExposed {
  /** Root element after mount; null before mount. */
  readonly element: HTMLElement | null
  /** Focuses the checked radio, else the first. Does nothing when read-only. */
  focus: (options?: FocusOptions) => void
  /** Removes focus from the focused radio, if one has it. */
  blur: () => void
}

export const defaultGhostRatingMessages: GhostRatingMessages = {
  valueLabel: (value, max) =>
    `${String(Math.round(value * 10) / 10)} out of ${String(max)}`,
  empty: 'Not rated',
}
