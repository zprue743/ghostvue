<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  useAttrs,
  useTemplateRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTagGroupContextKey,
  type GhostTagGroupExposed,
  type GhostTagRegistration,
} from './ghost-tag'
import { sortByDocumentOrder } from './sort-by-document-order'

// The explicit list role below keeps list semantics in Safari when a theme
// removes the markers.
defineProps</* @vue-ignore */ GhostHostAttributes<'ul'>>()
defineSlots<{ default?(): unknown }>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLUListElement>('element')
const tags = new Set<GhostTagRegistration>()

const inDocumentOrder = () =>
  sortByDocumentOrder([...tags], (tag) => tag.element)

/** Moves focus to the tag that took the place of a removed, focused one. */
async function recoverFocus(
  removed: HTMLElement,
  previous: readonly GhostTagRegistration[],
): Promise<void> {
  // The whole flush: other tags may leave, arrive or move in the same update.
  await nextTick()
  const root = element.value
  if (!root) return
  // A leave transition can keep the removed tag, and focus, in the document.
  const { activeElement, body } = root.ownerDocument
  if (
    activeElement &&
    activeElement !== body &&
    !removed.contains(activeElement)
  )
    return

  const current = inDocumentOrder()
  const position =
    1 + Math.max(-1, ...previous.map((tag) => current.indexOf(tag)))
  const target = [
    ...current.slice(position),
    ...current.slice(0, position).reverse(),
  ].find((tag) => tag.removeButton)
  ;(target?.removeButton ?? root).focus()
}

provide(ghostTagGroupContextKey, {
  register(tag) {
    tags.add(tag)
  },
  unregister(tag) {
    const root = tag.element
    if (root?.contains(root.ownerDocument.activeElement)) {
      const ordered = inDocumentOrder()
      void recoverFocus(root, ordered.slice(0, ordered.indexOf(tag)))
    }
    tags.delete(tag)
  },
})

// Vue reorders keyed tags by moving their elements, and a moved element loses
// focus although its tag stays mounted. An observer also sees the updates of a
// component inside the group that renders the list, which never reach the group.
let focused: Element | null = null
let observer: MutationObserver | undefined

function trackFocus(event: FocusEvent): void {
  focused = event.target instanceof Element ? event.target : null
}

function trackBlur(): void {
  // Chromium also blurs a moved element. That move is complete when this runs,
  // while a blur on purpose gets here before a later update can move the tag.
  queueMicrotask(() => {
    restoreMovedFocus(observer?.takeRecords() ?? [])
    if (!focused?.contains(focused.ownerDocument.activeElement)) focused = null
  })
}

function restoreMovedFocus(records: readonly MutationRecord[]): void {
  const target = focused
  if (
    target instanceof HTMLElement &&
    target.isConnected &&
    target.ownerDocument.activeElement === target.ownerDocument.body &&
    records.some((record) =>
      Array.from(record.addedNodes).some((node) => node.contains(target)),
    )
  )
    target.focus({ preventScroll: true })
}

onMounted(() => {
  if (!element.value) return
  observer = new MutationObserver(restoreMovedFocus)
  observer.observe(element.value, { childList: true, subtree: true })
})
onBeforeUnmount(() => observer?.disconnect())

onMounted(() => {
  if (
    process.env.NODE_ENV !== 'production' &&
    !attrs['aria-label'] &&
    !attrs['aria-labelledby']
  )
    logGhostCode('GHOST190')
})

defineExpose<GhostTagGroupExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <ul
    ref="element"
    class="ghost-tag-group"
    data-part="root"
    role="list"
    tabindex="-1"
    @focusin="trackFocus"
    @focusout="trackBlur"
  >
    <slot />
  </ul>
</template>
