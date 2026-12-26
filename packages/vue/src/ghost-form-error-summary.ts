import type { HTMLAttributes } from 'vue'

/** Localized text of {@link GhostFormErrorSummary}. */
export interface GhostFormErrorSummaryMessages {
  /**
   * Heading text for the number of entries.
   * @default () => 'There is a problem'
   */
  title: (count: number) => string
}

/** One entry of the list: a form-level error, or the errors of one path. */
export interface GhostFormErrorSummaryItem {
  /** Dot path of the issue, or `null` for a form-level error. */
  readonly path: string | null
  /** First message, the one `GhostFieldError` shows by default. */
  readonly message: string
  /** Every message of the path. */
  readonly messages: readonly string[]
  /** `#id` of the control, or `undefined` when no enabled one is mounted. */
  readonly href: string | undefined
}

/** Payload of the `select` event. */
export interface GhostFormErrorSummarySelectPayload {
  /** The activated entry. */
  readonly item: GhostFormErrorSummaryItem
  /** Keeps focus where it is. Call `focusItem(path)` when the field is ready. */
  readonly preventDefault: () => void
}

/** Default slot props of {@link GhostFormErrorSummary}. */
export interface GhostFormErrorSummarySlotProps {
  readonly items: readonly GhostFormErrorSummaryItem[]
  /**
   * Focuses the control of `path`. Returns `false` when no enabled, visible
   * control was found.
   */
  readonly focusItem: (path: string) => boolean
}

/** Heading level of the title. */
export type GhostFormErrorSummaryHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

/**
 * Unstyled {@link GhostFormErrorSummary} props. Native attributes fall through
 * to the root.
 */
export interface GhostFormErrorSummaryProps extends /* @vue-ignore */ Omit<
  HTMLAttributes,
  'onSelect'
> {
  /**
   * Level of the native heading around the title.
   * @default 2
   */
  headingLevel?: GhostFormErrorSummaryHeadingLevel
  /**
   * The summary takes focus when a submit attempt ends with errors. `false`
   * leaves the focus rule of `GhostForm` alone.
   * @default true
   */
  focusOnSubmit?: boolean
  /** Localized text. */
  messages?: Partial<GhostFormErrorSummaryMessages> | undefined
}

/** Template ref contract of {@link GhostFormErrorSummary}. */
export interface GhostFormErrorSummaryExposed {
  /** Root element while the summary has an entry; otherwise null. */
  readonly element: HTMLElement | null
  /** Focuses the root. Does nothing while there is no entry. */
  focus: (options?: FocusOptions) => void
  /**
   * Focuses the control of `path`. Returns `false` when no enabled, visible
   * control was found.
   */
  focusItem: (path: string) => boolean
}
