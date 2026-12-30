import type { GhostPortalTarget } from './ghost-portal'

/**
 * What a step points at: a selector, of which the first match with a size is
 * used, or a function.
 */
export type GhostTourTarget = string | (() => Element | null)

/** One step of a {@link GhostTourProps.steps | GhostTour}. */
export interface GhostTourStep {
  /** Stable and unique in the tour. */
  value: string
  /** Names the dialog. */
  title: string
  /** Describes the dialog. It has to make sense without the highlight. */
  description: string
  /**
   * What the step is about. Leave it out for a step in the middle of the screen,
   * which is also where a step goes while its target is not found.
   */
  target?: GhostTourTarget | undefined
  /** Preferred side of the target. Default `'bottom'`. Flips when there is no room. */
  placement?: 'top' | 'right' | 'bottom' | 'left' | undefined
}

/** Built-in texts of `GhostTour`, merged over the defaults. */
export interface GhostTourMessages {
  /** Goes to the next step. "Next" */
  next: string
  /** Goes to the previous step. "Back" */
  back: string
  /** Replaces Next on the last step. "Done" */
  finish: string
  /** Ends the tour early. "Skip tour" */
  skip: string
  /** Shown and announced. `index` starts at 1. "Step 2 of 4" */
  position: (index: number, count: number) => string
}

/** Props for the headless and themed `GhostTour`. */
export interface GhostTourProps<T extends GhostTourStep = GhostTourStep> {
  /** The steps, in order. Extra fields reach the slot. */
  steps: readonly T[]
  /**
   * Controlled open state. Omit to run uncontrolled from `defaultOpen`.
   * @default undefined
   */
  open?: boolean | undefined
  /**
   * Initial open state when `open` is omitted. The tour opens after mount.
   * @default false
   */
  defaultOpen?: boolean
  /**
   * Controlled `value` of the current step. The tour opens where it is, so set
   * it back to the first step to offer the tour again.
   */
  modelValue?: string | undefined
  /**
   * `value` of the step an uncontrolled tour opens at, each time. Omitted, that
   * is the first step.
   */
  defaultValue?: string | undefined
  /**
   * Resolves the element that receives focus at the end. Return `null` for the
   * element that had focus before the tour, or else the target of the last step.
   * @default undefined
   */
  returnFocus?: (() => HTMLElement | null) | undefined
  /**
   * Teleport target of the dialog and the backdrop. When not set, the nearest
   * `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
  /**
   * Text overrides, merged over the defaults.
   * @default {}
   */
  messages?: Partial<GhostTourMessages>
}

/** Events emitted by `GhostTour`. */
export interface GhostTourEmits {
  /** The open state should change. */
  'update:open': [open: boolean]
  /** The user went to another step. */
  'update:modelValue': [value: string]
  /** The user pressed Done. Before `update:open`. */
  finish: []
  /**
   * The user pressed Skip or `Escape` on the step with this value. Before
   * `update:open`. Not emitted when the app closes the tour.
   */
  dismiss: [payload: { value: string }]
}

/** Slot props of the default slot. */
export interface GhostTourSlotProps<T extends GhostTourStep = GhostTourStep> {
  /** The current step's record from `steps`. */
  readonly step: T
  /** Starts at 0. */
  readonly index: number
}

/** Slots of `GhostTour`. */
export interface GhostTourSlots<T extends GhostTourStep = GhostTourStep> {
  /** Optional content between the description and the buttons, such as a picture. */
  default?(props: GhostTourSlotProps<T>): unknown
}

/** Template ref contract for `GhostTour`. */
export interface GhostTourExposed {
  /** The dialog element while it is shown; null otherwise. */
  readonly element: HTMLElement | null
}
