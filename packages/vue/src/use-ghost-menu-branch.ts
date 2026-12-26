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
  /** Clears the hover timer and drops this branch from pointer travel. */
  cancelHover: () => void
  cancelPending: () => void
  /** Starts the hover-open delay; pointer travel replays a held entry. */
  openSoon: () => void
  /** Starts the grace delay before a hovered-away child closes. */
  closeSoon: () => void
  /** Clears the hover timer but keeps this branch's part in pointer travel. */
  stopTimer: () => void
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
  /** The surface scrolls, so it cuts off a child rendered inside it. */
  readonly clips: ReturnType<typeof shallowRef<boolean>>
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
  readonly hoverOut: (event: PointerEvent, from: TravelStart) => void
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
    clips: shallowRef(false),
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

/** Which surface the pointer left: the open child's trigger or the child. */
export type TravelStart = 'trigger' | 'surface'

/**
 * Pointer travel toward an open child (submenu spec, "Pointer travel"). One
 * mouse means at most one journey per menu tree, so it is keyed by the root.
 */
interface PointerTravel {
  /** The submenu whose open child, or whose trigger, the pointer heads for. */
  readonly owner: SubmenuBranch
  /** An ancestor the pointer left on the way. It closes only off the way. */
  readonly hold: (branch: SubmenuBranch) => void
  /** A trigger under the pointer. It opens only off the way. */
  readonly enter: (branch: SubmenuBranch) => void
  /**
   * Drops a branch that was hovered away, closed or unmounted. Dropping the
   * owner ends the journey and cancels a crossed trigger's pending open.
   */
  readonly forget: (branch: SubmenuBranch) => void
  readonly held: () => Iterable<SubmenuBranch>
  /** Removes the listeners and leaves every delay as it is. */
  readonly stop: () => void
}

interface Point {
  readonly x: number
  readonly y: number
}

/**
 * A pointer that has not come closer to the facing edge for this long has
 * stopped, and whatever is under it counts as entered.
 */
const TRAVEL_SETTLE_MS = 300
/** Subpixel rounding where a child touches its trigger. */
const SIDE_TOLERANCE_PX = 1

const travels = new WeakMap<MenuRoot, PointerTravel>()

export function pointerTravel(root: MenuRoot): PointerTravel | undefined {
  return travels.get(root)
}

/** The branch's trigger lies inside `ancestor`'s child, at any depth. */
export function containsBranch(
  ancestor: SubmenuBranch,
  branch: SubmenuBranch,
): boolean {
  for (let level = branch.level.parent; level; level = level.parent) {
    if (level === ancestor.level) return true
  }
  return false
}

/**
 * The edge of the destination that faces the other surface, measured now so a
 * flipped, shifted, scrolled or right-to-left child needs no rule of its own.
 * Null when the child overlaps its trigger and there is no edge to aim for.
 */
function facingEdge(
  owner: SubmenuBranch,
  from: TravelStart,
): readonly [Point, Point] | null {
  const surface = owner.level.surface()
  const triggerElement = owner.trigger()
  // An unplaced child still sits at its initial coordinates.
  if (!surface?.hasAttribute('data-placement') || !triggerElement) return null
  const trigger = triggerElement.getBoundingClientRect()
  const child = surface.getBoundingClientRect()
  const target = from === 'trigger' ? child : trigger
  let x: number
  if (child.left >= trigger.right - SIDE_TOLERANCE_PX) {
    x = from === 'trigger' ? child.left : trigger.right
  } else if (child.right <= trigger.left + SIDE_TOLERANCE_PX) {
    x = from === 'trigger' ? child.right : trigger.left
  } else {
    return null
  }
  return [
    { x, y: target.top },
    { x, y: target.bottom },
  ]
}

/** Inclusive point-in-triangle test by the sign of each edge's cross product. */
function inTriangle(point: Point, a: Point, b: Point, c: Point): boolean {
  const side = (p: Point, q: Point) =>
    (point.x - q.x) * (p.y - q.y) - (p.x - q.x) * (point.y - q.y)
  const ab = side(a, b)
  const bc = side(b, c)
  const ca = side(c, a)
  const negative = ab < 0 || bc < 0 || ca < 0
  const positive = ab > 0 || bc > 0 || ca > 0
  return !(negative && positive)
}

/**
 * Starts a journey when the pointer leaves `owner`'s trigger toward its open
 * child, or leaves the child toward the trigger. Returns false when there is
 * no room, so the caller falls back to the plain grace delay.
 *
 * While the pointer stays inside the triangle between where it left and the
 * destination's facing edge, and comes closer to that edge at least every
 * {@link TRAVEL_SETTLE_MS}, nothing opens or closes: the owner's close delay,
 * ancestors it left and triggers it crosses all wait. Off the way, those
 * replay the ordinary delays, and coming back on the way drops them again.
 *
 * Listeners exist only for the journey. It ends on arrival (the owner's
 * hover is cancelled), when the owner closes or unmounts, or on any key or
 * press, which also cancels every delay the journey started or held, so an
 * explicit action is never undone later by the pointer.
 */
export function startPointerTravel(
  owner: SubmenuBranch,
  from: TravelStart,
  event: PointerEvent,
): boolean {
  const root = owner.level.root
  const edge = facingEdge(owner, from)
  const ownerDocument = owner.trigger()?.ownerDocument
  if (!edge || !ownerDocument) return false
  const apex = { x: event.clientX, y: event.clientY }
  const ahead = Math.sign(edge[0].x - apex.x)
  if (ahead === 0) return false

  const held = new Set<SubmenuBranch>()
  const previous = travels.get(root)
  if (previous) {
    // Leave events run from the innermost element out. If an ancestor's
    // surface reported first, it is held instead of competing with this one.
    if (containsBranch(previous.owner, owner)) {
      held.add(previous.owner)
      for (const ancestor of previous.held()) held.add(ancestor)
    }
    previous.stop()
  }
  let entered: SubmenuBranch | undefined
  let distance = ahead * (edge[0].x - apex.x)
  let heading = true
  let settle: ReturnType<typeof setTimeout> | undefined

  function restartSettle(): void {
    clearTimeout(settle)
    settle = setTimeout(stray, TRAVEL_SETTLE_MS)
  }

  function stray(): void {
    if (!heading) return
    heading = false
    clearTimeout(settle)
    owner.closeSoon()
    for (const ancestor of held) ancestor.closeSoon()
    entered?.openSoon()
  }

  function resume(): void {
    heading = true
    owner.stopTimer()
    for (const ancestor of held) ancestor.stopTimer()
    entered?.stopTimer()
  }

  function move(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return
    const current = facingEdge(owner, from)
    const point = { x: event.clientX, y: event.clientY }
    if (!current) {
      stray()
      return
    }
    const next = ahead * (current[0].x - point.x)
    const closer = next < distance
    distance = next
    if (!inTriangle(point, apex, current[0], current[1])) {
      stray()
    } else if (closer) {
      if (!heading) resume()
      restartSettle()
    }
  }

  function end(explicit: boolean): void {
    clearTimeout(settle)
    ownerDocument?.removeEventListener('pointermove', move, true)
    ownerDocument?.removeEventListener('pointerdown', interrupt, true)
    ownerDocument?.removeEventListener('keydown', interrupt, true)
    if (travels.get(root) === travel) travels.delete(root)
    if (!explicit) return
    owner.stopTimer()
    for (const ancestor of held) ancestor.stopTimer()
    entered?.stopTimer()
  }

  function interrupt(): void {
    end(true)
  }

  const travel: PointerTravel = {
    owner,
    hold(branch) {
      held.add(branch)
      if (!heading) branch.closeSoon()
    },
    enter(branch) {
      entered = branch
      if (!heading) branch.openSoon()
    },
    forget(branch) {
      if (branch === owner) {
        // The owner closed, was disabled or unmounted on its own account, so a
        // crossed trigger must not open later because of this journey. When
        // that trigger's own delay switched the menu, its timer already ran.
        entered?.stopTimer()
        end(false)
        return
      }
      held.delete(branch)
      if (entered === branch) entered = undefined
    },
    held: () => held,
    stop: () => {
      end(false)
    },
  }

  travels.set(root, travel)
  ownerDocument.addEventListener('pointermove', move, {
    capture: true,
    passive: true,
  })
  ownerDocument.addEventListener('pointerdown', interrupt, true)
  ownerDocument.addEventListener('keydown', interrupt, true)
  restartSettle()
  return true
}
