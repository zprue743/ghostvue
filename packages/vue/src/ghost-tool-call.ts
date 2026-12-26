import type { GhostCodeBlockMessages } from './ghost-code-block'

/** What is happening to a tool call. The app owns it. */
export type GhostToolCallStatus =
  /** Proposed or queued. The input may still be arriving. */
  | 'pending'
  /** The app asks the person to decide. */
  | 'awaiting-approval'
  | 'running'
  | 'complete'
  | 'failed'
  /** The person said no. */
  | 'rejected'
  /** Stopped before it finished. */
  | 'cancelled'

export type GhostToolCallDecision = 'approve' | 'reject'

/** Payload of the {@link GhostToolCall} `decide` event. */
export interface GhostToolCallDecideEvent {
  callId: string
  decision: GhostToolCallDecision
  /** The `input` prop at the moment of the decision. */
  input: unknown
}

/** Text overrides for {@link GhostToolCall}, merged over the defaults. */
export interface GhostToolCallMessages {
  status: (status: GhostToolCallStatus) => string
  /** Title of the input. */
  input: string
  /** Shown in the details when there is neither an input nor a result. */
  noInput: string
  /** Title of the result. */
  output: string
  /** Title of the result when `status` is `failed`. */
  error: string
  /** Shown for a value that cannot be written as text. */
  unreadable: string
  approve: string
  reject: string
  /** Name of the group of buttons. */
  approvalLabel: (name: string) => string
  /** Accessible name of Approve. Keep the visible text in it. */
  approveLabel: (name: string) => string
  /** Accessible name of Reject. Keep the visible text in it. */
  rejectLabel: (name: string) => string
  /** Names a code block and its copy button, from its title and the tool's name. */
  payloadLabel: (section: string, name: string) => string
  /** Texts of the two code blocks. */
  code: Partial<GhostCodeBlockMessages>
}

/** Props for the headless and themed {@link GhostToolCall}. */
export interface GhostToolCallProps {
  /** The call's id, sent with every decision. A different id is a different call. */
  callId: string
  /** The tool's name, shown in the label and used in the names of the buttons. */
  name: string
  /**
   * What is happening to the call. Only `awaiting-approval` shows Approve and
   * Reject. Set it once `input` is final, and change it after every decision.
   * @default 'pending'
   */
  status?: GhostToolCallStatus
  /** The call's input. A string is shown as it is, anything else as JSON. */
  input?: unknown
  /** The result, or the error when `status` is `failed`. */
  output?: unknown
  /**
   * Controlled open state of the details (`v-model:open`). Every change is then
   * a request the parent may ignore.
   */
  open?: boolean | undefined
  /**
   * First state when `open` is omitted. Without it, the details start open only
   * when the call awaits approval.
   */
  defaultOpen?: boolean | undefined
  /**
   * Text overrides, merged over the defaults.
   * @default {}
   */
  messages?: Partial<GhostToolCallMessages>
}

/** Events emitted by {@link GhostToolCall}. */
export interface GhostToolCallEmits {
  /** Approve or Reject, once per request for approval. */
  decide: [event: GhostToolCallDecideEvent]
  /** The person toggles the details, or a request for approval opens or closes them. */
  'update:open': [open: boolean]
}

/** Slots of {@link GhostToolCall}. */
export interface GhostToolCallSlots {
  /** Replaces the name in the button. Text and inline markup only. */
  label?: (props: {
    /** The name as shown, with invisible characters written out. */
    name: string
    status: GhostToolCallStatus
    open: boolean
  }) => unknown
  /**
   * Replaces how the input is shown. While the call awaits approval, show all
   * of it.
   */
  input?: (props: {
    value: unknown
    /** The input as text, with invisible characters written out. */
    text: string
  }) => unknown
  /** Replaces how the result is shown. */
  output?: (props: {
    value: unknown
    /** The result as text. */
    text: string
    status: GhostToolCallStatus
  }) => unknown
  /**
   * Replaces the two buttons. The functions decide the request they were
   * rendered for, once.
   */
  approval?: (props: {
    approve: () => void
    reject: () => void
    /** `true` after either was called. */
    decided: boolean
  }) => unknown
  /** App controls after the details, always visible. */
  footer?: (props: { status: GhostToolCallStatus }) => unknown
}

/** Template ref contract of {@link GhostToolCall}. */
export interface GhostToolCallExposed {
  /** Root element; `null` when unmounted. */
  readonly element: HTMLElement | null
  /** Focuses the details button. Does nothing before there is one. */
  focus(options?: FocusOptions): void
  /** Removes focus from the details button. */
  blur(): void
}
