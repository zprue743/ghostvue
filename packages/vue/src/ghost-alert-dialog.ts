import type { GhostPortalTarget } from './ghost-portal'

/** Built-in texts of {@link GhostAlertDialog}, merged over the defaults. */
export interface GhostAlertDialogMessages {
  /** The cancel button. "Cancel" */
  cancel: string
  /** Announced while the action runs. "Working" */
  pending: string
  /** Shown and announced when the action fails. "That did not work. Try again." */
  failed: string | ((error: unknown) => string)
}

/** Props for the headless and themed {@link GhostAlertDialog}. */
export interface GhostAlertDialogProps {
  /**
   * Controlled open state. Omit to run uncontrolled from `defaultOpen`.
   * @default undefined
   */
  open?: boolean | undefined
  /**
   * Initial open state when `open` is omitted.
   * @default false
   */
  defaultOpen?: boolean
  /** The question. Names the dialog. */
  title: string
  /** What will happen. Describes the dialog. */
  description: string
  /** Text of the confirm button. Name the action, such as "Delete workspace". */
  confirmLabel: string
  /**
   * Runs once on confirm. The dialog closes when it returns, or when the
   * promise it returns resolves, and stays open with `messages.failed` when it
   * throws or rejects. A promise that never settles keeps the dialog open, so
   * give a request its own timeout.
   */
  action: () => unknown
  /**
   * Blocks confirming, for example until the user has typed a name.
   * @default false
   */
  confirmDisabled?: boolean
  /**
   * Resolves the element that receives focus on close, also after Cancel.
   * Return `null` to use the element that had focus when the dialog opened.
   * @default undefined
   */
  returnFocus?: (() => HTMLElement | null) | undefined
  /**
   * Teleport target of the surface and the backdrop. When not set, the nearest
   * `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
  /**
   * Text overrides, merged over the defaults.
   * @default {}
   */
  messages?: Partial<GhostAlertDialogMessages>
}

/** Events emitted by {@link GhostAlertDialog}. */
export interface GhostAlertDialogEmits {
  /** The open state should change. */
  'update:open': [open: boolean]
  /**
   * The user pressed Cancel, `Escape` or another close control in the dialog.
   * Before `update:open`. Not emitted when the app closes the dialog.
   */
  cancel: []
}

/** Slots of {@link GhostAlertDialog}. */
export interface GhostAlertDialogSlots {
  /** Optional opener, such as a `GhostDialogTrigger`. */
  trigger?(props: {
    /** Whether the dialog is open. */
    open: boolean
  }): unknown
  /** Optional content between the description and the buttons. */
  default?(props: {
    /** Whether the confirmed action is still running. */
    pending: boolean
  }): unknown
}
