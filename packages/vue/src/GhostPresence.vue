<script setup lang="ts">
import {
  Comment,
  Fragment,
  cloneVNode,
  computed,
  h,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  watch,
  type VNode,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostPresenceSlotProps } from './ghost-presence'
import { resolvePresenceElement, useGhostPresence } from './use-ghost-presence'

// Renderless: there is no wrapper element to receive fallthrough attributes.
defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    /** Logical open/mounted state. When `true`, mounts the default slot; when `false`, transitions through `exiting` before unmount. */
    present: boolean
    /** When `true`, bypasses exit waiting and unmounts immediately when `present` turns `false`. */
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const emit = defineEmits<{
  /** Emitted when an exit finishes and the slot unmounts. Not emitted on reopen interruption or owner unmount. */
  exitComplete: []
}>()

const slots = defineSlots<{
  /** Content mounted while present. A single element or component root is decorated automatically; otherwise bind `setElement`, `state`, and `exiting` on the animated surface. */
  default(props: GhostPresenceSlotProps): VNode[]
}>()

// Two binding paths: the automatic ref on a single cloned root, and the
// manual `setElement` slot prop for fragments and portal wrappers. A manual
// binding wins because the consumer named the animated surface explicitly.
const manualElement = shallowRef<Element | null>(null)
const childElement = shallowRef<Element | null>(null)

let isUnmounting = false
onBeforeUnmount(() => {
  isUnmounting = true
})

// Counts completions so a deferred emit belongs to the exit that queued it.
let completedExits = 0

const presence = useGhostPresence({
  present: () => props.present,
  element: () => manualElement.value ?? childElement.value,
  disabled: () => props.disabled,
  // The composable reports completion when `phase` flips to `'closed'`,
  // before Vue re-renders this component. The public event promises the slot
  // has already unmounted, so it waits for that render. A reopen or owner
  // unmount in between still suppresses it, like an interrupted exit. A
  // reopen and reclose inside the same flush completes a second exit before
  // either deferred emit runs; the first node never unmounted, so only the
  // latest completion may emit.
  onExitComplete: () => {
    const exit = ++completedExits
    void nextTick(() => {
      if (
        exit === completedExits &&
        !isUnmounting &&
        presence.phase.value === 'closed'
      ) {
        emit('exitComplete')
      }
    })
  },
})

function setElement(target: unknown): void {
  manualElement.value = resolvePresenceElement(target)
}

// A component root receives the decoration as fallthrough attributes, which
// one with `inheritAttrs: false` (or one that consumes them as props) never
// puts on its DOM root. Function refs run synchronously during the patch,
// after the component has re-rendered and before post-flush exit detection,
// so the resolved root is topped up there with whatever is missing. Only what
// was added here is undone on reopen; attributes Vue placed stay Vue's.
//
// The component keeps patching its own root while the exit runs, and those
// patches do not pass through this ref. A MutationObserver on `inert`,
// `style` and `data-state` therefore keeps the guard in force until the exit
// ends: a child write that lifts `pointer-events: none` is overridden again, a
// removed `inert` is put back, and an injected `data-state="closed"` the child
// overwrites is restored (exit CSS keyed to it would otherwise stop, and the
// cancelled animation would end the exit early). Mutation callbacks run as
// microtasks, before any input event can reach the surface.
//
// From exit start to exit end `GhostPresence` owns these values on such a
// root (maintainer decision on PR #517). On reopen an injected `data-state`
// goes back to `open`, as on every render. The inline
// `pointer-events` captured at exit start comes back, unless the reopen
// render itself wrote a different value (Vue writes every key of an object
// style on each render, so a reopen that re-renders the component re-applies
// its current value; only `none` cannot be told apart from the guard).
// Changes the component made during the exit are not replayed; it re-applies
// its own value afterwards. The one exception is `inert`: a write to it by anyone else is always visible as a
// mutation record, so an `inert` the component set itself is handed to it and
// left in place.
let decorateComponentRoot = false
let injectDataState = false
interface AddedDecoration {
  element: Element
  inert: boolean
  pointerEvents: string | undefined
  observer: MutationObserver | undefined
}
let added: AddedDecoration | undefined

function inlineStyle(element: Element): CSSStyleDeclaration | undefined {
  return element instanceof HTMLElement || element instanceof SVGElement
    ? element.style
    : undefined
}

/** Whether anything other than `guard` wrote `inert` since its last write. */
function inertTouched(records: MutationRecord[]): boolean {
  return records.some((record) => record.attributeName === 'inert')
}

/**
 * Applies `inert`, `pointer-events: none` and, when injected,
 * `data-state="closed"` while exiting. `touched` says
 * `inert` was written by someone else since the last call, so an `inert`
 * still present now belongs to the component.
 */
function guard(state: AddedDecoration, touched: boolean): void {
  const { element } = state
  if (injectDataState && element.getAttribute('data-state') !== 'closed') {
    element.setAttribute('data-state', 'closed')
  }
  if (!element.hasAttribute('inert')) {
    element.setAttribute('inert', '')
    state.inert = true
  } else if (touched) {
    state.inert = false
  }
  const style = inlineStyle(element)
  if (style) {
    // Captured once, at exit start; later child writes are not recorded.
    state.pointerEvents ??= style.pointerEvents
    if (style.pointerEvents !== 'none') {
      style.pointerEvents = 'none'
    }
  }
  // The writes above are not the component's.
  state.observer?.takeRecords()
}

function observe(state: AddedDecoration): void {
  if (state.observer || typeof MutationObserver !== 'function') {
    return
  }
  state.observer = new MutationObserver((records) => {
    if (added === state && presence.isExiting.value) {
      guard(state, inertTouched(records))
    }
  })
  state.observer.observe(state.element, {
    attributes: true,
    attributeFilter: ['inert', 'style', 'data-state'],
  })
}

function stopObserving(state: AddedDecoration): void {
  state.observer?.disconnect()
  state.observer = undefined
}

function undoAdded(): void {
  if (!added) {
    return
  }
  const { element } = added
  const pending = added.observer?.takeRecords() ?? []
  if (inertTouched(pending) && element.hasAttribute('inert')) {
    added.inert = false
  }
  stopObserving(added)
  if (added.inert) {
    element.removeAttribute('inert')
  }
  const style = inlineStyle(element)
  if (added.pointerEvents !== undefined && style?.pointerEvents === 'none') {
    style.pointerEvents = added.pointerEvents
  }
  added.inert = false
  added.pointerEvents = undefined
}

function syncComponentRoot(element: Element | null): void {
  if (added && added.element !== element) {
    undoAdded()
    added = undefined
  }
  if (!element) {
    return
  }
  if (injectDataState) {
    const state = presence.dataState.value
    if (element.getAttribute('data-state') !== state) {
      element.setAttribute('data-state', state)
    }
  }
  if (!presence.isExiting.value) {
    undoAdded()
    return
  }
  added ??= {
    element,
    inert: false,
    pointerEvents: undefined,
    observer: undefined,
  }
  guard(added, inertTouched(added.observer?.takeRecords() ?? []))
  observe(added)
}

onBeforeUnmount(() => {
  if (added) {
    stopObserving(added)
  }
})

function bindChildElement(target: unknown): void {
  childElement.value = resolvePresenceElement(target)
  if (decorateComponentRoot) {
    syncComponentRoot(childElement.value)
  }
}

if (process.env.NODE_ENV !== 'production') {
  let warned = false
  // Registered after useGhostPresence, so on close it observes the element
  // still bound from the last open render: an unresolved surface here means
  // the exit cannot be animated and the slot unmounts immediately.
  watch(
    () => props.present,
    (present, wasPresent) => {
      if (
        warned ||
        present ||
        !wasPresent ||
        props.disabled ||
        presence.phase.value !== 'exiting' ||
        manualElement.value ||
        childElement.value
      ) {
        return
      }
      warned = true
      logGhostCode('GHOST014')
    },
    { flush: 'sync' },
  )
}

const slotProps = computed<GhostPresenceSlotProps>(() => ({
  present: props.present,
  phase: presence.phase.value,
  state: presence.dataState.value,
  exiting: presence.isExiting.value,
  setElement,
}))

function isDecoratableRoot(vnode: VNode): boolean {
  const { type } = vnode
  if (typeof type === 'string') {
    return true
  }
  if (typeof type === 'function') {
    return true
  }
  if (typeof type !== 'object') {
    return false
  }
  // Teleport, Suspense and KeepAlive have no single element root to animate.
  return !(
    '__isTeleport' in type ||
    '__isSuspense' in type ||
    '__isKeepAlive' in type
  )
}

/**
 * Renders the slot. A lone element or component root is cloned with a merged
 * ref (the consumer's own `ref` keeps working), a default `data-state`, and
 * `inert` plus `pointer-events: none` while exiting. Clones are rebuilt from
 * the fresh slot vnode on every render, so consumer `inert` and inline
 * `pointer-events` return unchanged after a reopen. A component root that
 * drops those attributes is decorated directly by `syncComponentRoot`.
 */
function renderSlot(): VNode {
  const children = slots.default(slotProps.value)
  const roots = children.filter((vnode) => vnode.type !== Comment)
  const only = roots.length === 1 ? roots[0] : undefined
  if (!only || !isDecoratableRoot(only)) {
    decorateComponentRoot = false
    return h(Fragment, children)
  }
  const extra: Record<string, unknown> = { ref: bindChildElement }
  decorateComponentRoot = typeof only.type !== 'string'
  injectDataState = only.props?.['data-state'] === undefined
  if (injectDataState) {
    extra['data-state'] = presence.dataState.value
  }
  if (presence.isExiting.value) {
    extra['inert'] = true
    extra['style'] = { pointerEvents: 'none' }
  }
  return cloneVNode(only, extra, true)
}
</script>

<template>
  <component :is="renderSlot()" v-if="presence.isPresent.value" />
</template>
