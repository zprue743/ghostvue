import type { GhostHostAttributes } from './ghost-host-attributes'

/**
 * How an edit is committed. `blur`: Enter or leaving the field. `action`: Enter
 * or the Save button.
 */
export type GhostEditableCommitOn = 'blur' | 'action'

/** Text that GhostEditable renders or exposes to assistive technology. */
export interface GhostEditableMessages {
  /** Description of the edit button. Its name is the visible value. */
  edit: (label: string) => string
  save: string
  cancel: string
  /** Announced when the value changed elsewhere and the draft was dropped. */
  changedElsewhere: (label: string) => string
}

export interface GhostEditableOwnProps {
  /** What the value is, for example "Project title". Names the text field. */
  label: string
  /** Controlled committed value. */
  modelValue?: string | undefined
  /** Initial uncontrolled value and form reset baseline. Captured at setup. */
  defaultValue?: string | undefined
  /** Controlled edit mode. */
  editing?: boolean | undefined
  /** Initial edit mode when `editing` is omitted. */
  defaultEditing?: boolean
  /** Whether leaving the field commits, or only Enter and the Save button. */
  commitOn?: GhostEditableCommitOn
  /** Shown when the value is empty, in both modes. */
  placeholder?: string | undefined
  /** Runs on commit. A returned message blocks the commit and is shown. */
  validate?: ((draft: string) => string | undefined) | undefined
  /** Error state of the app, for example after a refused save. */
  invalid?: boolean
  /** Disables the edit button. The value is not submitted. */
  disabled?: boolean
  /** Shows plain text without an edit button. The value is submitted. */
  readonly?: boolean
  /** Submits the committed value under this form field name. */
  name?: string | undefined
  /** Id of an external form. */
  form?: string | undefined
  /** Text overrides. */
  messages?: Partial<GhostEditableMessages> | undefined
}

/** Native `input` attributes that GhostEditable forwards to its field. */
export type GhostEditableHostAttributes = GhostHostAttributes<
  'input',
  'disabled' | 'form' | 'name' | 'onCancel' | 'placeholder' | 'readonly'
>

/** Props of GhostEditable, including the native `input` attributes. */
export type GhostEditableProps = GhostEditableOwnProps &
  GhostEditableHostAttributes

/**
 * Why an edit ended without a commit. `user`: Escape or Cancel. `changed`: the
 * value changed elsewhere. `closed`: the parent ended the edit, or the control
 * became disabled, read-only or unmounted.
 */
export type GhostEditableCancelReason = 'user' | 'changed' | 'closed'

/** Payload of the `cancel` event, which fires only for a changed draft. */
export interface GhostEditableCancelDetail {
  reason: GhostEditableCancelReason
  draft: string
}

/** Template ref contract for GhostEditable. */
export interface GhostEditableExposed {
  /** The edit button or the field, whichever is rendered. */
  readonly element: HTMLButtonElement | HTMLInputElement | null
  /** Focuses the edit button or the field. */
  focus: (options?: FocusOptions) => void
  /** Opens the field. */
  edit: () => void
  /** Commits the draft. Returns `false` when validation blocks it. */
  commit: () => boolean
  /** Ends the edit without a commit. */
  cancel: () => void
}

export const defaultGhostEditableMessages: GhostEditableMessages = {
  edit: (label) => `Edit ${label}`,
  save: 'Save',
  cancel: 'Cancel',
  changedElsewhere: (label) => `${label} changed. Your edit was not saved.`,
}
