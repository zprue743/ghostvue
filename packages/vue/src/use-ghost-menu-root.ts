import { nextTick, provide, shallowRef, watch, type Ref } from 'vue'

import { isFocusable } from './get-tabbable-elements'
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor'
import { useBranchDismissableLayer } from './use-dismissable-layer'
import { resolveTextDirection } from './text-direction'
import {
  branchHasFocus,
  branchSurfaces,
  eventMenuLevel,
  menuLevelKey,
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
      // A direction written on the surface, by a config provider or the
      // consumer, is the one the reader sees. Without it a teleported surface
      // follows its trigger.
      direction: () => {
        const own = surface.value?.dir
        return own === 'ltr' || own === 'rtl'
          ? own
          : resolveTextDirection(host.triggerElement.value ?? surface.value)
      },
      adjacent:
        openAdjacent &&
        ((key) => {
          const trigger = host.triggerElement.value
          if (trigger) {
            shouldRestoreFocus.value = false
            openAdjacent(trigger, key)
            // Moving to another menu focuses its trigger at once. Focus still in
            // this branch means there was no other menu, so this one restores
            // normally later. `isOpen` cannot tell: a controlled menu still
            // reads open until its owner updates.
            if (branchHasFocus(level)) shouldRestoreFocus.value = true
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
    if (trigger) {
      // A portaled surface may be last in the document regardless of its host,
      // so Tab order is measured from the trigger without the menu surfaces.
      const next = getTriggerTabNeighbor(
        trigger,
        event.shiftKey,
        branchSurfaces(level),
      )
      if (next) {
        event.preventDefault()
        // No `preventScroll`: the browser's own Tab reveals the stop it moves
        // to, and preventing the event cancels that.
        next.focus()
      } else {
        trigger.focus({ preventScroll: true })
      }
    }
    host.close()
  }

  function closeOnSelection(): void {
    const focused = surface.value?.ownerDocument.activeElement
    if (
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

  function restoreFocus(): void {
    if (host.restoreFocus) host.restoreFocus()
    else host.triggerElement.value?.focus({ preventScroll: true })
  }

  /**
   * Pressing a non-focusable target moves focus to `<body>` on `mousedown`,
   * after the dismissal already restored it. Touch dispatches `mousedown` only
   * when the tap ends, so wait for the event rather than a fixed delay.
   */
  function restoreAfterPress(event: Event): void {
    const target = event.target
    if (!(target instanceof Node)) return
    const owner = target.ownerDocument
    if (!owner) return
    const press = new AbortController()
    const options = { capture: true, signal: press.signal }
    const cancel = () => {
      press.abort()
    }
    owner.addEventListener(
      'mousedown',
      () => {
        cancel()
        setTimeout(() => {
          const lost =
            owner.activeElement === null || owner.activeElement === owner.body
          if (!host.isOpen.value && lost) restoreFocus()
        }, 0)
      },
      options,
    )
    owner.addEventListener('pointercancel', cancel, options)
    // A press that never produced a mousedown must not affect the next one.
    setTimeout(() => {
      if (!press.signal.aborted)
        owner.addEventListener('pointerdown', cancel, options)
    }, 0)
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
      if (restore && reason === 'outside-pointer') restoreAfterPress(event)
      void nextTick(() => {
        if (host.isOpen.value) shouldRestoreFocus.value = true
        else if (restore) restoreFocus()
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
