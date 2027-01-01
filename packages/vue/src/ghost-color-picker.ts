import type { Component, ComputedRef, InjectionKey, Ref } from 'vue'

import type { ColorPickerChannels } from './color-picker-color'
import type {
  GhostPopoverFlipOptions,
  GhostPopoverOffsetOptions,
  GhostPopoverPlacement,
  GhostPopoverShiftOptions,
  GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostPortalTarget } from './ghost-portal'
import type { ComboboxDialogContext } from './use-combobox-dialog-trigger'

/** A prepared color. */
export interface GhostColorPickerSwatch {
  /** Hex color. */
  readonly value: string
  /** Its name, because a color alone has none. */
  readonly label: string
}

/** Text that GhostColorPicker shows, announces or uses as a name. */
export interface GhostColorPickerMessages {
  /** Shown in the trigger without a color. */
  empty: string
  hue: string
  saturation: string
  brightness: string
  opacity: string
  /** Label of the text field. */
  hex: string
  /** Accessible name of the prepared colors. */
  swatches: string
  /** Shown below the text field when `Enter` finds no color in it. */
  invalid: string
  /** Native validation message of a required field without a color. */
  required: string
}

export interface GhostColorPickerProps {
  /** Controlled hex color. `null` is no color. */
  modelValue?: string | null | undefined
  /** Initial uncontrolled color, which a form reset restores. */
  defaultValue?: string | null
  /** Controlled open state. */
  open?: boolean | undefined
  /** Initial open state. */
  defaultOpen?: boolean
  /** Prepared colors. */
  swatches?: readonly GhostColorPickerSwatch[]
  /** Adds an opacity slider and eight-digit values. */
  alpha?: boolean
  /** Disables every part. Nothing is submitted. */
  disabled?: boolean
  /** Native validation. Needs `name`. */
  required?: boolean
  /** Marks the trigger and the text field as invalid. */
  invalid?: boolean
  /** Form field name. */
  name?: string | undefined
  /** Id of an external form. */
  form?: string | undefined
  /** Text overrides. */
  messages?: Partial<GhostColorPickerMessages> | undefined
}

/** Valid `as` targets for GhostColorPickerTrigger. */
export type GhostColorPickerTriggerElement = string | Component

export interface GhostColorPickerTriggerProps {
  /** Tag name or component rendered for the closed field. */
  as?: GhostColorPickerTriggerElement
  /** Disables the trigger only. */
  disabled?: boolean
}

/** Props of the default slot of GhostColorPickerTrigger. */
export interface GhostColorPickerTriggerSlotProps {
  /** The current color as it was supplied, or `null`. */
  value: string | null
  /** Label of the prepared color that matches it. */
  label: string | undefined
}

export interface GhostColorPickerContentProps {
  /** Preferred placement relative to the trigger. */
  placement?: GhostPopoverPlacement
  /** Distance from the trigger, in pixels or as Floating UI offsets. */
  offset?: GhostPopoverOffsetOptions | boolean | undefined
  /**
   * Moves the content to the other side when it would overflow.
   * With `true`, it counts the last 8px before the edge as full.
   */
  flip?: boolean | GhostPopoverFlipOptions
  /**
   * Moves the content sideways to keep it in view.
   * With `true`, it stays 8px away from the edge.
   */
  shift?: boolean | GhostPopoverShiftOptions
  /** CSS positioning strategy. */
  strategy?: GhostPopoverStrategy
  /** Renders the content in `portalTo` instead of in place. */
  portal?: boolean
  /** Where the open content is rendered. */
  portalTo?: GhostPortalTarget
}

/** Template ref contract for GhostColorPicker. */
export interface GhostColorPickerExposed {
  /** Focuses the trigger, or the first control when there is no trigger. */
  focus: (options?: FocusOptions) => void
}

/** Template ref contract for the trigger, content and panel parts. */
export interface GhostColorPickerPartExposed {
  readonly element: HTMLElement | null
}

export const defaultGhostColorPickerMessages: GhostColorPickerMessages = {
  empty: 'No color',
  hue: 'Hue',
  saturation: 'Saturation',
  brightness: 'Brightness',
  opacity: 'Opacity',
  hex: 'Hex color',
  swatches: 'Swatches',
  invalid: 'Enter a hex color, such as #1d4ed8.',
  required: 'Choose a color.',
}

/** @internal Shared by the parts. Not exported from the package entry. */
export interface GhostColorPickerContext extends ComboboxDialogContext {
  /** The supplied color, or `null` when it is missing or not a hex color. */
  value: ComputedRef<string | null>
  /** The same color as `#rrggbbaa`. */
  color: ComputedRef<string | null>
  /** Where the sliders and the area stand. */
  channels: Readonly<Ref<ColorPickerChannels>>
  alpha: ComputedRef<boolean>
  messages: ComputedRef<GhostColorPickerMessages>
  /** Prepared colors with a valid value, which is `#rrggbbaa` here. */
  swatches: ComputedRef<readonly GhostColorPickerSwatch[]>
  /** Position of the first prepared color that is the current one, or -1. */
  swatchIndex: ComputedRef<number>
  /** Counts the attempts to change the color, also refused ones. */
  changes: Readonly<Ref<number>>
  /** Changes the color, and the channels when they are not to follow from it. */
  setColor: (color: string | null, channels?: ColorPickerChannels) => void
  /** Goes back to an earlier color, with the opacity that it had. */
  restoreColor: (color: string | null, channels: ColorPickerChannels) => void
  setChannels: (channels: Partial<ColorPickerChannels>) => void
  /** Text of the text field. */
  text: ComputedRef<string>
  /** The text was edited and not committed yet. */
  hasDraft: ComputedRef<boolean>
  /** `Enter` found no color in the draft. */
  draftInvalid: Readonly<Ref<boolean>>
  setDraft: (text: string) => void
  commitDraft: (reason: 'enter' | 'leave') => void
  discardDraft: () => void
  panelElement: Ref<HTMLElement | null>
}

export const ghostColorPickerContextKey: InjectionKey<GhostColorPickerContext> =
  Symbol('ghost-color-picker')
