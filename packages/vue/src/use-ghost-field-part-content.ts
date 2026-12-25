import {
  Comment,
  Fragment,
  Text,
  nextTick,
  onMounted,
  onUnmounted,
  onUpdated,
  type VNode,
  type VNodeArrayChildren,
} from 'vue'

import { resolveFieldHtmlElement, type GhostFieldContext } from './ghost-field'

function fieldPartVnodeHasRenderableContent(vnode: VNode): boolean {
  if (vnode.type === Comment) {
    return false
  }
  if (vnode.type === Text) {
    const children = vnode.children
    if (typeof children === 'string') {
      return children.trim().length > 0
    }
    if (typeof children === 'number') {
      return String(children).trim().length > 0
    }
    return false
  }
  if (vnode.type === Fragment) {
    if (!Array.isArray(vnode.children)) {
      return false
    }
    return fieldPartSlotHasRenderableContent(vnode.children)
  }
  return true
}

/**
 * Whether default-slot vnodes include renderable content (not comments or empty text).
 * Invoked during component render so SSR markup can expose errors before mount.
 */
export function fieldPartSlotHasRenderableContent(
  vnodes: VNodeArrayChildren,
): boolean {
  for (const child of vnodes) {
    if (child == null || child === false || child === true) {
      continue
    }
    if (typeof child === 'string') {
      if (child.trim().length > 0) {
        return true
      }
      continue
    }
    if (typeof child === 'number') {
      if (String(child).trim().length > 0) {
        return true
      }
      continue
    }
    if (Array.isArray(child)) {
      if (fieldPartSlotHasRenderableContent(child)) {
        return true
      }
      continue
    }
    if (fieldPartVnodeHasRenderableContent(child)) {
      return true
    }
  }
  return false
}

/** Whether a field hint/error host exposes non-empty visible content. */
export function fieldPartHostHasContent(element: unknown): boolean {
  const resolved = resolveFieldHtmlElement(element)
  if (!resolved) {
    return false
  }
  if (resolved.textContent.trim().length > 0) {
    return true
  }
  return resolved.children.length > 0
}

type FieldPartState =
  'description-id' | 'description-content' | 'error-id' | 'error-content'

const stateOwners = new WeakMap<
  GhostFieldContext,
  Partial<Record<FieldPartState, symbol>>
>()

/**
 * Tracks which part last reported a piece of shared field state. When one part
 * replaces another in a single update, Vue sets up the new one before the old
 * one's `onUnmounted` runs, so a part clears only what it still owns.
 */
export function useFieldPartOwner(
  context: GhostFieldContext,
  state: FieldPartState,
): { claim: () => void; isOwner: () => boolean } {
  const token = Symbol(state)
  const owners = stateOwners.get(context) ?? {}
  stateOwners.set(context, owners)
  return {
    claim() {
      owners[state] = token
    },
    isOwner: () => owners[state] === token,
  }
}

/**
 * Tracks part visibility from mounted DOM after each render. Never invokes slots
 * outside the render phase; parent reactive slot content updates land in onUpdated.
 *
 * Returns `seed`, which a part may call during its first render to report
 * whether its slot has content. Server markup then shows the part, and the DOM
 * measurement still corrects a slot whose components render nothing.
 */
export function useGhostFieldPartContent(
  hostRef: { readonly value: unknown },
  onVisibleChange: (visible: boolean) => void,
): (slotHasContent: () => boolean) => void {
  let visible = false
  let seeded = false

  function setVisible(next: boolean): void {
    if (next === visible) {
      return
    }
    visible = next
    onVisibleChange(next)
  }

  function syncFromDom(): void {
    setVisible(fieldPartHostHasContent(hostRef.value))
  }

  onMounted(() => {
    void nextTick(syncFromDom)
  })
  onUpdated(syncFromDom)
  onUnmounted(() => {
    setVisible(false)
  })

  return (slotHasContent) => {
    if (seeded) {
      return
    }
    seeded = true
    setVisible(slotHasContent())
  }
}
