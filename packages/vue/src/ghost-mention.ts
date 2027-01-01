import type { Component, ComputedRef, InjectionKey, ShallowRef } from 'vue'

import type {
  GhostComboboxFlipOptions,
  GhostComboboxOffsetOptions,
  GhostComboboxPlacement,
  GhostComboboxShiftOptions,
  GhostComboboxStrategy,
} from './ghost-combobox'
import type { GhostPortalTarget } from './ghost-portal'
import type { MentionMatch } from './mention-text'

/** A character that starts suggestions. */
export interface GhostMentionTrigger {
  /** One character that is not a letter, digit or whitespace. */
  readonly char: string
  /**
   * Where the character counts. `'word'`: at the start of the text or after
   * whitespace, an opening bracket or a quote. `'line'`: only at the start of a
   * line. Default `'word'`.
   */
  readonly at?: 'word' | 'line'
}

/** Payload of the `search` event. */
export interface GhostMentionSearch {
  readonly trigger: string
  /** Text between the trigger and the caret. Empty right after the trigger. */
  readonly query: string
  /** Increases with every event, so that late results can be dropped. */
  readonly requestId: number
}

/** Payload of the `select` event, the only record of a mention. */
export interface GhostMentionSelection {
  readonly trigger: string
  /** `value` of the chosen option. */
  readonly value: string
  /** Inserted text, without the space added behind it. */
  readonly text: string
  /** Position of `text` in the new model value. */
  readonly start: number
  readonly end: number
}

/** Text that GhostMention announces or uses as a name. */
export interface GhostMentionMessages {
  /** Accessible name of the list. */
  listLabel: string
  /** Announced while `loading` is true. */
  loading: string
  /** Announced when the number of suggestions changes. */
  results: (count: number) => string
  /** Announced when `maxlength` leaves no room for the chosen suggestion. */
  tooLong: string
}

export interface GhostMentionProps {
  /** Controlled text. */
  modelValue?: string | undefined
  /** Initial uncontrolled text and form reset baseline. Read once at setup. */
  defaultValue?: string
  /** Characters that start suggestions. Defaults to `@`. */
  triggers?: readonly GhostMentionTrigger[] | undefined
  /** Results are on the way, so no suggestion can be chosen by key. */
  loading?: boolean
  /** Text overrides. */
  messages?: Partial<GhostMentionMessages> | undefined
}

/** Props of the default slot of GhostMention. */
export interface GhostMentionSlotProps {
  /** Whether the list is shown. */
  open: boolean
  /** Character of the active suggestion. */
  trigger: string | undefined
  query: string
}

export interface GhostMentionInputProps {
  /**
   * The text field: GhostTextarea when omitted. A component must take
   * `modelValue`, `defaultValue` and `onKeydown` as GhostTextarea does and
   * expose its native text field as `element`.
   */
  as?: Component | undefined
}

export interface GhostMentionContentProps {
  /** Side and alignment of the list at the trigger character. */
  placement?: GhostComboboxPlacement
  /** Distance from the trigger character, in pixels or as Floating UI offsets. */
  offset?: GhostComboboxOffsetOptions | boolean | undefined
  /**
   * Moves the list above the line when it would overflow below.
   * With `true`, it counts the last 8px before the edge as full.
   */
  flip?: boolean | GhostComboboxFlipOptions
  /**
   * Moves the list sideways to keep it in view.
   * With `true`, it stays 8px away from the edge.
   */
  shift?: boolean | GhostComboboxShiftOptions
  /** CSS positioning strategy. */
  strategy?: GhostComboboxStrategy
  /** Renders the open list in `portalTo` instead of in place. */
  portal?: boolean
  /** Where the open list is rendered. */
  portalTo?: GhostPortalTarget
}

export interface GhostMentionOptionProps {
  /** Identity, reported by `select`. Unique in the open list. */
  value: string
  /** The word for this suggestion: visible and inserted text by default. */
  textValue: string
  /**
   * Exact replacement for the trigger text. Defaults to the trigger followed
   * by `textValue`. An empty string removes the trigger text.
   */
  insertText?: string | undefined
  /** Shown but not chosen. */
  disabled?: boolean
}

/** Props of the default slot of GhostMentionOption. */
export interface GhostMentionOptionSlotProps {
  /** Whether `Enter` would choose this option. */
  highlighted: boolean
}

/** The native text field of a mention. */
export type GhostMentionField = HTMLTextAreaElement | HTMLInputElement

/** Template ref contract for GhostMentionInput. */
export interface GhostMentionInputExposed {
  /** Native text field. `null` before mount and after unmount. */
  readonly element: GhostMentionField | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Template ref contract for GhostMention. */
export interface GhostMentionExposed extends GhostMentionInputExposed {
  /** Closes the list and dismisses the active trigger, as `Escape` does. */
  close(): void
}

/** Template ref contract for GhostMentionContent. */
export interface GhostMentionContentExposed {
  /** The list surface. `null` while no suggestion is active. */
  readonly element: HTMLElement | null
}

/** Template ref contract for GhostMentionOption. */
export interface GhostMentionOptionExposed {
  readonly element: HTMLElement | null
}

/** A mounted option. The getters read its props, so reads are reactive. */
export interface MentionOption {
  readonly id: () => string
  readonly value: () => string
  readonly text: () => string
  readonly insertText: () => string | undefined
  readonly disabled: () => boolean
  readonly element: () => HTMLElement | null
}

export interface GhostMentionContext {
  readonly text: ComputedRef<string>
  readonly defaultText: string
  readonly setText: (value: string) => void
  readonly field: ShallowRef<GhostMentionField | null>
  readonly listboxId: ShallowRef<string>
  readonly surface: ShallowRef<HTMLElement | null>
  readonly match: ShallowRef<MentionMatch | undefined>
  readonly open: ComputedRef<boolean>
  readonly loading: ComputedRef<boolean>
  readonly listLabel: ComputedRef<string>
  readonly options: Set<MentionOption>
  /** Parts that give the list something to show without options. */
  readonly emptyParts: Set<symbol>
  readonly highlighted: ComputedRef<MentionOption | undefined>
  readonly highlight: (option: MentionOption) => void
  readonly choose: (option: MentionOption) => void
  readonly handleKeydown: (event: KeyboardEvent) => void
  /** Hides the list until the next edit, caret move or click. */
  readonly hide: () => void
}

export const ghostMentionContextKey: InjectionKey<GhostMentionContext> =
  Symbol('ghost-mention')
