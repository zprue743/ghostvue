import { computed, defineComponent, h, onBeforeUnmount, ref, watch } from 'vue'

import {
  GhostNavigationMenuContent as GhostUnstyledNavigationMenuContent,
  useFloating,
  type GhostNavigationMenuExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/** Distance to the edges of the viewport, in pixels. */
const EDGE = 8

/** Distance between the trigger, or the menu, and the panel, in pixels. */
const GAP = 8

/** With less than this below the trigger, in pixels, above it can be better. */
const ENOUGH = 128

const GhostNavigationMenuContentComponent = defineComponent({
  name: 'GhostNavigationMenuContent',
  inheritAttrs: false,
  setup(_props, { attrs, slots, expose }) {
    const inner = ref<GhostNavigationMenuExposed | null>(null)
    const panel = computed(() => inner.value?.element ?? null)

    /** What the panel hangs from: its trigger, or the whole menu. */
    function getAnchor(): Element | null {
      const isFull = attrs['data-width'] === 'full'
      const item = panel.value?.closest('.ghost-navigation-menu-item')
      return (
        (isFull
          ? item?.closest('.ghost-navigation-menu')
          : item?.querySelector('.ghost-navigation-menu-trigger')) ?? null
      )
    }

    // Not `flip`, which compares with the height of the panel: that follows
    // from the side, and a panel scrolls in the space below when it can.
    const isAbove = ref(false)
    const { x, y, isPositioned } = useFloating(getAnchor, panel, {
      placement: () => (isAbove.value ? 'top-start' : 'bottom-start'),
      offset: GAP,
      flip: false,
      shift: { padding: EDGE },
    })

    const space = ref<number>()
    function measureSpace(): void {
      const anchor = getAnchor()
      if (!anchor) return
      const { top, bottom } = anchor.getBoundingClientRect()
      const above = top - GAP - EDGE
      const below = window.innerHeight - bottom - GAP - EDGE
      isAbove.value = below < ENOUGH && above > below
      space.value = Math.max(0, Math.floor(isAbove.value ? above : below))
    }

    function stopMeasuring(): void {
      window.removeEventListener('resize', measureSpace)
      window.removeEventListener('scroll', measureSpace)
    }

    watch(
      isPositioned,
      (isReady) => {
        stopMeasuring()
        if (!isReady) return
        measureSpace()
        window.addEventListener('resize', measureSpace)
        window.addEventListener('scroll', measureSpace, { passive: true })
      },
      { flush: 'post' },
    )
    onBeforeUnmount(stopMeasuring)

    expose({
      get element() {
        return panel.value
      },
    } satisfies GhostNavigationMenuExposed)

    // Custom properties and not a position: the recipe uses them for a
    // horizontal menu only, and an app can place the panel with its own rule.
    return () =>
      h(
        GhostUnstyledNavigationMenuContent,
        {
          ...attrs,
          ref: inner,
          style: [
            isPositioned.value
              ? {
                  '--_ghost-navigation-menu-x': `${String(x.value)}px`,
                  '--_ghost-navigation-menu-y': `${String(y.value)}px`,
                  '--_ghost-navigation-menu-space': `${String(space.value ?? 0)}px`,
                }
              : undefined,
            attrs.style,
          ],
        },
        slots,
      )
  },
})

/** Themed {@link GhostNavigationMenuContent}: a panel under its trigger, or above it without room. */
export const GhostNavigationMenuContent =
  GhostNavigationMenuContentComponent as GhostThemedComponent<
    typeof GhostNavigationMenuContentComponent,
    typeof GhostUnstyledNavigationMenuContent
  >
