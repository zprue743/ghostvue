import type {
  ButtonHTMLAttributes,
  ComputedRef,
  InjectionKey,
  ShallowRef,
  WritableComputedRef,
} from 'vue'

import type {
  GhostFileUploadMessages,
  GhostFileUploadRejection,
  GhostFileUploadSlotProps,
  GhostFileUploadValidate,
} from './ghost-file-upload'
import type { GhostTextareaProps } from './ghost-textarea'

/** Payload of the {@link GhostPromptComposer} `send` event: one sent draft. */
export interface GhostPromptComposerDraft {
  /** The text as typed, not trimmed. */
  text: string
  /** The same `File` objects, in the order of the list. */
  files: File[]
}

/** Text overrides for {@link GhostPromptComposer}, merged over the defaults. */
export interface GhostPromptComposerMessages extends GhostFileUploadMessages {
  /** Content of the send button. @default 'Send' */
  send: string
  /** Content of the stop button. @default 'Stop' */
  stop: string
}

/** Props for the headless and themed {@link GhostPromptComposer}. */
export interface GhostPromptComposerProps {
  /** The draft text (`v-model`). `undefined` is uncontrolled. */
  modelValue?: string | undefined
  /**
   * First text when `modelValue` is omitted, and the text a form reset restores.
   * @default ''
   */
  defaultValue?: string
  /** The draft's files (`v-model:files`). `undefined` is uncontrolled. */
  files?: File[] | undefined
  /**
   * First files when `files` is omitted, and the files a form reset restores.
   * @default []
   */
  defaultFiles?: File[]
  /**
   * Accepts files. While `false`, pasted and dropped files are ignored and the
   * file upload parts are disabled.
   * @default false
   */
  attachments?: boolean
  /** Native `accept` grammar: a picker hint that is also enforced on intake. */
  accept?: string | undefined
  /** Most files in one draft. Floored; not finite or below 1 is unlimited. */
  maxFiles?: number | undefined
  /** Per-file limit in bytes; equal is accepted. Not finite or negative is unset. */
  maxFileSize?: number | undefined
  /** Synchronous, pure check after `accept` and `maxFileSize`; return a string to reject. */
  validate?: GhostFileUploadValidate | undefined
  /**
   * A reply is on its way. Nothing can be sent, Stop is shown, and writing goes on.
   * @default false
   */
  busy?: boolean
  /**
   * The app's own reason not to send yet, such as a running upload. Writing goes on.
   * @default false
   */
  submitDisabled?: boolean
  /**
   * Disables every part.
   * @default false
   */
  disabled?: boolean
  /**
   * Text overrides, merged over the defaults.
   * @default {}
   */
  messages?: Partial<GhostPromptComposerMessages>
}

/** Events emitted by {@link GhostPromptComposer}. */
export interface GhostPromptComposerEmits {
  /** On every edit, and with `''` when a draft is sent. */
  'update:modelValue': [text: string]
  /** On every change of the files, and with `[]` when a draft with files is sent. */
  'update:files': [files: File[]]
  /** Once per sent draft, after the composer has emptied itself. */
  send: [draft: GhostPromptComposerDraft]
  /** Each time Stop is activated. */
  stop: []
  /** Chosen, dropped or pasted files that were not added. */
  reject: [rejections: GhostFileUploadRejection[]]
}

/** Default slot props of {@link GhostPromptComposer}. */
export interface GhostPromptComposerSlotProps extends Pick<
  GhostFileUploadSlotProps,
  'entries' | 'rejections' | 'remaining' | 'clearRejections' | 'openPicker'
> {
  /** There is text or a file, and nothing keeps it from being sent. */
  canSend: boolean
  /** The `busy` prop. */
  busy: boolean
}

/** Template ref contract of {@link GhostPromptComposer}. */
export interface GhostPromptComposerExposed {
  /** The form element. */
  readonly element: HTMLFormElement | null
  /** Focuses the input. */
  focus(options?: FocusOptions): void
  /** Blurs the input. */
  blur(): void
  /** Opens the native file picker; call inside a user gesture. */
  openPicker(): void
}

/** Props for {@link GhostPromptComposerInput}. */
export interface GhostPromptComposerInputProps extends Pick<
  GhostTextareaProps,
  'modelValue' | 'defaultValue' | 'readonly'
> {
  /**
   * Smallest height in rows.
   * @default 1
   */
  rows?: number
  /**
   * Largest height in rows while `autoResize` is on; longer text scrolls.
   * @default 8
   */
  maxRows?: number
  /**
   * Grow with the text.
   * @default true
   */
  autoResize?: boolean
  /**
   * `Enter` sends the draft; `Shift+Enter` makes a new line. `false` makes
   * `Enter` a new line too.
   * @default true
   */
  submitOnEnter?: boolean
}

/** Template ref contract of {@link GhostPromptComposerInput}. */
export interface GhostPromptComposerInputExposed {
  readonly element: HTMLTextAreaElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** {@link GhostPromptComposerSubmit} takes native button attributes only. */
export type GhostPromptComposerSubmitProps = ButtonHTMLAttributes

/** Template ref contract of {@link GhostPromptComposerSubmit}. */
export interface GhostPromptComposerSubmitExposed {
  readonly element: HTMLButtonElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** {@link GhostPromptComposerStop} takes native button attributes only. */
export type GhostPromptComposerStopProps = ButtonHTMLAttributes

/** Template ref contract of {@link GhostPromptComposerStop}. */
export interface GhostPromptComposerStopExposed {
  /** `null` while no reply is on its way, because the button is not rendered. */
  readonly element: HTMLButtonElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Internal context shared from the root to its parts. */
export interface GhostPromptComposerContext {
  text: WritableComputedRef<string>
  /** What a form reset restores; captured once by the root. */
  defaultText: string
  busy: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  canSend: ComputedRef<boolean>
  messages: ComputedRef<Partial<GhostPromptComposerMessages>>
  /** `canSend`, and no draft was sent since the last render (P3). */
  canSubmit: () => boolean
  /** Takes files from a paste. Returns whether the composer accepts files. */
  addPastedFiles: (files: File[]) => boolean
  /** The mounted textarea. */
  input: ShallowRef<HTMLTextAreaElement | null>
  stop: () => void
}

export const ghostPromptComposerContextKey: InjectionKey<GhostPromptComposerContext> =
  Symbol('ghost-prompt-composer')
