import type { ComputedRef, InjectionKey, ShallowRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'

/** Direction of the row of items in {@link GhostNavigationMenu}. */
export type GhostNavigationMenuOrientation = 'horizontal' | 'vertical'

/** Props for the headless and themed {@link GhostNavigationMenu}. */
export interface GhostNavigationMenuProps {
  /**
   * The `value` of the open item. `undefined` means that none is open.
   * @default undefined
   */
  modelValue?: string | undefined
  /**
   * The item that is open at first when `modelValue` is omitted.
   * @default undefined
   */
  defaultValue?: string | undefined
  /**
   * `vertical` opens panels in place, below their trigger, by click only.
   * @default 'horizontal'
   */
  orientation?: GhostNavigationMenuOrientation
  /**
   * Whether a mouse opens panels by hovering. No effect when `vertical`.
   * @default true
   */
  openOnHover?: boolean
  /**
   * Milliseconds the pointer rests on a trigger before its panel opens, also
   * when another panel is open.
   * @default 100
   */
  openDelay?: number
  /**
   * Milliseconds after the pointer has left the trigger and panel before the
   * panel closes.
   * @default 300
   */
  closeDelay?: number
  /**
   * Closes the open panel when the user follows a link in the menu, or goes back
   * or forward in history.
   * @default true
   */
  closeOnNavigate?: boolean
}

/** Events of {@link GhostNavigationMenu}. */
export interface GhostNavigationMenuEmits {
  /**
   * Another item opened, or the open one closed. Moving from one item to another
   * emits once.
   */
  'update:modelValue': [value: string | undefined]
}

/** {@link GhostNavigationMenuList} has no props of its own. */
export type GhostNavigationMenuListProps = GhostHostAttributes<'ul'>

/** Props for {@link GhostNavigationMenuItem}. */
export interface GhostNavigationMenuItemProps {
  /**
   * Identifies the item in `v-model`. Required when the item has a trigger, and
   * unique in the menu.
   * @default undefined
   */
  value?: string | undefined
}

/** Props for {@link GhostNavigationMenuTrigger}. */
export interface GhostNavigationMenuTriggerProps {
  /**
   * Disables the button. An open panel closes.
   * @default false
   */
  disabled?: boolean
}

/** Props of the default slot of {@link GhostNavigationMenuTrigger}. */
export interface GhostNavigationMenuTriggerSlotProps {
  /** Whether the panel of this trigger is open. */
  open: boolean
}

/** {@link GhostNavigationMenuContent} has no props of its own. */
export type GhostNavigationMenuContentProps = GhostHostAttributes<'div'>

/**
 * Template ref contract for {@link GhostNavigationMenu} and its parts.
 */
export interface GhostNavigationMenuExposed {
  /** The element after mount; null before mount, and for a closed panel. */
  readonly element: HTMLElement | null
}

/** One item, as its parts and the root know it. */
export interface NavigationMenuItem {
  readonly value: () => string | undefined
  readonly isDisabled: ShallowRef<boolean>
  /** Set while the item is being removed. */
  isLeaving: boolean
  readonly element: Readonly<ShallowRef<HTMLElement | null>>
  readonly trigger: ShallowRef<HTMLButtonElement | null>
  /** The panel, also while it closes. */
  readonly panel: ShallowRef<HTMLElement | null>
  readonly hasPanel: ShallowRef<boolean>
  readonly isOpen: ComputedRef<boolean>
  readonly defaultContentId: ComputedRef<string>
  readonly contentId: ComputedRef<string>
  readonly setContentId: (id: string | null) => void
}

/** What the root shares with its parts. */
export interface NavigationMenuContext {
  readonly orientation: ComputedRef<GhostNavigationMenuOrientation>
  readonly openItem: ComputedRef<NavigationMenuItem | undefined>
  /** Adds an item and returns the function that removes it. */
  readonly register: (item: NavigationMenuItem) => () => void
  readonly press: (item: NavigationMenuItem) => void
  readonly click: (item: NavigationMenuItem, event: MouseEvent) => void
  readonly triggerMove: (item: NavigationMenuItem, event: PointerEvent) => void
  readonly triggerLeave: (item: NavigationMenuItem, event: PointerEvent) => void
  readonly panelEnter: (event: PointerEvent) => void
  readonly panelLeave: (event: PointerEvent) => void
  /** The user pressed something in the panel. */
  readonly keepOpen: () => void
  /** Moves focus out of a panel that is about to go, if focus is in it. */
  readonly rescueFocus: (item: NavigationMenuItem) => void
}

export const navigationMenuContextKey: InjectionKey<NavigationMenuContext> =
  Symbol('ghost-navigation-menu')

export const navigationMenuItemKey: InjectionKey<NavigationMenuItem> = Symbol(
  'ghost-navigation-menu-item',
)
