import { nextTick, provide, shallowRef, watch, type Ref } from 'vue'

import { getTabbableElements, isFocusable } from './get-tabbable-elements'
import { useBranchDismissableLayer } from './use-dismissable-layer'
import {
  branchSurfaces,
  eventMenuLevel,
  menuLevelKey,
  readMenuDirection,
  useGhostMenuLevel,
  type MenuLevel,
} from './use-ghost-menu-branch'
import { useGhostMenuLevelCollection } from './use-ghost-menu-collection'

interface MenuHost {
  isOpen: Readonly<Ref<boolean>>
  /** Where focus returns on close and where Tab order is measured from. */
  triggerElement: Readonly<Ref<HTMLElement | null>>
  close: () => void
  /**
   * Element exempt from outside-pointer dismissal. Defaults to
   * `triggerElement`; a context menu wrapping a composite passes `null` so a
   * pointer down on another row closes the menu.
   */
  dismissIgnore?: () => HTMLElement | null
  /**
   * Restores focus after an Escape or outside-pointer dismissal. Defaults to
   * focusing `triggerElement`; a context menu wrapping a composite validates
   * its restore target first.
   */
  restoreFocus?: () => void
}

/** One dismissal layer owns the root and all its inline or portaled children. */
export function useGhostMenuRoot(
  host: MenuHost,
  surface: Readonly<Ref<HTMLElement | null>>,
  openAdjacent?: (
    trigger: HTMLElement,
    key: 'ArrowLeft' | 'ArrowRight',
  ) => void,
) {
  const shouldRestoreFocus = shallowRef(true)
  const active = shallowRef<MenuLevel | null>(null)
  const level: MenuLevel = useGhostMenuLevel(
    null,
    {
      active,
      tab: closeOnTab,
      select: closeOnSelection,
      direction: () =>
        readMenuDirection(host.triggerElement.value ?? surface.value),
      adjacent:
        openAdjacent &&
        ((key) => {
          const trigger = host.triggerElement.value
          if (trigger) {
            shouldRestoreFocus.value = false
            openAdjacent(trigger, key)
          }
        }),
    },
    () => surface.value,
    () => host.isOpen.value,
  )
  provide(menuLevelKey, level)

  watch(
    host.isOpen,
    (open) => {
      if (open) shouldRestoreFocus.value = true
      else active.value = null
    },
    { flush: 'sync' },
  )

  function closeOnTab(event: KeyboardEvent): void {
    shouldRestoreFocus.value = false
    const trigger = host.triggerElement.value
    if (trigger && (level.hasChildren() || openAdjacent)) {
      // A portaled surface may be last in the document regardless of its host.
      const surfaces = branchSurfaces(level)
      const stops = getTabbableElements(trigger.ownerDocument).filter(
        (stop) => !surfaces.some((menu) => menu.contains(stop)),
      )
      const index = stops.indexOf(trigger)
      const next =
        index >= 0 ? stops[index + (event.shiftKey ? -1 : 1)] : undefined
      if (next) {
        event.preventDefault()
        next.focus({ preventScroll: true })
      } else {
        trigger.focus({ preventScroll: true })
      }
    }
    host.close()
  }

  function closeOnSelection(): void {
    const focused = surface.value?.ownerDocument.activeElement
    if (
      level.hasChildren() &&
      focused instanceof HTMLElement &&
      focused !== focused.ownerDocument.body &&
      isFocusable(focused) &&
      !branchSurfaces(level).some((menu) => menu.contains(focused))
    ) {
      // A selected action may have already focused another live control.
      shouldRestoreFocus.value = false
    }
    host.close()
  }

  useBranchDismissableLayer(surface, {
    ignore: () =>
      host.dismissIgnore ? host.dismissIgnore() : host.triggerElement.value,
    branches: () => branchSurfaces(level).slice(1),
    onPointerInside: (event) =>
      eventMenuLevel(level, event)?.dismissOutsideChild(event),
    onDismiss(reason, event) {
      if (reason === 'escape') {
        const parent = eventMenuLevel(level, event)?.parent
        if (parent) {
          event.preventDefault()
          parent.activeChild()?.requestClose(true)
          return
        }
      }
      const restore =
        reason !== 'outside-pointer' || !hasFocusableAncestor(event.target)
      shouldRestoreFocus.value = restore
      host.close()
      void nextTick(() => {
        if (host.isOpen.value) shouldRestoreFocus.value = true
        else if (restore) {
          if (host.restoreFocus) host.restoreFocus()
          else host.triggerElement.value?.focus({ preventScroll: true })
        }
      })
    },
  })

  useGhostMenuLevelCollection(surface, {
    active: () => active.value === null || active.value === level,
    onFocusIn: () => {
      active.value = level
    },
    onNavigate: level.dismissOnNavigate,
    onTab: closeOnTab,
  })
  return { level, shouldRestoreFocus }
}

function hasFocusableAncestor(target: EventTarget | null): boolean {
  let element =
    target instanceof Node
      ? target instanceof Element
        ? target
        : target.parentElement
      : null
  while (
    element &&
    element !== element.ownerDocument.body &&
    element !== element.ownerDocument.documentElement
  ) {
    if (element instanceof HTMLElement && isFocusable(element)) return true
    element = element.parentElement
  }
  return false
}
