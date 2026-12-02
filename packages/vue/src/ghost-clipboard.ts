import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

/**
 * Clipboard helper state. `copied` returns to `idle` after `copiedDuration`;
 * `failed` stays until the next `copy()` or `reset()`.
 */
export type GhostClipboardState = 'idle' | 'copied' | 'failed'

/** Texts {@link useGhostClipboard} announces when a write settles. */
export interface GhostClipboardMessages {
  /** Announced after a successful write. */
  copied: string
  /** Announced after a failed write. */
  failed: string
}

/**
 * Live region content. Render `text` in a child keyed by `key`
 * (`<span :key="announcement.key">`) so equal consecutive texts re-announce.
 */
export interface GhostClipboardAnnouncement {
  /** Changes on every announcement, so equal consecutive texts re-announce. */
  key: number
  text: string
}

/** Options for {@link useGhostClipboard}. */
export interface UseGhostClipboardOptions {
  /**
   * How long `copied` lasts before `state` returns to `idle`, in ms.
   * Default 2000. `0`, a negative number, or a non-finite number keeps
   * `copied` until the next `copy()` or `reset()`.
   */
  copiedDuration?: MaybeRefOrGetter<number>
  /** Overrides for the announced texts. Read when each write settles. */
  messages?: MaybeRefOrGetter<Partial<GhostClipboardMessages> | undefined>
}

/** Reactive state and actions returned by {@link useGhostClipboard}. */
export interface UseGhostClipboardReturn {
  /** Result of the latest `copy()`. */
  state: Readonly<Ref<GhostClipboardState>>
  /** Live region content for the latest result; empty while idle. */
  announcement: Readonly<Ref<GhostClipboardAnnouncement>>
  /** Spread on the element that renders `announcement.text`. */
  liveRegionProps: ComputedRef<{
    role: 'status'
    'aria-live': 'polite'
    'aria-atomic': 'true'
  }>
  /**
   * Writes `text`; resolves the write result. Never rejects. Call it directly
   * from the event handler (no `await` before it) so the write stays inside
   * the user gesture.
   */
  copy: (text: string) => Promise<boolean>
  /**
   * Returns to `idle`, clears the timer and the announcement text. Writes
   * still pending resolve their own result but change nothing.
   */
  reset: () => void
}
