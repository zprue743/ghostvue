import {
  computed,
  nextTick,
  shallowReactive,
  shallowRef,
  watch,
  type InjectionKey,
} from 'vue'

import { sortByDocumentOrder } from './sort-by-document-order'

interface SubmenuBranch {
  readonly id: symbol
  readonly level: MenuLevel
  readonly trigger: () => HTMLElement | null
  readonly requested: () => boolean
  readonly disabled: () => boolean
  requestOpen: (focus: boolean) => void
  requestClose: (restore?: boolean) => void
  cancelHover: () => void
  cancelPending: () => void
}

interface MenuRoot {
  readonly active: ReturnType<typeof shallowRef<MenuLevel | null>>
  readonly tab: (event: KeyboardEvent) => void
  readonly select: () => void
  readonly direction: () => 'ltr' | 'rtl'
  /** Only a Menubar can advance from a leaf to another top-level menu. */
  readonly adjacent?: ((key: 'ArrowLeft' | 'ArrowRight') => void) | undefined
}

export interface MenuLevel {
  readonly parent: MenuLevel | null
  readonly root: MenuRoot
  readonly surface: () => HTMLElement | null
  readonly visible: () => boolean
  readonly activeChild: () => SubmenuBranch | undefined
  readonly hasChildren: () => boolean
  register: (child: SubmenuBranch) => () => void
  open: (child: SubmenuBranch, focus: boolean) => void
  openFromModel: (child: SubmenuBranch) => void
  cancelChildRequests: () => void
  dismissOutsideChild: (event: PointerEvent) => void
  dismissOnNavigate: (target: HTMLElement) => void
}

export const menuLevelKey: InjectionKey<MenuLevel> = Symbol('ghost-menu-level')

export const submenuKey: InjectionKey<{
  readonly branch: SubmenuBranch
  readonly triggerId: () => string
  readonly contentId: () => string
  readonly setTrigger: (element: HTMLElement | null) => void
  readonly setSurface: (element: HTMLElement | null) => void
  readonly setDisabled: (disabled: boolean) => void
  readonly focusOnEntry: (
    surface: HTMLElement,
    focus: (surface: HTMLElement) => void,
  ) => void
  readonly close: (restore: boolean) => void
  readonly hoverIn: (event: PointerEvent) => void
  readonly hoverOut: (event: PointerEvent) => void
  readonly keepHoveredBranch: () => void
}> = Symbol('ghost-submenu')

function isInEvent(event: Event, element: HTMLElement | null): boolean {
  if (!element) return false
  const path = event.composedPath()
  return path.length > 0
    ? path.includes(element)
    : event.target instanceof Node && element.contains(event.target)
}

export function useGhostMenuLevel(
  parent: MenuLevel | null,
  root: MenuRoot,
  surface: MenuLevel['surface'],
  visible: MenuLevel['visible'],
): MenuLevel {
  const children = shallowReactive<SubmenuBranch[]>([])
  const preferred = shallowRef<SubmenuBranch>()
  const activeChild = computed(() => {
    if (!visible()) return
    const eligible = (child: SubmenuBranch) =>
      child.requested() && !child.disabled()
    if (preferred.value && eligible(preferred.value)) return preferred.value
    return sortByDocumentOrder(children.filter(eligible), (child) =>
      child.trigger(),
    )[0]
  })
  let request = 0

  watch(
    visible,
    (open) => {
      if (open) return
      request += 1
      preferred.value = undefined
      // A committed ancestor close resets models before its slot unmounts.
      for (const child of children) child.requestClose()
    },
    { flush: 'sync' },
  )

  // Once rendered, keep the incumbent while a sibling model requests entry.
  // Before mount, the first requested child in item order wins.
  watch(
    activeChild,
    (child) => {
      if (
        child &&
        (!preferred.value?.requested() || preferred.value.disabled())
      ) {
        preferred.value = child
      }
    },
    { flush: 'post' },
  )

  function openChild(
    child: SubmenuBranch,
    focus: boolean,
    hover: boolean,
  ): void {
    if (!visible() || child.disabled()) return
    const current = activeChild.value
    if (
      hover &&
      current &&
      current !== child &&
      branchHasFocus(current.level)
    ) {
      return
    }
    const sequence = ++request
    for (const sibling of children) {
      if (sibling !== child) sibling.cancelPending()
    }
    if (!current || current === child) {
      preferred.value = child
      child.requestOpen(focus)
      return
    }
    current.requestClose()
    void nextTick(() => {
      // A controlled sibling can reject the close; never reveal two children.
      if (sequence !== request || !visible() || activeChild.value === current) {
        return
      }
      preferred.value = child
      child.requestOpen(focus)
    })
  }

  function cancelChildRequests(): void {
    request += 1
    for (const child of children) child.cancelPending()
  }

  const level: MenuLevel = {
    parent,
    root,
    surface,
    visible,
    activeChild: () => activeChild.value,
    hasChildren: () => children.length > 0,
    register(child) {
      children.push(child)
      return () => {
        if (preferred.value === child) preferred.value = undefined
        const index = children.indexOf(child)
        if (index >= 0) children.splice(index, 1)
      }
    },
    open(child, focus) {
      openChild(child, focus, !focus)
    },
    openFromModel(child) {
      openChild(child, false, false)
    },
    cancelChildRequests,
    dismissOnNavigate(target) {
      // A closed submenu can still be waiting to open on hover.
      cancelChildRequests()
      const child = activeChild.value
      if (child && child.trigger() !== target) {
        child.requestClose()
      }
    },
    dismissOutsideChild(event) {
      const child = activeChild.value
      // A sibling trigger's activation owns the switch, including a single
      // close request when the current child is controlled.
      if (
        !child ||
        children.some((branch) => isInEvent(event, branch.trigger()))
      )
        return
      cancelChildRequests()
      child.requestClose()
    },
  }
  return level
}

export function branchHasFocus(level: MenuLevel): boolean {
  const focus = level.surface()?.ownerDocument.activeElement
  if (!focus) return false
  return branchSurfaces(level).some((surface) => surface.contains(focus))
}

export function branchSurfaces(level: MenuLevel): HTMLElement[] {
  const surface = level.surface()
  const child = level.activeChild()
  return [
    ...(surface ? [surface] : []),
    ...(child ? branchSurfaces(child.level) : []),
  ]
}

export function eventMenuLevel(
  level: MenuLevel,
  event: Event,
): MenuLevel | null {
  const child = level.activeChild()
  const descendant = child ? eventMenuLevel(child.level, event) : null
  if (descendant) return descendant
  return isInEvent(event, level.surface()) ? level : null
}

export function readMenuDirection(element: HTMLElement | null): 'ltr' | 'rtl' {
  return element && getComputedStyle(element).direction === 'rtl'
    ? 'rtl'
    : 'ltr'
}
