import type { MaybeRefOrGetter } from 'vue'

/**
 * Inline side a message sits on. Logical: `end` is the right side in LTR and
 * the left in RTL. Conventionally `end` is the current user.
 */
export type GhostChatMessageSide = 'start' | 'end'

/**
 * Arrival state. `typing` shows the typing indicator in place of the content;
 * `complete` and `streaming` differ only in `data-status`.
 */
export type GhostChatMessageStatus = 'complete' | 'typing' | 'streaming'

/** Props for the unstyled {@link GhostChatMessage} component. */
export interface GhostChatMessageProps {
  /**
   * Which inline side the message sits on. Never changes DOM or reading
   * order, only `data-side` and the themed layout.
   * @default 'start'
   */
  side?: GhostChatMessageSide
  /**
   * Arrival state. `typing` renders the typing indicator instead of the
   * default slot. The component never sets `aria-busy`.
   * @default 'complete'
   */
  status?: GhostChatMessageStatus
  /**
   * Visually hidden text read in place of the typing dots while `status` is
   * `typing`. Localize it, usually with the author ("Ada is typing").
   * @default 'Typing'
   */
  typingLabel?: string
}

/** Options for {@link useGhostChatMessage}. */
export interface UseGhostChatMessageOptions {
  side?: MaybeRefOrGetter<GhostChatMessageSide | undefined>
  status?: MaybeRefOrGetter<GhostChatMessageStatus | undefined>
  /** Whether a header is rendered; controls the default `aria-labelledby`. */
  hasHeader?: MaybeRefOrGetter<boolean | undefined>
}
