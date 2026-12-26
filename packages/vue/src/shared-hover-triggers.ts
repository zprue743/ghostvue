import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

import { logGhostCode } from './dev-codes'

/** One `GhostHoverCardTrigger` or `GhostTooltipTrigger` with a `triggerValue`. */
export interface GhostSharedTrigger {
  /** DOM id the surface is named by while this trigger is active. */
  readonly id: ComputedRef<string>
  /** Host element the surface is anchored to while this trigger is active. */
  readonly element: ComputedRef<HTMLElement | null>
  /** Current `triggerValue`. */
  readonly value: () => string | undefined
}

/**
 * The part of a root's context that triggers with a `triggerValue` report to.
 * Unlike the root's older `notify` functions, every call names its trigger.
 */
export interface GhostSharedTriggers {
  /**
   * The trigger the surface belongs to, also while it is closing. Before any
   * trigger opened it, the first registered one.
   */
  readonly activeTrigger: ComputedRef<GhostSharedTrigger | null>
  /** The active trigger is gone, so the surface closes without exit motion. */
  readonly skipExit: Readonly<Ref<boolean>>
  /** The root is `disabled`, so pointer and focus open nothing. */
  isDisabled: () => boolean
  /** Hosts of every registered trigger. Pressing one is not an outside press. */
  elements: () => HTMLElement[]
  register: (trigger: GhostSharedTrigger) => void
  unregister: (trigger: GhostSharedTrigger) => void
  /** Drops the trigger's hover and focus, as when it becomes disabled. */
  release: (trigger: GhostSharedTrigger) => void
  pointerEnter: (trigger: GhostSharedTrigger) => void
  pointerLeave: (trigger: GhostSharedTrigger) => void
  focusIn: (
    trigger: GhostSharedTrigger,
    relatedTarget: EventTarget | null,
  ) => void
  focusOut: (
    trigger: GhostSharedTrigger,
    relatedTarget: EventTarget | null,
  ) => void
}

interface UseSharedHoverTriggersOptions {
  /** Public name of the root, for the GHOST160 warning. */
  component: string
  defaultTriggerId: ComputedRef<string>
  isOpen: Readonly<Ref<boolean>>
  open: () => void
  close: () => void
  openDelay: (viaPointer: boolean) => number
  closeDelay: () => number
  /**
   * The pointer moves an open surface at once instead of after `closeDelay`.
   * For tooltips, which hold nothing to reach or focus.
   */
  movesAtOnce?: boolean
  isDisabled: () => boolean
  contentElement?: () => HTMLElement | null
}

interface UseSharedHoverTriggersReturn {
  context: GhostSharedTriggers
  /** `triggerValue` of the active trigger while the surface is open. */
  activeValue: ComputedRef<string | undefined>
  /**
   * The one trigger the rest of the root's context describes: the active one,
   * or the plain trigger that reports through the setters below.
   */
  anchor: {
    triggerRegistered: Ref<boolean>
    triggerElement: Ref<HTMLElement | null>
    triggerId: ComputedRef<string>
    setTriggerElement: (element: HTMLElement | null) => void
    setTriggerId: (id: string | null) => void
    setTriggerRegistered: (registered: boolean) => void
  }
  hasTriggers: () => boolean
  hide: () => void
  cancelClose: () => void
  contentPointerEnter: () => void
  contentPointerLeave: () => void
  contentFocusIn: () => void
  contentFocusOut: (relatedTarget: EventTarget | null) => void
}

function containsTarget(
  element: HTMLElement | null | undefined,
  target: EventTarget | null,
): boolean {
  return target instanceof Node && element?.contains(target) === true
}

function hasVisibleFocus(trigger: GhostSharedTrigger): boolean {
  const element = trigger.element.value
  return (
    element !== null &&
    (element.matches(':focus-visible') ||
      element.querySelector(':focus-visible') !== null)
  )
}

/**
 * Which of a root's triggers the one hover card or tooltip belongs to, and when
 * it opens, moves and closes. Implements "Which trigger is active" in
 * docs/components/hover-card-spec.md (`#shared-card-active`); the tooltip's
 * differences are in tooltip-spec.md (`#shared-tooltip-differences`).
 *
 * Only triggers with a `triggerValue` take part. A root with a single trigger
 * and no `triggerValue` keeps its own, older open and close logic.
 */
export function useSharedHoverTriggers(
  options: UseSharedHoverTriggersOptions,
): UseSharedHoverTriggersReturn {
  const { isOpen } = options

  // Registration order. Not reactive: only the first entry is ever rendered.
  const triggers: GhostSharedTrigger[] = []
  const firstTrigger = shallowRef<GhostSharedTrigger | null>(null)
  const assignedTrigger = shallowRef<GhostSharedTrigger | null>(null)
  const activeTrigger = computed(
    () => assignedTrigger.value ?? firstTrigger.value,
  )
  const skipExit = shallowRef(false)

  const plainRegistered = shallowRef(false)
  const plainElement = shallowRef<HTMLElement | null>(null)
  const plainId = shallowRef<string | null>(null)
  let plainCount = 0
  let hasWarned = false

  // Counted after the flush, so a `v-if` that swaps one trigger for another
  // does not warn: the old one unregisters in the same flush.
  function checkTriggerValues(): void {
    if (process.env.NODE_ENV === 'production' || hasWarned) return
    if (plainCount + triggers.length < 2) return
    void nextTick(() => {
      if (
        !hasWarned &&
        !isDisposed &&
        plainCount > 0 &&
        plainCount + triggers.length > 1
      ) {
        hasWarned = true
        logGhostCode('GHOST160', { component: options.component })
      }
    })
  }

  let openTimer: ReturnType<typeof setTimeout> | null = null
  let closeTimer: ReturnType<typeof setTimeout> | null = null
  let isDisposed = false

  let pointerTrigger: GhostSharedTrigger | null = null
  let focusTrigger: GhostSharedTrigger | null = null
  /** Whether the pointer entered its trigger after focus entered its own. */
  let isPointerLatest = false
  let isPointerInContent = false
  let isFocusInContent = false
  /**
   * Focused while the open card belongs to another trigger, and waiting for its
   * own `openDelay` because focus came out of the card.
   */
  let waitingTrigger: GhostSharedTrigger | null = null
  /** Under the pointer, but not yet counted as entered. */
  let candidate: { trigger: GhostSharedTrigger; stop: () => void } | null = null

  function clearOpenTimer(): void {
    if (openTimer !== null) {
      clearTimeout(openTimer)
      openTimer = null
    }
  }

  function clearCloseTimer(): void {
    if (closeTimer !== null) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }

  function clearCandidate(): void {
    candidate?.stop()
    candidate = null
  }

  function heldTrigger(): GhostSharedTrigger | null {
    return isPointerLatest
      ? (pointerTrigger ?? focusTrigger)
      : (focusTrigger ?? pointerTrigger)
  }

  function requestClose(withoutExit = false): void {
    skipExit.value = withoutExit
    options.close()
  }

  function startOpenTimer(viaPointer: boolean): void {
    clearOpenTimer()
    if (!isOpen.value && options.isDisabled()) return
    openTimer = setTimeout(() => {
      openTimer = null
      const waited = waitingTrigger
      waitingTrigger = null
      const trigger = heldTrigger()
      if (!isOpen.value) {
        if (trigger && !options.isDisabled()) {
          options.open()
        }
      } else if (waited && trigger === waited) {
        moveTo(waited)
      }
    }, options.openDelay(viaPointer))
  }

  function moveTo(trigger: GhostSharedTrigger): void {
    clearOpenTimer()
    clearCloseTimer()
    waitingTrigger = null
    skipExit.value = false
    assignedTrigger.value = trigger
    adoptCandidate()
  }

  /** The pointer needs no movement to count on the trigger that has the card. */
  function adoptCandidate(): void {
    if (candidate?.trigger === activeTrigger.value) {
      pointerTrigger = candidate.trigger
      clearCandidate()
    }
  }

  /**
   * Starts the `closeDelay` count, after which the surface moves or closes. A
   * running count is never restarted, so a card follows a slow sweep across
   * many triggers instead of waiting for it to end.
   */
  function startCloseTimer(): void {
    if (
      closeTimer !== null ||
      !isOpen.value ||
      isPointerInContent ||
      isFocusInContent ||
      (pointerTrigger !== null && pointerTrigger === activeTrigger.value)
    ) {
      return
    }
    closeTimer = setTimeout(() => {
      closeTimer = null
      const next = pointerTrigger ?? returnTrigger()
      if (!next) {
        requestClose()
      } else if (next !== activeTrigger.value) {
        moveTo(next)
      }
    }, options.closeDelay())
  }

  /**
   * The focused trigger the surface goes back to once the pointer has left.
   * Focus that a click left behind does not count: a clicked chart column would
   * otherwise pull the tooltip back every time the pointer leaves the chart.
   */
  function returnTrigger(): GhostSharedTrigger | null {
    return focusTrigger &&
      focusTrigger !== waitingTrigger &&
      hasVisibleFocus(focusTrigger)
      ? focusTrigger
      : null
  }

  function countPointer(trigger: GhostSharedTrigger): void {
    clearCandidate()
    pointerTrigger = trigger
    isPointerLatest = true
    if (!isOpen.value) {
      waitingTrigger = null
      startOpenTimer(true)
    } else if (trigger === activeTrigger.value) {
      clearCloseTimer()
    } else if (options.movesAtOnce) {
      moveTo(trigger)
    } else {
      startCloseTimer()
    }
  }

  function pointerEnter(trigger: GhostSharedTrigger): void {
    if (!isOpen.value || trigger === activeTrigger.value) {
      countPointer(trigger)
      return
    }
    // Scrolling under a still pointer also dispatches `pointerenter`, and in
    // WebKit a `pointermove` that moved by nothing. Neither may take an open
    // card, so wait for the pointer itself to move. The wait outlives the card:
    // a trigger entered this way still works after it closes.
    clearCandidate()
    const element = trigger.element.value
    if (!element) return
    const onMove = (event: PointerEvent): void => {
      if (event.movementX === 0 && event.movementY === 0) return
      countPointer(trigger)
    }
    element.addEventListener('pointermove', onMove, { passive: true })
    candidate = {
      trigger,
      stop: () => {
        element.removeEventListener('pointermove', onMove)
      },
    }
  }

  function pointerLeave(trigger: GhostSharedTrigger): void {
    if (candidate?.trigger === trigger) {
      clearCandidate()
    }
    if (pointerTrigger !== trigger) return
    pointerTrigger = null
    if (isOpen.value) {
      startCloseTimer()
    } else if (!heldTrigger()) {
      clearOpenTimer()
    }
  }

  function focusIn(
    trigger: GhostSharedTrigger,
    relatedTarget: EventTarget | null,
  ): void {
    // Focus moved within the trigger.
    if (isOpen.value && focusTrigger === trigger) return
    const waited = waitingTrigger
    waitingTrigger = null
    focusTrigger = trigger
    isPointerLatest = false
    if (!isOpen.value) {
      startOpenTimer(false)
    } else if (trigger === activeTrigger.value) {
      clearOpenTimer()
      clearCloseTimer()
    } else if (
      containsTarget(options.contentElement?.(), relatedTarget) ||
      containsTarget(waited?.element.value, relatedTarget)
    ) {
      // Focus left the card, directly or by way of other waiting triggers.
      // Moving at once would put the card in the way of every next `Tab`.
      waitingTrigger = trigger
      startOpenTimer(false)
      startCloseTimer()
    } else {
      moveTo(trigger)
    }
  }

  function focusOut(
    trigger: GhostSharedTrigger,
    relatedTarget: EventTarget | null,
  ): void {
    if (focusTrigger !== trigger) return
    focusTrigger = null
    // `waitingTrigger` stays for the `focusIn` that may follow.
    if (waitingTrigger === trigger) {
      clearOpenTimer()
    }
    if (containsTarget(options.contentElement?.(), relatedTarget)) {
      clearCloseTimer()
    } else if (isOpen.value) {
      startCloseTimer()
    } else if (!heldTrigger()) {
      clearOpenTimer()
    }
  }

  function release(trigger: GhostSharedTrigger): void {
    pointerLeave(trigger)
    focusOut(trigger, null)
  }

  function register(trigger: GhostSharedTrigger): void {
    triggers.push(trigger)
    firstTrigger.value ??= trigger
    checkTriggerValues()
  }

  function unregister(trigger: GhostSharedTrigger): void {
    const wasActive = activeTrigger.value === trigger
    const index = triggers.indexOf(trigger)
    if (index >= 0) {
      triggers.splice(index, 1)
    }
    firstTrigger.value = triggers[0] ?? null
    if (isDisposed) return

    if (wasActive && isOpen.value) {
      // Forget the trigger first, so releasing it starts no count.
      if (pointerTrigger === trigger) pointerTrigger = null
      if (focusTrigger === trigger) focusTrigger = null
      cancelTimers()
      requestClose(true)
      forgetActiveWhileOpen()
      return
    }
    release(trigger)
  }

  /**
   * For an active trigger that is gone while a controlled parent keeps the
   * surface open. A closing surface keeps the trigger, and so its value.
   */
  function forgetActiveWhileOpen(): void {
    if (isOpen.value) {
      assignedTrigger.value = null
    }
  }

  function cancelTimers(): void {
    clearOpenTimer()
    clearCloseTimer()
    waitingTrigger = null
  }

  // `sync` so the active trigger, the open state and the ARIA attributes that
  // follow from both change in one render, also when the app opens the surface.
  watch(
    isOpen,
    (nowOpen) => {
      clearCloseTimer()
      if (nowOpen) {
        clearOpenTimer()
        waitingTrigger = null
        skipExit.value = false
        assignedTrigger.value = heldTrigger()
        adoptCandidate()
      } else {
        isPointerInContent = false
        isFocusInContent = false
      }
    },
    { flush: 'sync' },
  )

  onBeforeUnmount(() => {
    // Before the triggers unmount: a root that goes away does not report a
    // close.
    isDisposed = true
    cancelTimers()
    clearCandidate()
  })

  return {
    context: {
      activeTrigger,
      skipExit,
      isDisabled: options.isDisabled,
      elements: () =>
        triggers.flatMap((trigger) => trigger.element.value ?? []),
      register,
      unregister,
      release,
      pointerEnter,
      pointerLeave,
      focusIn,
      focusOut,
    },
    activeValue: computed(() =>
      isOpen.value ? activeTrigger.value?.value() : undefined,
    ),
    anchor: {
      triggerRegistered: computed({
        get: () => plainRegistered.value || firstTrigger.value !== null,
        set: (registered) => {
          plainRegistered.value = registered
        },
      }),
      triggerElement: computed({
        get: () =>
          activeTrigger.value
            ? activeTrigger.value.element.value
            : plainElement.value,
        set: (element) => {
          plainElement.value = element
        },
      }),
      triggerId: computed(
        () =>
          activeTrigger.value?.id.value ??
          plainId.value ??
          options.defaultTriggerId.value,
      ),
      setTriggerElement(element) {
        plainElement.value = element
      },
      setTriggerId(id) {
        plainId.value = id
      },
      setTriggerRegistered(registered) {
        plainCount += registered ? 1 : -1
        // Counted, because a replacement registers before the old one leaves.
        plainRegistered.value = plainCount > 0
        if (plainCount === 0) plainId.value = null
        checkTriggerValues()
      },
    },
    hasTriggers: () => firstTrigger.value !== null,
    hide() {
      cancelTimers()
      if (isOpen.value) {
        requestClose()
      }
    },
    cancelClose: clearCloseTimer,
    contentPointerEnter() {
      isPointerInContent = true
      clearCloseTimer()
    },
    contentPointerLeave() {
      isPointerInContent = false
      startCloseTimer()
    },
    contentFocusIn() {
      isFocusInContent = true
      cancelTimers()
    },
    contentFocusOut(relatedTarget) {
      isFocusInContent = false
      if (containsTarget(activeTrigger.value?.element.value, relatedTarget)) {
        clearCloseTimer()
      } else {
        startCloseTimer()
      }
    },
  }
}
