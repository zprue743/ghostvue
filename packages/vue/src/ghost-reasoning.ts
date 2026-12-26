import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

/**
 * Whether summaries are still arriving. A stopped or failed run is `complete`:
 * nothing more will arrive.
 */
export type GhostReasoningStatus = 'streaming' | 'complete'

/** Text overrides for {@link GhostReasoning}, merged over the defaults. */
export interface GhostReasoningMessages {
  /** Label while streaming. Default: `'Reasoning in progress'`. */
  streaming: string
  /** Label once complete. Default: `'Reasoning'`. */
  complete: string
}

/** Props for the headless and themed {@link GhostReasoning}. */
export interface GhostReasoningProps {
  /**
   * Whether summaries are still arriving. Completing closes the disclosure and
   * starting again opens it, until the reader toggles it. Sets `data-status`.
   * @default 'complete'
   */
  status?: GhostReasoningStatus
  /**
   * Controlled open state (`v-model:open`). Every change is then a request the
   * parent may ignore. Omit it to let the component keep the state.
   */
  open?: boolean | undefined
  /**
   * First state when `open` is omitted. Without it, the disclosure starts open
   * while streaming and closed when complete.
   */
  defaultOpen?: boolean | undefined
  /**
   * Closes the disclosure when `status` becomes `complete`. `false` leaves it
   * as it is.
   * @default true
   */
  collapseOnComplete?: boolean
  /** Label text, merged over the defaults. */
  messages?: Partial<GhostReasoningMessages>
}

/** Props passed to both {@link GhostReasoning} slots. */
export interface GhostReasoningSlotProps {
  status: GhostReasoningStatus
  open: boolean
}

/** Methods and state exposed by a template ref to {@link GhostReasoning}. */
export interface GhostReasoningExposed {
  /** Root element; `null` when unmounted. */
  readonly element: HTMLElement | null
  /** Focuses the button. Does nothing while there is no content. */
  focus(options?: FocusOptions): void
  /** Removes focus from the button. */
  blur(): void
}

/** Options for {@link useGhostReasoning}. */
export interface UseGhostReasoningOptions {
  /** Progress of the reasoning. `complete` by default. */
  status?: MaybeRefOrGetter<GhostReasoningStatus | undefined>
  /** Controlled open state. Without it, the composable keeps its own. */
  open?: MaybeRefOrGetter<boolean | undefined>
  /** Initial open state. By default open while `status` is `streaming`. */
  defaultOpen?: MaybeRefOrGetter<boolean | undefined>
  /** Whether completing closes the disclosure. `true` by default. */
  collapseOnComplete?: MaybeRefOrGetter<boolean | undefined>
  /** Called with the requested open state, by the reader or automatically. */
  onOpenChange?: (open: boolean) => void
  /**
   * The element that holds the summaries. While focus is inside it, completing
   * does not close the disclosure.
   */
  contentElement?: MaybeRefOrGetter<HTMLElement | null | undefined>
}

/** State and ids returned by {@link useGhostReasoning}. */
export interface UseGhostReasoningReturn {
  /** Whether the content is shown. */
  isOpen: Readonly<Ref<boolean>>
  /** Toggles as the reader's choice, which ends the automatic behavior. */
  toggle: () => void
  /** Id for the button. */
  triggerId: ComputedRef<string>
  /** Id for the content, for the button's `aria-controls`. */
  contentId: ComputedRef<string>
}
