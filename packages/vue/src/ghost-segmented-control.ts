import type {
  Component,
  ComputedRef,
  InjectionKey,
  MaybeRefOrGetter,
  Ref,
} from 'vue'

import type { TextDirection } from './use-roving-focus'
import { resolveToggleGroupHtmlElement } from './ghost-toggle-group'

/** Controlled value for {@link GhostSegmentedControl}. */
export type GhostSegmentedControlValue = string | undefined

/**
 * Value emitted by `update:modelValue` for a {@link GhostSegmentedControl}:
 * `undefined` is only possible with `deselectable`. The conditional
 * distributes, so a `deselectable` that is only known at runtime includes it.
 */
export type GhostSegmentedControlModelValue<
  Value extends string = string,
  Deselect extends boolean = false,
> = Deselect extends true ? Value | undefined : Value

export type GhostSegmentedControlOrientation = 'horizontal' | 'vertical'

/** Valid `as` targets for {@link GhostSegmentedControl}. */
export type GhostSegmentedControlElement = string | Component

/** Valid `as` targets for {@link GhostSegmentedControlItem}. */
export type GhostSegmentedControlItemElement = string | Component

/** Props for the {@link GhostSegmentedControl} root. */
export interface GhostSegmentedControlProps {
  /**
   * Controlled selection. Omit for uncontrolled mode.
   * @default undefined
   */
  modelValue?: GhostSegmentedControlValue
  /**
   * Initial selection when `modelValue` is omitted.
   * @default undefined
   */
  defaultValue?: GhostSegmentedControlValue
  /**
   * Arrow-key roving layout and indicator slide axis, rendered as
   * `data-orientation` on the root for styling. No `aria-orientation` is
   * rendered: ARIA does not allow it on `role="group"`.
   * @default 'horizontal'
   */
  orientation?: GhostSegmentedControlOrientation
  /**
   * Explicit text direction for horizontal arrow keys. When omitted, they
   * follow the computed CSS `direction`.
   */
  dir?: TextDirection
  /**
   * Root host element. Must not be interactive itself.
   * @default 'div'
   */
  as?: GhostSegmentedControlElement
  /**
   * Disables toggling for every item.
   * @default false
   */
  disabled?: boolean
  /**
   * When false, pressing the active segment keeps it selected.
   * @default false
   */
  deselectable?: boolean
}

/** Props for {@link GhostSegmentedControlItem}. */
export interface GhostSegmentedControlItemProps {
  /**
   * Tag name or component for the segment control.
   * @default 'button'
   */
  as?: GhostSegmentedControlItemElement
  /** Stable value identifying this item in the group model. */
  value: string
  /**
   * Disables this item and removes it from roving focus.
   * @default false
   */
  disabled?: boolean
}

/** Methods and state exposed by a template ref to {@link GhostSegmentedControl}. */
export interface GhostSegmentedControlExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Methods and state exposed by a template ref to {@link GhostSegmentedControlItem}. */
export interface GhostSegmentedControlItemExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Options for {@link useGhostSegmentedControl}. */
export interface UseGhostSegmentedControlOptions {
  modelValue?: MaybeRefOrGetter<GhostSegmentedControlValue>
  defaultValue?: MaybeRefOrGetter<GhostSegmentedControlValue>
  orientation?: MaybeRefOrGetter<GhostSegmentedControlOrientation>
  dir?: MaybeRefOrGetter<TextDirection | undefined>
  disabled?: MaybeRefOrGetter<boolean>
  deselectable?: MaybeRefOrGetter<boolean>
  /** Called with the new value. */
  onValueChange?: (value: GhostSegmentedControlValue) => void
}

/** Reactive state and helpers returned by {@link useGhostSegmentedControl}. */
export interface UseGhostSegmentedControlReturn {
  modelValue: Ref<GhostSegmentedControlValue>
  orientation: ComputedRef<GhostSegmentedControlOrientation>
  dir: ComputedRef<TextDirection | undefined>
  /** Whether the whole group is disabled. */
  groupDisabled: ComputedRef<boolean>
  deselectable: ComputedRef<boolean>
  /** Whether the item with this value is pressed. */
  isPressed: (value: string) => boolean
  /** Opens it when closed and closes it when open. */
  toggle: (value: string) => void
  /** Adds an item. Call it when the item mounts. */
  registerItem: (value: string, disabled: boolean) => void
  /** Updates whether a registered item is disabled. */
  setItemDisabled: (value: string, disabled: boolean) => void
  /** Removes an item. Call it when the item unmounts. */
  unregisterItem: (value: string) => void
  /** Value of the one item in the Tab order. */
  tabStopValue: ComputedRef<string | undefined>
  /** Changes whenever a registered item changes. Read it in a computed that depends on the items. */
  registryVersion: Ref<number>
  /** Registration order of item values (SSR-safe indicator index). */
  itemOrder: Ref<string[]>
  /** Selected index in `itemOrder`, or `-1` when none. */
  selectedIndex: ComputedRef<number>
  /** Number of registered items. */
  itemCount: ComputedRef<number>
  /** Align `itemOrder` with DOM after mount; no-op when DOM has no items. */
  reconcileItemOrderFromDom: (root: HTMLElement) => void
}

/** Internal context shared between segmented control parts. */
export interface GhostSegmentedControlContext {
  modelValue: Ref<GhostSegmentedControlValue>
  orientation: ComputedRef<GhostSegmentedControlOrientation>
  dir: ComputedRef<TextDirection | undefined>
  groupDisabled: ComputedRef<boolean>
  isPressed: (value: string) => boolean
  toggle: (value: string) => void
  registerItem: (value: string, disabled: boolean) => void
  setItemDisabled: (value: string, disabled: boolean) => void
  unregisterItem: (value: string) => void
  tabStopValue: ComputedRef<string | undefined>
  registryVersion: Ref<number>
  itemCount: ComputedRef<number>
  selectedIndex: ComputedRef<number>
  syncSelectionTabStops: (groupRoot: HTMLElement) => void
}

export const ghostSegmentedControlContextKey: InjectionKey<GhostSegmentedControlContext> =
  Symbol('ghost-segmented-control')

export { resolveToggleGroupHtmlElement as resolveSegmentedControlHtmlElement }
