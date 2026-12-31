import { defineComponent, h, ref, watch, type PropType } from 'vue'

import {
  GhostTabsList as GhostUnstyledTabsList,
  type GhostTabsListElement,
  type GhostTabsListExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Height, label size and padding of every trigger in the list, read from
 * `control.size.*`. Omitting it selects `md`, matching a `GhostButton` or
 * `GhostInput` of the same size. Panels keep their padding at every size.
 */
export type GhostTabsListSize = 'sm' | 'md' | 'lg'

/**
 * Keeps the active tab in view in a strip that is longer than its container:
 * at the start, after a change of the active tab and when the width changes.
 * `scrollIntoView` would scroll the page too, so this moves the list alone.
 */
function followActiveTab(list: HTMLElement): () => void {
  let active: Element | null = null

  function reveal(): void {
    if (!active) return
    const box = list.getBoundingClientRect()
    const tab = active.getBoundingClientRect()
    const peek = parseFloat(getComputedStyle(list).scrollPaddingInlineStart)
    const inset = Number.isNaN(peek) ? 0 : peek
    const before = tab.left - box.left - inset
    const after = tab.right - box.right + inset
    // Physical distances, so both text directions work. A tab that is wider
    // than the strip shows its left end.
    if (before < 0) list.scrollLeft += before
    else if (after > 0) list.scrollLeft += Math.min(after, before)
  }

  // Only another active tab moves the strip. Closing or renaming a different
  // one leaves it where the user scrolled it.
  function update(): void {
    const next = list.querySelector('[role="tab"][aria-selected="true"]')
    if (next === active) return
    active = next
    reveal()
  }

  update()
  const selection = new MutationObserver(update)
  selection.observe(list, {
    attributeFilter: ['aria-selected'],
    childList: true,
    subtree: true,
  })
  const size =
    typeof ResizeObserver === 'undefined'
      ? undefined
      : new ResizeObserver(reveal)
  size?.observe(list)

  return () => {
    selection.disconnect()
    size?.disconnect()
  }
}

const GhostTabsListComponent = defineComponent({
  name: 'GhostTabsList',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostTabsListElement>,
      default: 'div',
    },
    size: {
      type: String as PropType<GhostTabsListSize>,
      default: 'md',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostTabsListExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostTabsListExposed)

    watch(
      () => inner.value?.element,
      (list, _, onCleanup) => {
        if (list) onCleanup(followActiveTab(list))
      },
      { flush: 'post' },
    )

    return () =>
      h(
        GhostUnstyledTabsList,
        {
          // Firefox makes every box that scrolls a Tab stop. The tabs are one
          // already, so the list stays out of the Tab order.
          tabindex: -1,
          ...attrs,
          ref: inner,
          as: props.as,
          'data-themed': '',
          // GhostTabs is renderless, so the list carries the size hook for
          // its triggers. A missing attribute means `md`.
          'data-size': props.size === 'md' ? undefined : props.size,
        },
        slots,
      )
  },
})

/** Themed {@link GhostTabsList} wrapper. */
export const GhostTabsList = GhostTabsListComponent as GhostThemedComponent<
  typeof GhostTabsListComponent,
  typeof GhostUnstyledTabsList
>

export type { GhostTabsListElement, GhostTabsListExposed }
