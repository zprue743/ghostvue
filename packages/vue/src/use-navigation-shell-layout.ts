import {
  nextTick,
  onMounted,
  onUnmounted,
  shallowRef,
  watch,
  type ShallowRef,
} from 'vue'

import type { GhostNavigationShellLayout } from './ghost-navigation-shell'

export interface UseNavigationShellLayoutOptions {
  /** CSS length from which the layout is wide. */
  minWidth: () => string
  /**
   * Element that takes focus when a switch removes the focused one. Resolved
   * after the new layout has rendered.
   */
  focusTarget: (layout: GhostNavigationShellLayout) => HTMLElement | null
}

/**
 * Tracks which navigation shell layout the viewport calls for.
 *
 * `null` during server rendering and the first client render, so both match
 * and CSS alone decides what is visible until mount.
 */
export function useNavigationShellLayout(
  options: UseNavigationShellLayoutOptions,
): Readonly<ShallowRef<GhostNavigationShellLayout | null>> {
  const layout = shallowRef<GhostNavigationShellLayout | null>(null)
  let query: MediaQueryList | undefined
  let mounted = true

  function setLayout(next: GhostNavigationShellLayout): void {
    if (next === layout.value) {
      return
    }
    const focused = document.activeElement
    layout.value = next
    if (!focused || focused === document.body) {
      return
    }
    // The rail, the trigger, the drawer, and any layer opened from them unmount
    // with the old layout. If that took the focused element with it, the
    // browser has dropped focus to `<body>`; hand it to the new layout instead.
    void nextTick(() => {
      if (mounted && !focused.isConnected && layout.value === next) {
        options.focusTarget(next)?.focus({ preventScroll: true })
      }
    })
  }

  function update(): void {
    if (!query) {
      return
    }
    // Print media evaluates widths against the page box, so printing a wide
    // window can match the narrow layout. Rebuilding the page for the printer
    // would also reset the panel's state on screen.
    if (layout.value !== null && window.matchMedia('print').matches) {
      return
    }
    setLayout(query.matches ? 'wide' : 'narrow')
  }

  function disconnect(): void {
    query?.removeEventListener('change', update)
    query = undefined
  }

  onMounted(() => {
    if (typeof window.matchMedia !== 'function') {
      setLayout('wide')
      return
    }
    watch(
      options.minWidth,
      (minWidth) => {
        disconnect()
        query = window.matchMedia(`(min-width: ${minWidth})`)
        query.addEventListener('change', update)
        update()
      },
      { immediate: true },
    )
  })

  onUnmounted(() => {
    mounted = false
    disconnect()
  })

  return layout
}
