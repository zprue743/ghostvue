import { nextTick, onBeforeUnmount, watch } from 'vue'

import type { NavigationMenuItem } from './ghost-navigation-menu'
import { createPointerTravel } from './pointer-travel'

export interface NavigationMenuHoverOptions {
  isEnabled: () => boolean
  openDelay: () => number
  closeDelay: () => number
  openItem: () => NavigationMenuItem | undefined
  open: (item: NavigationMenuItem) => void
  close: () => void
}

export interface NavigationMenuHover {
  triggerMove: (item: NavigationMenuItem, event: PointerEvent) => void
  triggerLeave: (item: NavigationMenuItem, event: PointerEvent) => void
  panelEnter: (event: PointerEvent) => void
  panelLeave: (event: PointerEvent) => void
  /** Whether `item` is open only because the pointer rested on its trigger. */
  isOpenedBy: (item: NavigationMenuItem) => boolean
  /** From now on the pointer does not close the open panel. */
  settle: () => void
  /** Starts to follow the pointer. For as long as a panel is open. */
  listen: () => () => void
}

function isMouse(event: PointerEvent): boolean {
  return event.pointerType === 'mouse'
}

/**
 * Whether the pointer itself moved. When content moves under a still pointer,
 * browsers send events too.
 */
function hasMoved(event: PointerEvent): boolean {
  return event.movementX !== 0 || event.movementY !== 0
}

/** Opens and closes the panels of a navigation menu for a mouse. */
export function useNavigationMenuHover(
  options: NavigationMenuHoverOptions,
): NavigationMenuHover {
  const travel = createPointerTravel()
  let openTimer: ReturnType<typeof setTimeout> | undefined
  let closeTimer: ReturnType<typeof setTimeout> | undefined
  /** The item that hovering opened, until a click keeps it. */
  let opened: NavigationMenuItem | undefined
  /** The trigger under the pointer. */
  let hovered: NavigationMenuItem | undefined
  /** Its panel closed while the pointer was on it, so it must leave first. */
  let blocked: NavigationMenuItem | undefined

  function clearOpen(): void {
    clearTimeout(openTimer)
    openTimer = undefined
  }

  function clearClose(): void {
    clearTimeout(closeTimer)
    closeTimer = undefined
  }

  function hasFocusInPanel(): boolean {
    const panel = options.openItem()?.panel.value
    return panel?.contains(document.activeElement) ?? false
  }

  function isOpenedBy(item: NavigationMenuItem): boolean {
    return opened === item && options.openItem() === item
  }

  function isTowardPanel(): boolean {
    const panel = options.openItem()?.panel.value
    return panel ? travel.isToward(panel.getBoundingClientRect()) : false
  }

  function scheduleOpen(item: NavigationMenuItem): void {
    clearOpen()
    openTimer = setTimeout(() => {
      openTimer = undefined
      if (
        !options.isEnabled() ||
        item.isDisabled.value ||
        options.openItem() === item ||
        hasFocusInPanel()
      ) {
        return
      }
      clearClose()
      opened = item
      options.open(item)
      void nextTick(() => {
        // An app that controls the menu did not take the value.
        if (options.openItem() !== item && opened === item) opened = undefined
      })
    }, options.openDelay())
  }

  function scheduleClose(): void {
    clearClose()
    const item = options.openItem()
    if (!item || !isOpenedBy(item)) return
    closeTimer = setTimeout(() => {
      closeTimer = undefined
      if (isOpenedBy(item) && !hasFocusInPanel()) options.close()
    }, options.closeDelay())
  }

  function handlePointermove(event: PointerEvent): void {
    if (!isMouse(event)) return
    travel.add(event)
    // On its way to the panel, also across other triggers.
    if (closeTimer !== undefined && isTowardPanel()) scheduleClose()
  }

  watch(
    options.openItem,
    (item, previous) => {
      if (opened !== item) opened = undefined
      if (previous && previous === hovered) blocked = previous
    },
    { flush: 'sync' },
  )

  onBeforeUnmount(() => {
    clearOpen()
    clearClose()
  })

  return {
    triggerMove(item, event) {
      if (!isMouse(event) || !options.isEnabled() || event.buttons !== 0) return
      if (!hasMoved(event)) return
      hovered = item
      if (options.openItem() === item) {
        clearClose()
        return
      }
      if (blocked === item || item.isDisabled.value) return
      travel.add(event)
      if (openTimer === undefined || isTowardPanel()) scheduleOpen(item)
    },
    triggerLeave(item, event) {
      if (!isMouse(event)) return
      clearOpen()
      if (hovered === item) hovered = undefined
      if (blocked === item) blocked = undefined
      if (options.openItem() === item) scheduleClose()
    },
    panelEnter(event) {
      if (isMouse(event)) clearClose()
    },
    panelLeave(event) {
      if (isMouse(event)) scheduleClose()
    },
    isOpenedBy,
    settle() {
      clearOpen()
      clearClose()
      opened = undefined
    },
    listen() {
      travel.clear()
      // Capture, so that the direction is known when a trigger asks for it.
      const settings = { capture: true, passive: true }
      document.addEventListener('pointermove', handlePointermove, settings)
      return () => {
        document.removeEventListener('pointermove', handlePointermove, settings)
        clearClose()
      }
    },
  }
}
