/** Localized text for the remove controls, status messages, and native validation. */
export interface GhostTagsInputMessages {
  /** Accessible name of the native remove button for this tag. */
  removeLabel(value: string): string
  /** Announcement for the tags that an entry added, in list order. */
  added(values: readonly string[]): string
  /** Announcement after the tag is removed. */
  removed(value: string): string
  /** Announcement when a user entry already exists. */
  duplicate(value: string): string
  /** Message for the native required constraint on committed tags. */
  required: string
}

/** Public props for the native text entry and its committed tag list. */
export interface GhostTagsInputProps {
  /** Controlled committed tags. While undefined, the field keeps its own. */
  modelValue?: readonly string[] | undefined
  /** Initial uncontrolled tags and the reset baseline for either mode. */
  defaultValue?: readonly string[]
  /** Opt-in key and paste separators. Enter always commits. */
  delimiters?: readonly (',' | ';')[]
  /** Name of repeated form entries for the committed tags. */
  name?: string | undefined
  /** Suppresses editing, focus, and form submission. */
  disabled?: boolean
  /** Suppresses editing and removal while preserving focus and submission. */
  readonly?: boolean
  /** Requires a committed tag in an editable field. */
  required?: boolean
  /** Consumer-owned invalid state. */
  invalid?: boolean
  /** Reactive overrides. Omitted entries use the English defaults. */
  messages?: Partial<GhostTagsInputMessages> | undefined
}

/** Handle returned by a TagsInput template ref. */
export interface GhostTagsInputExposed {
  /** Native text entry, or null while unmounted. */
  readonly element: HTMLInputElement | null
  /** Focuses the native text entry. */
  focus(): void
  /** Removes focus from the native text entry. The draft stays uncommitted. */
  blur(): void
}
