import {
  Comment,
  getCurrentInstance,
  isVNode,
  Suspense,
  type ComponentInternalInstance,
  type VNode,
} from 'vue'

/**
 * Attribute record that carries the `<style scoped>` ids Vue would give this
 * component's root element, keyed by id with an empty value.
 *
 * Content parts, overlays, and the toast viewport render `GhostPortal` as
 * their root, so Vue applies the consumer's scope attribute to nothing: a
 * Teleport has no element, and that stays true with `:portal="false"`. A
 * scoped `.my-class` rule on the part would never match the element that has
 * `my-class`. Binding this record on that element puts the scope attribute
 * beside `class`, wherever the portal places it. `GhostAccordionTrigger`
 * uses it too: its root is a heading, and `class` lands on the button inside.
 *
 * Call it in `setup()` and read the getter during render. It mirrors Vue's
 * own root inheritance: the component's own scope id, then each parent's while
 * this component is that parent's single root. That chain is what lets a
 * themed `*Content` wrapper or `GhostDatePickerContent` (which render the
 * part as their root) pass their consumer's id through. `:slotted()` ids and
 * render-function parents (no scope id) contribute nothing, as in Vue.
 *
 * Internal: not exported from the package entry. `@ghostvue/themes` keeps its
 * own copy for themed wrapper roots because it may only import public API.
 */
export function useConsumerScopeAttrs(): () => Record<string, ''> {
  const instance = getCurrentInstance()
  return () => (instance ? collectScopeAttrs(instance) : {})
}

// `vnode.scopeId` and `subTree` are public VNode/instance fields, but Vue does
// not document them as API. `consumer-scope-attrs.test.ts` mounts a compiled
// scoped SFC so a Vue release that stops populating them fails there.
// They are read during render, not cached in setup: on every parent render
// Vue assigns the new `subTree` and this instance's new `vnode` before the
// child renders, so the walk sees the current tree. Nothing here touches the
// DOM, so it runs the same during SSR and keeps hydration markup identical.
function collectScopeAttrs(
  instance: ComponentInternalInstance,
): Record<string, ''> {
  const scopeAttrs: Record<string, ''> = {}
  let current = instance
  for (;;) {
    const scopeId = current.vnode.scopeId
    if (scopeId) {
      scopeAttrs[scopeId] = ''
    }
    const parent = current.parent
    if (!parent || !isEffectiveRoot(parent.subTree, current.vnode)) {
      return scopeAttrs
    }
    current = parent
  }
}

/**
 * Mirrors the root test in Vue's renderer `setScopeId` (runtime-core 3.5):
 * `vnode` inherits the parent's scope id when it is the parent's `subTree`,
 * the single non-comment child of a dev-only root fragment (a template that
 * keeps a root comment beside one element), or the content or fallback
 * branch of a `Suspense` root. A plain identity check would end the walk at
 * those wrappers in development or under `Suspense`, where Vue does not.
 */
function isEffectiveRoot(subTree: VNode | null, vnode: VNode): boolean {
  // Typed as always set, but null during SSR when the parent renders through
  // a compiled `ssrRender`, which builds no vnode tree. Vue applies no root
  // inheritance there either.
  if (!subTree) {
    return false
  }
  let root = subTree
  if (root.patchFlag > 0 && root.patchFlag & DEV_ROOT_FRAGMENT) {
    root = filterSingleRoot(root.children) ?? root
  }
  if (vnode === root) {
    return true
  }
  return (
    root.type === Suspense &&
    (('ssContent' in root && root.ssContent === vnode) ||
      ('ssFallback' in root && root.ssFallback === vnode))
  )
}

// `PatchFlags.DEV_ROOT_FRAGMENT` from `@vue/shared`, which is not a direct
// dependency. The compiler emits it only in development builds.
const DEV_ROOT_FRAGMENT = 2048

// Port of runtime-core's internal `filterSingleRoot`: the only child that is
// not a comment (a `v-if` placeholder comment still counts), descending into
// nested dev root fragments. Anything else means there is no single root.
function filterSingleRoot(children: VNode['children']): VNode | undefined {
  if (!Array.isArray(children)) {
    return undefined
  }
  let singleRoot: VNode | undefined
  for (const child of children) {
    if (!isVNode(child)) {
      return undefined
    }
    if (child.type !== Comment || child.children === 'v-if') {
      if (singleRoot) {
        return undefined
      }
      singleRoot = child
      if (
        singleRoot.patchFlag > 0 &&
        singleRoot.patchFlag & DEV_ROOT_FRAGMENT
      ) {
        return filterSingleRoot(singleRoot.children)
      }
    }
  }
  return singleRoot
}
