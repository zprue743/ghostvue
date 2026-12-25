import type {
  GhostClipboardMessages,
  GhostClipboardState,
} from './ghost-clipboard'

/** Built-in texts of {@link GhostCopyButton}, merged over the defaults. */
export interface GhostCopyButtonMessages extends GhostClipboardMessages {
  /** Content of the button when the default slot is empty. "Copy" */
  copy: string
  /** Announced after a successful write. "Copied" */
  copied: string
  /** Announced after a failed write. "Copy failed." */
  failed: string
}

/** Props for the headless and themed {@link GhostCopyButton}. */
export interface GhostCopyButtonProps {
  /**
   * What to copy, written exactly as given. A string is read as last rendered.
   * A function is called once per activation; it must return the text itself,
   * not a promise, because a write that starts after the click can be rejected.
   */
  text: string | (() => string)
  /**
   * Native `disabled` on the button. `copy()` then writes nothing.
   * @default false
   */
  disabled?: boolean
  /**
   * How long `copied` lasts, in ms. `0`, a negative number, or a non-finite
   * number keeps it until the next copy or until `text` changes.
   * @default 2000
   */
  copiedDuration?: number
  /**
   * Text overrides, merged over the defaults.
   * @default {}
   */
  messages?: Partial<GhostCopyButtonMessages>
}

/** Payload of the {@link GhostCopyButton} `copySettled` event. */
export interface GhostCopyButtonCopySettledEvent {
  /** The text that was written. */
  readonly text: string
  readonly ok: boolean
}

/** Events emitted by {@link GhostCopyButton}. */
export interface GhostCopyButtonEmits {
  /**
   * After a write settles, only for the latest one. Not named `copy`, so
   * `@copy` keeps meaning the native DOM event.
   */
  copySettled: [event: GhostCopyButtonCopySettledEvent]
}

/** Default slot props of {@link GhostCopyButton}. */
export interface GhostCopyButtonSlotProps {
  /** Result of the latest copy. */
  state: GhostClipboardState
}

/** Template ref contract of {@link GhostCopyButton}. */
export interface GhostCopyButtonExposed {
  /** The native button after mount, or `null` before mount. */
  readonly element: HTMLButtonElement | null
  /** Moves focus to the button when it is mounted and enabled. */
  focus(options?: FocusOptions): void
  /** Removes focus from the button. */
  blur(): void
  /**
   * Copies like a press and resolves whether the write succeeded. Resolves
   * `false` while disabled, and rejects when a `text` function throws. Call it
   * directly from the event handler, not after an `await`.
   */
  copy(): Promise<boolean>
}
