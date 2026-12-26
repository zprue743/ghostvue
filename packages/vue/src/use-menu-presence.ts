import { computed, shallowRef, watch, type ComputedRef } from 'vue'

import { useGhostPresence } from './use-ghost-presence'

interface MenuPresenceOptions {
  /** Logical open state. Focus, dismissal and ARIA follow it, never the exit. */
  open: () => boolean
  /** The rendered surface, whether open or exiting. */
  element: () => HTMLElement | null
  /** A surface that was never positioned is still hidden and has no exit. */
  positioned: () => boolean
  /**
   * Whether a sibling menu has taken this one's place. The two overlap or
   * nearly touch, so the old surface goes at once, even when it was already
   * exiting.
   */
  replaced?: () => boolean
}

interface MenuPresence {
  /** Whether it shows: open, or closed with exit motion still running. */
  readonly isPresent: ComputedRef<boolean>
  /** Rendered surface. Positioning uses it, so an exit does not jump. */
  readonly presentElement: ComputedRef<HTMLElement | null>
  /** Rendered surface while logically open. Everything interactive uses it. */
  readonly openElement: ComputedRef<HTMLElement | null>
  readonly dataState: ComputedRef<'open' | 'closed'>
  /** Takes a departing surface out of focus order and the accessibility tree. */
  readonly exitAttrs: ComputedRef<{ inert?: true }>
  /** Goes after consumer styles: a departing surface never takes a click. */
  readonly exitStyle: ComputedRef<{ pointerEvents?: 'none' }>
}

/** Keeps one menu or list surface shown while its own exit motion runs. */
export function useMenuPresence(options: MenuPresenceOptions): MenuPresence {
  const presence = useGhostPresence({
    present: options.open,
    element: options.element,
    disabled: () => !options.positioned(),
  })

  // Latched until the next opening: a replacement that closes again before this
  // exit would have ended must not bring the old surface back.
  const dropped = shallowRef(false)
  watch(
    [options.open, () => options.replaced?.() ?? false],
    ([open, replaced]) => {
      dropped.value = !open && (dropped.value || replaced)
    },
    { flush: 'sync' },
  )

  const isPresent = computed(() => presence.isPresent.value && !dropped.value)
  const presentElement = computed(() =>
    isPresent.value ? options.element() : null,
  )

  return {
    isPresent,
    presentElement,
    openElement: computed(() => (options.open() ? presentElement.value : null)),
    dataState: presence.dataState,
    exitAttrs: computed(() =>
      presence.isExiting.value ? { inert: true } : {},
    ),
    exitStyle: computed(() =>
      presence.isExiting.value ? { pointerEvents: 'none' } : {},
    ),
  }
}
