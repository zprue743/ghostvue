import type { Component, ComputedRef, InjectionKey, ShallowRef } from 'vue'

import type { GhostDrawerInternalContext } from './ghost-drawer'
import type { GhostPortalTarget } from './ghost-portal'

/**
 * Named widths at which `GhostNavigationShell` switches to the wide layout.
 * `@ghostvue/themes` repeats them in its media queries, because a stylesheet
 * cannot read a value from JavaScript; a test keeps the two equal.
 */
export const ghostNavigationShellBreakpoints = {
  md: '48rem',
  lg: '64rem',
} as const

/** A named width, or a CSS length in `px`, `rem` or `em` such as `'900px'`. */
export type GhostNavigationShellBreakpoint =
  | keyof typeof ghostNavigationShellBreakpoints
  | `${number}px`
  | `${number}rem`
  | `${number}em`

/** `wide` shows the rail. `narrow` shows the menu button and the drawer. */
export type GhostNavigationShellLayout = 'wide' | 'narrow'

/** Valid `as` targets for {@link GhostNavigationShellTrigger}. */
export type GhostNavigationShellTriggerElement = string | Component

/** Valid `as` targets for {@link GhostNavigationShellContent}. */
export type GhostNavigationShellContentElement = string | Component

/** Built-in text of a {@link GhostNavigationShell} and its parts. */
export interface GhostNavigationShellMessages {
  /**
   * Name of the navigation landmark, and of the dialog that holds it in the
   * narrow layout.
   * @default 'Main navigation'
   */
  label: string
  /**
   * Text of the menu button.
   * @default 'Menu'
   */
  menu: string
  /**
   * Text of the drawer's close button.
   * @default 'Close'
   */
  close: string
}

/** Props for {@link GhostNavigationShell}. */
export interface GhostNavigationShellProps {
  /**
   * Controlled state of the drawer. Omit it and the shell keeps its own state,
   * starting closed.
   * @default undefined
   */
  open?: boolean | undefined
  /**
   * Viewport width from which the layout is wide: `md` (48rem), `lg` (64rem),
   * or a CSS length in `px`, `rem` or `em`.
   * @default 'md'
   */
  breakpoint?: GhostNavigationShellBreakpoint
  /**
   * Closes the drawer when the user follows a link in it, or goes back or
   * forward in history.
   * @default true
   */
  closeOnNavigate?: boolean
  /**
   * Built-in text of the shell's parts. Members you leave out come from the
   * nearest `GhostConfigProvider`, then keep their defaults.
   */
  messages?: Partial<GhostNavigationShellMessages> | undefined
}

/** Props passed to the {@link GhostNavigationShell} default slot. */
export interface GhostNavigationShellSlotProps {
  /** Current layout, or `null` until the shell has mounted. */
  layout: GhostNavigationShellLayout | null
  /** Whether the drawer is shown. Always `false` in the wide layout. */
  open: boolean
  close: () => void
}

/** Props for {@link GhostNavigationShellTrigger}. */
export interface GhostNavigationShellTriggerProps {
  /**
   * Tag name or component rendered for the menu button.
   * @default 'button'
   */
  as?: GhostNavigationShellTriggerElement
  /**
   * Prevents opening the drawer.
   * @default false
   */
  disabled?: boolean
}

/** Props for {@link GhostNavigationShellPanel}. */
export interface GhostNavigationShellPanelProps {
  /**
   * Names the navigation landmark, and the dialog that holds it in the narrow
   * layout. Wins over the shell's `messages.label`.
   */
  label?: string | undefined
  /**
   * Text of the drawer's close button. Wins over the shell's `messages.close`.
   */
  closeLabel?: string | undefined
  /**
   * Where the drawer is teleported. Unused by the rail.
   * When not set, the nearest `GhostConfigProvider` decides, then `'body'`.
   */
  portalTo?: GhostPortalTarget | undefined
}

/** Props passed to the {@link GhostNavigationShellPanel} default slot. */
export interface GhostNavigationShellPanelSlotProps {
  /** Which form this content is in: the rail (`wide`) or the drawer (`narrow`). */
  layout: GhostNavigationShellLayout
  close: () => void
}

/** Props for {@link GhostNavigationShellContent}. */
export interface GhostNavigationShellContentProps {
  /**
   * Tag name or component rendered for the page beside the rail.
   * @default 'div'
   */
  as?: GhostNavigationShellContentElement
}

/** Methods and state exposed by a template ref to {@link GhostNavigationShell}. */
export interface GhostNavigationShellExposed {
  /** The part's element, or `null` while it is not rendered. */
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Methods and state exposed by a template ref to {@link GhostNavigationShellTrigger}. */
export interface GhostNavigationShellTriggerExposed {
  /** The part's element, or `null` while it is not rendered. */
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Methods and state exposed by a template ref to {@link GhostNavigationShellPanel}. */
export interface GhostNavigationShellPanelExposed {
  /** The part's element, or `null` while it is not rendered. */
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Methods and state exposed by a template ref to {@link GhostNavigationShellContent}. */
export interface GhostNavigationShellContentExposed {
  /** The part's element, or `null` while it is not rendered. */
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

/** Internal state the shell shares with its parts. */
export interface NavigationShellContext {
  readonly layout: Readonly<ShallowRef<GhostNavigationShellLayout | null>>
  readonly closeOnNavigate: ComputedRef<boolean>
  /**
   * Drawer parts context. The panel provides it under the drawer's own key, so
   * only drawer parts inside the panel bind to it.
   */
  readonly drawer: GhostDrawerInternalContext
  readonly panelElement: ShallowRef<HTMLElement | null>
  readonly messages: ComputedRef<
    Partial<GhostNavigationShellMessages> | undefined
  >
}

export const navigationShellContextKey: InjectionKey<NavigationShellContext> =
  Symbol('ghost-navigation-shell')

const LENGTH_PATTERN = /^(?:\d+|\d*\.\d+)(?:px|rem|em)$/

export interface ResolvedNavigationShellBreakpoint {
  readonly name: 'md' | 'lg' | 'custom'
  readonly length: string
}

/** Resolves a `breakpoint` prop, or returns `null` when it is not valid. */
export function resolveNavigationShellBreakpoint(
  breakpoint: string,
): ResolvedNavigationShellBreakpoint | null {
  if (breakpoint === 'md' || breakpoint === 'lg') {
    return {
      name: breakpoint,
      length: ghostNavigationShellBreakpoints[breakpoint],
    }
  }
  return LENGTH_PATTERN.test(breakpoint)
    ? { name: 'custom', length: breakpoint }
    : null
}

/**
 * Whether a click that bubbled to `event.currentTarget` follows a link that
 * navigates this page. `defaultPrevented` is ignored on purpose: router links
 * prevent the default action to navigate themselves.
 */
export function isNavigationClick(event: MouseEvent): boolean {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return false
  }
  const link = event.target.closest('a[href], area[href]')
  if (!link || link.hasAttribute('download')) {
    return false
  }
  const target = link.getAttribute('target')?.toLowerCase() ?? ''
  return target === '' || target === '_self'
}
